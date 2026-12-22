import { setTimeout as delay } from "node:timers/promises";
import type { ServersState } from "@deskmvc/devserver";
import { validateServerPath, type TestLink } from "./server-info.ts";
import type { Servers } from "./servers.ts";

/** The project's development server manager. */
type ServerManager = Awaited<ReturnType<typeof Servers.open>>;
/** Server configuration and status available to the Codex agents. */
export type ServerContext = Omit<ServersState[number], "output" | "port"> & { port: number | null };
/** The HTTP result or failure of a requested server route. */
export type ServerObservation = TestLink & { url?: string; status?: number; contentType?: string; error?: string };

/** The development server observations used by issue testing. */
export class ServerTesting {
  /** Returns the agent-facing configuration and status of the project servers. */
  static serverContext(servers: ServerManager): ServerContext[] {
    return servers.state().map(({ output, ...config }) => ({
      ...config, port: config.activePort ?? (config.portMode === "fixed" ? config.port : null),
    }));
  }

  /**
   * Checks the HTTP availability of a configured server route.
   *
   * @param servers - The project's server manager.
   * @param link - The configured server ID and requested path.
   * @param signal - The cancellation signal.
   * @returns The HTTP observation or server failure.
   */
  static async checkServer(servers: ServerManager, link: TestLink, signal: AbortSignal): Promise<ServerObservation> {
    let url: string | undefined;
    try {
      signal.throwIfAborted();
      validateServerPath(link.path);
      const server = servers.state().find(config => config.id === link.serverId);
      if (server?.status !== "Running" && server?.status !== "Starting") {
        await servers.control("start", link.serverId);
      }
      const deadline = Date.now() + 10_000;
      let lastError = "Server did not respond.";
      do {
        signal.throwIfAborted();
        const status = servers.state().find(config => config.id === link.serverId)?.status;
        if (status === "Failed" || status === "Stopped" || status === "Stopping") {
          throw new Error(`Server is ${status.toLowerCase()}. Check its logs in Servers.`);
        }
        try {
          url = servers.link(link.serverId, link.path);
          const response = await fetch(url, {
            method: "GET",
            redirect: "manual",
            signal: AbortSignal.any([signal, AbortSignal.timeout(1000)]),
          });
          const contentType = response.headers.get("content-type") ?? undefined;
          await response.body?.cancel();
          return { ...link, url, status: response.status, contentType };
        } catch (error) {
          signal.throwIfAborted();
          lastError = error instanceof Error ? error.message : lastError;
        }
        await delay(250, undefined, { signal });
      } while (Date.now() < deadline);
      throw new Error(lastError);
    } catch (error) {
      signal.throwIfAborted();
      return { ...link, url, error: error instanceof Error ? error.message : "Server check failed." };
    }
  }
}
