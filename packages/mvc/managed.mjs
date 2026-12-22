import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, realpath, lstat } from "node:fs/promises";
import { join, relative, isAbsolute } from "node:path";
import { isolatedCommand } from "./isolation.mjs";

const running = new Map();

/** Launch a distinct Electron app inside a trusted host's isolation policy. */
export async function launchManagedApp({ executable, sourceRoot, workspaceRoot, identity, title = identity,
  readRoots = [], executables = [], network = false, startupTimeout = 30000, shutdownTimeout = 5000, onOutput, isolate = isolatedCommand }) {
  if (!identity) throw new Error("Expected a managed application identity.");
  const workspace = await realpath(workspaceRoot);
  const source = await realpath(sourceRoot);
  const existing = running.get(workspace);
  if (existing) return existing;
  const sourceLocation = relative(workspace, source);
  if (sourceLocation === "") throw new Error("Source and writable workspace must be distinct directories.");
  const userData = join(workspace, ".deskmvc", "user-data");
  const temp = join(workspace, ".deskmvc", "tmp");
  const token = `DESKMVC_READY_${randomUUID()}`;
  const startup = (async () => {
    for (const path of [join(workspace, ".deskmvc"), userData, temp]) {
      await mkdir(path, { recursive: true });
      if (!(await lstat(path)).isDirectory()) throw new Error("Managed runtime paths must be real directories.");
      const location = relative(workspace, await realpath(path));
      if (location.startsWith("..") || isAbsolute(location)) throw new Error("Managed runtime directory escapes the workspace.");
    }
    const command = await isolate({ executable, args: ["--no-sandbox", source, `--user-data-dir=${userData}`], writableRoots: [workspace],
      readonlyRoots: [source, ...readRoots],
      readRoots: [source, ...readRoots], executables, network });
    const child = spawn(command.executable, command.args, { cwd: workspace, stdio: ["pipe", "pipe", "pipe"], detached: process.platform !== "win32",
      env: { PATH: process.platform === "win32" ? process.env.SystemRoot + "\\System32" : "/usr/bin:/bin:/usr/sbin:/sbin", LANG: process.env.LANG, TMPDIR: temp, TMP: temp, TEMP: temp,
        DESKMVC_WORKSPACE_ROOT: workspace, DESKMVC_USER_DATA_DIR: userData, DESKMVC_APP_ID: identity,
        DESKMVC_APP_TITLE: title, DESKMVC_READY_TOKEN: token } });
    let diagnostics = "";
    function output(stream, chunk) {
      try { onOutput?.(stream, chunk); }
      catch (error) { diagnostics = (diagnostics + `Host output observer failed: ${error}\n`).slice(-16384); }
    }
    function forceClose() {
      if (process.platform !== "win32" && child.pid) {
        try { process.kill(-child.pid, "SIGKILL"); }
        catch { child.kill("SIGKILL"); }
      } else child.kill("SIGKILL");
    }
    child.stdin.on("error", () => {});
    child.stderr.on("data", chunk => { diagnostics = (diagnostics + chunk).slice(-16384); output("stderr", String(chunk)); });
    const exited = new Promise(resolve => child.once("close", (code, signal) => resolve({ code, signal })));
    child.stdout.setEncoding("utf8");
    let pending = "";
    let ready = false;
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { forceClose(); reject(new Error("Managed app startup timed out.")); }, startupTimeout);
      child.once("error", error => { clearTimeout(timer); reject(error); });
      child.once("close", code => { clearTimeout(timer); reject(new Error(`Managed app exited (${code}): ${diagnostics}`)); });
      child.stdout.on("data", chunk => {
        const lines = (pending + chunk).split("\n");
        pending = lines.pop();
        if (pending.length > 65536) {
          output("stdout", pending.slice(0, -65536));
          pending = pending.slice(-65536);
        }
        for (const line of lines) {
          if (line === token && !ready) { ready = true; clearTimeout(timer); resolve(); }
          else output("stdout", line + "\n");
        }
      });
      child.stdout.once("end", () => { if (pending) output("stdout", pending); });
    });
    let closing = false;
    function close() {
      if (!closing) {
        closing = true;
        child.stdin.end(`${token}:quit\n`);
        const timer = setTimeout(forceClose, shutdownTimeout);
        void exited.then(() => clearTimeout(timer));
      }
      return exited;
    }
    return { child, exited, close, get diagnostics() { return diagnostics; } };
  })();
  running.set(workspace, startup);
  startup.then(handle => handle.exited.then(() => running.delete(workspace)), () => running.delete(workspace));
  return startup;
}
