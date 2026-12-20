import type { Request, Response } from "@deskmvc/mvc";
import { Projects } from "../../../models/projects.ts";

/**
 * The project registry API controller.
 *
 * Responsible for JSON endpoints for project selection and creation.
 */
export default class ProjectsController {
  /** Returns the project registry and selected project ID. */
  async stateAction(_req: Request, res: Response) {
    res.json((await Projects.getProjects()).state());
  }

  /** Selects the requested project and returns the updated registry. */
  async selectAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    res.json(await (await Projects.getProjects()).select(body?.id));
  }

  /** Creates and selects a project using the supplied display name. */
  async createAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    res.json(await (await Projects.getProjects()).create(body?.name));
  }
}
