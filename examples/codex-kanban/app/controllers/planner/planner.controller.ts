import type { Request, Response } from "@deskmvc/mvc";
import { Projects } from "../../models/projects.ts";

/**
 * The Planner controller.
 *
 * Responsible for the feature planning page and its feature generation and backlog actions.
 */
export default class PlannerController {
  /** Renders the Planner page with the current project feature state. */
  async indexAction(req: Request, res: Response) {
    const manager = await Projects.getManager(req.params.project);
    res.send({ initial: manager.plannerState(), project: manager.project });
  }

  /** Returns the current planner state as JSON. */
  async stateAction(req: Request, res: Response) {
    res.json((await Projects.getManager(req.params.project)).plannerState());
  }

  /** Creates a feature plan from the supplied description and returns the updated planner state. */
  async generateAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    res.json(await (await Projects.getManager(req.params.project)).generateFeature(body?.description));
  }

  /** Promotes the requested feature or draft to the backlog and returns the updated planner state. */
  async addAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    res.json(await (await Projects.getManager(req.params.project)).addPlannedIssues(body?.featureId, body?.draftId));
  }
}
