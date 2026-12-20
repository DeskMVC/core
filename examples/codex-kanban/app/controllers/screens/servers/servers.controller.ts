import type { Request, Response } from "@deskmvc/mvc";
import { Projects } from "../../../models/projects.ts";
import { validateServerPath } from "../../../models/server-info.ts";
import { ServerTesting } from "../../../models/server-testing.ts";
import { returnPage } from "../return-page.ts";

/**
 * The Servers screen controller.
 *
 * Responsible for the project's server configuration, process state, lifecycle operations, and test
 * page navigation.
 */
export default class ServersController {
  /** Renders the Servers screen with the current process state and return destination. */
  async indexAction(req: Request, res: Response) {
    const manager = await Projects.getManager(req.params.project);
    res.send({ initial: manager.servers.state(), project: manager.project, returnPage: returnPage(req.params.from) });
  }

  /** Returns the current project servers and process output as JSON. */
  async stateAction(req: Request, res: Response) {
    res.json((await Projects.getManager(req.params.project)).servers.state());
  }

  /** Saves server configuration and returns the current server state. */
  async saveAction(req: Request, res: Response) {
    res.json(await (await Projects.getManager(req.params.project)).servers.save((req.body ?? {}) as Record<string, unknown>));
  }

  /**
   * Executes the requested server lifecycle operation.
   *
   * @throws If the request does not contain a server action.
   */
  async controlAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    if (typeof body?.action !== "string") throw new Error("Choose a server action.");
    res.json(await (await Projects.getManager(req.params.project)).servers.control(body.action, body.id));
  }

  /**
   * Opens the requested configured server route in the system browser.
   *
   * @throws If the route is invalid or the server cannot provide a local URL.
   */
  async openAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    if (typeof body?.path !== "string") throw new Error("Expected a relative test path.");
    validateServerPath(body.path);
    const { servers } = await Projects.getManager(req.params.project);
    const server = servers.state().find(candidate => candidate.id === body.serverId);
    if (server && !server.url) {
      const observation = await ServerTesting.checkServer(servers, { serverId: server.id, path: body.path }, new AbortController().signal);
      if (observation.error) throw new Error(observation.error);
    }
    const url = servers.link(body.serverId, body.path);
    const { shell } = await import("electron");
    await shell.openExternal(url);
    res.json({ opened: true });
  }
}
