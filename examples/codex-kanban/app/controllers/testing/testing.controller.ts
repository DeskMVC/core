import type { Request, Response } from "@deskmvc/mvc";
import type { BoardState } from "../../models/manager.ts";
import { Projects } from "../../models/projects.ts";

/** The Testing page's issue, checklist, and server state. */
export type TestingState = Pick<BoardState, "issues" | "testing" | "version" | "servers">;

/** Returns the Testing-specific portion of the project board state. */
function testingState(board: BoardState): TestingState {
  return { issues: board.issues.filter(issue => issue.stage === "Testing"), testing: board.testing, servers: board.servers, version: board.version };
}

/**
 * The Testing controller.
 *
 * Responsible for the Testing page, captured evidence, checklist actions, and testing feedback.
 */
export default class TestingController {
  /** Renders the Testing page with the project's current Testing issues. */
  async indexAction(req: Request, res: Response) {
    const manager = await Projects.getManager(req.params.project);
    const initial = testingState(await manager.dispatch("view", { view: "testing" }));
    res.send({ initial, project: manager.project });
  }

  /** Returns the current Testing state as JSON. */
  async stateAction(req: Request, res: Response) {
    res.json(testingState((await Projects.getManager(req.params.project)).boardState()));
  }

  /** Returns the captured page evidence associated with the requested issue and screenshot IDs. */
  async screenshotAction(req: Request, res: Response) {
    res.json(await (await Projects.getManager(req.params.project)).readScreenshot(req.params.issueId, req.params.id));
  }

  /** Updates a manual checklist item and returns the updated Testing state. */
  async checkAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    res.json(testingState(await (await Projects.getManager(req.params.project)).dispatch("test-check", {
      id: body?.id, index: body?.index, checked: body?.checked,
    })));
  }

  /** Requests checklist generation for the selected issue. */
  async generateAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    res.json(testingState(await (await Projects.getManager(req.params.project)).dispatch("test-script", { id: body?.id })));
  }

  /**
   * Records testing feedback and returns the issue to Dev.
   *
   * @throws If the request does not contain feedback text.
   */
  async feedbackAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    if (typeof body?.feedback !== "string") throw new Error("Enter feedback.");
    res.json(testingState(await (await Projects.getManager(req.params.project)).dispatch("testing-result", {
      id: body.id, feedback: body.feedback,
    })));
  }
}
