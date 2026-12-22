import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer, type AddressInfo } from "node:net";
import { delimiter, dirname, join, parse } from "node:path";
import { createWorkspace } from "@deskmvc/workspace";
import { serverUrl, validateServerPath, type PortMode, type ServerConfig } from "./config.ts";

type Status = "Stopped" | "Starting" | "Running" | "Stopping" | "Failed";
type ServerRun = {
  child: ChildProcess;
  port: number;
  status: Status;
  output: string;
  closed: Promise<void>;
};

const runningChildren = new Set<ChildProcess>();
const allocatedPorts = new Set<number>();
export * from "./config.ts";

export type DevServerOptions = {
  defaults?: ServerConfig[];
  defaultPortMode?: PortMode;
  additionalBinDirectories?: string[];
};

type ResolvedServerConfig = ServerConfig & { portMode: PortMode; port: number };

function normalizeConfig(config: ServerConfig, defaultMode?: PortMode): ResolvedServerConfig {
  return { ...config, portMode: config.portMode ?? defaultMode ?? (config.port ? "fixed" : "auto"), port: config.port ?? 0 };
}

async function reservePort(requested: number): Promise<number> {
  for (;;) {
    if (requested && allocatedPorts.has(requested)) throw new Error(`Port ${requested} is already in use.`);
    const port = await new Promise<number>((resolve, reject) => {
      const probe = createServer();
      probe.once("error", reject);
      probe.listen({ port: requested, host: "127.0.0.1", exclusive: true }, () => {
        const assigned = (probe.address() as AddressInfo).port;
        probe.close(error => error ? reject(error) : resolve(assigned));
      });
    }).catch(error => {
      if (error?.code === "EADDRINUSE") throw new Error(`Port ${requested} is already in use. Choose Automatic or stop the process using it.`);
      throw error;
    });
    if (allocatedPorts.has(port)) continue;
    allocatedPorts.add(port);
    return port;
  }
}

function executablePath(directory: string, extra: string[]) {
  const paths = [];
  for (let current = directory; current !== parse(current).root; current = dirname(current)) {
    paths.push(join(current, "node_modules", ".bin"));
  }
  return [...paths, ...extra, process.env.PATH ?? ""].join(delimiter);
}

function terminate(child: ChildProcess, force = false) {
  if (!child.pid) return;
  try {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(child.pid), "/t", ...(force ? ["/f"] : [])], { windowsHide: true });
      child.kill();
    } else {
      process.kill(-child.pid, force ? "SIGKILL" : "SIGTERM");
    }
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== "ESRCH") throw error;
  }
}

export function terminateAllServers() {
  for (const child of runningChildren) {
    try { terminate(child, true); } catch { /* The process may have exited. */ }
  }
}

process.once("exit", terminateAllServers);

function shutdownOnSignal(signal: NodeJS.Signals) {
  terminateAllServers();
  process.removeListener("SIGINT", shutdownOnSignal);
  process.removeListener("SIGTERM", shutdownOnSignal);
  if (process.listenerCount(signal) === 0) process.kill(process.pid, signal);
}

function trackChild(child: ChildProcess) {
  if (runningChildren.size === 0) {
    process.on("SIGINT", shutdownOnSignal);
    process.on("SIGTERM", shutdownOnSignal);
  }
  runningChildren.add(child);
}

function untrackChild(child: ChildProcess) {
  runningChildren.delete(child);
  if (runningChildren.size === 0) {
    process.removeListener("SIGINT", shutdownOnSignal);
    process.removeListener("SIGTERM", shutdownOnSignal);
  }
}

function waitForClose(run: ServerRun, ms: number) {
  return new Promise<boolean>(resolve => {
    const timeout = setTimeout(() => resolve(false), ms);
    void run.closed.then(() => { clearTimeout(timeout); resolve(true); });
  });
}

export async function openServers(root: string, options: DevServerOptions = {}) {
  const workspace = await createWorkspace(root);
  const runs = new Map<string, ServerRun>();
  const previousOutput = new Map<string, string>();
  let configs: ResolvedServerConfig[];
  let pending = Promise.resolve();

  async function saveConfigs(next: ResolvedServerConfig[]) {
    const temporary = `.${randomUUID()}.tmp`;
    try {
      await workspace.writeFile(temporary, JSON.stringify(next, null, 2) + "\n");
      await workspace.rename(temporary, "servers.json");
      configs = next;
    } finally {
      await workspace.rm(temporary, { force: true });
    }
  }

  try {
    const saved = JSON.parse(await workspace.readText("servers.json")) as ServerConfig[];
    configs = saved.map(config => normalizeConfig(config, options.defaultPortMode));
    if (saved.some(config => config.portMode === undefined || config.port === undefined)) await saveConfigs(configs);
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
    configs = [];
    await saveConfigs((options.defaults ?? []).map(config => normalizeConfig(config, options.defaultPortMode)));
  }
  await workspace.mkdir("logs/servers", { recursive: true });
  for (const config of configs) {
    try {
      previousOutput.set(config.id, (await workspace.readText(`logs/servers/${config.id}.log`)).slice(-8_000));
    } catch (error) {
      if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
    }
  }

  function serialize<T>(work: () => Promise<T>) {
    const result = pending.then(work);
    pending = result.then(() => {}, () => {});
    return result;
  }

  function find(id: unknown) {
    const config = configs.find(server => server.id === id);
    if (!config) throw new Error("Server not found.");
    return config;
  }

  function isActive(run?: ServerRun) {
    return run?.status === "Starting" || run?.status === "Running" || run?.status === "Stopping";
  }

  function state() {
    return configs.map(config => {
      const run = runs.get(config.id);
      const activePort = isActive(run) ? run!.port : null;
      const port = activePort ?? (config.portMode === "fixed" ? config.port : null);
      return {
        ...config, activePort,
        url: port === null ? null : serverUrl({ port }),
        status: run?.status ?? "Stopped",
        output: run?.output ?? previousOutput.get(config.id) ?? "",
      };
    });
  }

  async function start(id: string) {
    const config = find(id);
    if (isActive(runs.get(id))) return;
    if (config.portMode === "fixed" && (!Number.isInteger(config.port) || config.port < 1024 || config.port > 65535)) {
      throw new Error("Choose a valid fixed port between 1024 and 65535.");
    }
    if (!(await workspace.stat(config.directory)).isDirectory()) throw new Error("Server directory is not a folder.");
    const cwd = dirname(await workspace.resolveFilePath(`${config.directory}/.server-root`));
    const port = await reservePort(config.portMode === "fixed" ? config.port : 0);
    const command = config.command;
    const args = config.command === "vite" && !config.args.some(arg => arg.includes("{port}"))
      ? [...config.args, "--host", "127.0.0.1", "--strictPort", "--port", String(port)]
      : config.args.map(arg => arg.replaceAll("{port}", String(port)).replaceAll("{host}", "127.0.0.1"));
    let child;
    try {
      child = spawn(command, args, {
        cwd,
        env: { ...process.env, PORT: String(port), HOST: "127.0.0.1", PATH: executablePath(cwd, options.additionalBinDirectories ?? []) },
        detached: process.platform !== "win32",
        stdio: ["ignore", "pipe", "pipe"],
        windowsHide: true,
      });
    } catch (error) {
      allocatedPorts.delete(port);
      throw error;
    }
    let close!: () => void;
    const run: ServerRun = {
      child, port, status: "Starting", output: runs.get(id)?.output ?? previousOutput.get(id) ?? "", closed: new Promise(resolve => { close = resolve; }),
    };
    runs.set(id, run);
    let writes = Promise.resolve();
    function log(text: string) {
      run.output = (run.output + text).slice(-8_000);
      writes = writes.then(() => workspace.appendFile(`logs/servers/${id}.log`, text)).catch(() => {});
    }
    log(`\n[${new Date().toISOString()}] Starting ${config.name}\nWorking directory: ${cwd}\nPort: ${port} (${config.portMode === "auto" ? "automatic" : "fixed"})\n`);
    child.stdout.setEncoding("utf8").on("data", log);
    child.stderr.setEncoding("utf8").on("data", log);
    child.once("exit", () => {
      if (process.platform !== "win32") {
        try { terminate(child, true); } catch (error) { log(`Could not clean up server processes: ${error}\n`); }
      }
    });
    child.once("close", (code, signal) => {
      untrackChild(child);
      allocatedPorts.delete(port);
      if (run.status !== "Failed") run.status = run.status === "Stopping" || code === 0 ? "Stopped" : "Failed";
      log(`\nServer exited (${signal ?? code ?? "unknown"}).\n`);
      void writes.then(close);
    });
    await new Promise<void>(resolve => {
      child.once("spawn", () => {
        trackChild(child);
        run.status = "Running";
        resolve();
      });
      child.once("error", error => {
        run.status = "Failed";
        log(`Could not start: ${error.message}\n`);
        resolve();
      });
    });
  }

  async function stop(id: string) {
    find(id);
    const run = runs.get(id);
    if (!run || !isActive(run)) return;
    run.status = "Stopping";
    terminate(run.child);
    if (!await waitForClose(run, 3_000)) {
      terminate(run.child, true);
      if (!await waitForClose(run, 3_000)) throw new Error("Server is still stopping.");
    }
  }

  return {
    state,
    references: () => state().map(({ id, name, port, portMode, activePort, url }) => ({ id, name, port: activePort ?? (portMode === "fixed" ? port : null), url })),
    link(id: unknown, path: unknown) {
      if (typeof path !== "string") throw new Error("Expected a relative test path.");
      validateServerPath(path);
      const config = find(id);
      const run = runs.get(config.id);
      const port = isActive(run) ? run!.port : config.portMode === "fixed" ? config.port : null;
      if (port === null) throw new Error("Start the server to assign a port.");
      return serverUrl({ port }, path);
    },
    save(body: Record<string, unknown>) {
      return serialize(async () => {
        const { id, name, directory, command, args } = body;
        const previous = id === undefined ? undefined : find(id);
        const portMode = body.portMode ?? previous?.portMode ?? options.defaultPortMode ?? (body.port === undefined || body.port === 0 ? "auto" : "fixed");
        const port = body.port ?? previous?.port ?? 0;
        if (typeof name !== "string" || !name.trim() || name.length > 80 ||
          typeof directory !== "string" || !directory.trim() || directory.length > 255 ||
          typeof command !== "string" || !command.trim() || command.length > 255 ||
          !Array.isArray(args) || args.some(arg => typeof arg !== "string") || args.length > 32 ||
          (portMode !== "auto" && portMode !== "fixed") ||
          typeof port !== "number" || !Number.isInteger(port) || (port !== 0 && port < 1024) || port > 65535 ||
          (portMode === "fixed" && port === 0)) {
          throw new Error("Enter a valid name, relative directory, command and port (1024–65535).");
        }
        await workspace.resolveFilePath(`${directory}/.server-root`);
        if (previous && isActive(runs.get(previous.id))) throw new Error("Stop the server before editing it.");
        if (portMode === "fixed" && configs.some(server => server.id !== previous?.id && server.portMode === "fixed" && server.port === port)) {
          throw new Error("Choose a different port for this server.");
        }
        const config: ResolvedServerConfig = { id: previous?.id ?? randomUUID(), name: name.trim(), directory, command: command.trim(), args, port, portMode };
        await saveConfigs(previous ? configs.map(server => server === previous ? config : server) : [...configs, config]);
        return state();
      });
    },
    control(action: string, id: unknown) {
      return serialize(async () => {
        const config = find(id);
        if (action === "start") await start(config.id);
        else if (action === "stop") await stop(config.id);
        else if (action === "restart") { await stop(config.id); await start(config.id); }
        else throw new Error("Unknown server action.");
        return state();
      });
    },
    stopAll() {
      return serialize(async () => {
        const results = await Promise.allSettled(configs.map(config => stop(config.id)));
        const failed = results.find(result => result.status === "rejected");
        if (failed) throw failed.reason;
      });
    },
  };
}

export type ServersState = ReturnType<Awaited<ReturnType<typeof openServers>>["state"]>;
export type ServerReferences = ReturnType<Awaited<ReturnType<typeof openServers>>["references"]>;
