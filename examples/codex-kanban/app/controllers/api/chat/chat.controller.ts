import type { Request, Response } from "@deskmvc/mvc";
import { Projects } from "../../../models/projects.ts";

/**
 * The project chat API controller.
 *
 * Responsible for JSON endpoints for conversation state, issue threads, prompts, and clarification
 * replies.
 */
export default class ChatController {
  /** Returns the project's chat and activity state as JSON. */
  async stateAction(req: Request, res: Response) {
    res.json((await Projects.getManager(req.params.project)).chatState());
  }

  /** Returns the conversation history for the requested issue. */
  async threadAction(req: Request, res: Response) {
    res.json((await Projects.getManager(req.params.project)).issueThread(req.params.id));
  }

  /** Submits a general or issue-specific prompt and returns the current chat state. */
  async sendAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    res.json(await (await Projects.getManager(req.params.project)).sendChat(body?.message, body?.issueId));
  }

  /** Submits a response to the specified development question and returns the updated chat state. */
  async answerAction(req: Request, res: Response) {
    const body = req.body as Record<string, unknown> | undefined;
    res.json(await (await Projects.getManager(req.params.project)).answerChat(body?.issueId, body?.questionId, body?.answer));
  }
}
