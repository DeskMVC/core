import type { Request, Response } from "@deskmvc/mvc";
import { stages } from "../../../models/issue.ts";
import { Projects } from "../../../models/projects.ts";
import { returnPage } from "../return-page.ts";

/**
 * The Settings screen controller.
 *
 * Responsible for rendering and saving the project's workflow agent skills.
 */
export default class SettingsController {
  /** Renders the Settings screen with the current agent skill instructions. */
  async indexAction(req: Request, res: Response) {
    const manager = await Projects.getManager(req.params.project);
    const { skills } = manager.boardState();
    res.send({ skills, stages, project: manager.project, returnPage: returnPage(req.params.from) });
  }

  /** Saves the selected workflow agent's instructions and returns the updated skills. */
  async saveAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    const { skills } = await (await Projects.getManager(req.params.project)).dispatch("skill", {
      stage: body?.stage,
      skill: body?.skill,
    });
    res.json({ skills });
  }
}
