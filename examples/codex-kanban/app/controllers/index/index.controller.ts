import type { Request, Response } from "@deskmvc/mvc";
import { Projects } from "../../models/projects.ts";
import { stages } from "../../models/issue.ts";

/**
 * The Workflow controller.
 *
 * Responsible for rendering the issue board and serving its state and workflow commands.
 */
export default class IndexController {
  /** Renders the Workflow page with the project's initial board state. */
  async indexAction(req: Request, res: Response) {
    const manager = await Projects.getManager(req.params.project);
    const initial = req.params.view === "workflow"
      ? await manager.dispatch("view", { view: "workflow" })
      : manager.boardState();
    res.send({ initial, stages, project: manager.project });
  }

  /** Returns the current project board state as JSON. */
  async stateAction(req: Request, res: Response) {
    res.json((await Projects.getManager(req.params.project)).boardState());
  }

  /**
   * Executes the requested workflow command and returns the updated board state.
   *
   * @throws If the request does not contain a valid command.
   */
  async changeAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    if (typeof body?.command !== "string") throw new Error("Expected a board action.");
    res.json(await (await Projects.getManager(req.params.project)).dispatch(body.command, body));
  }
}
