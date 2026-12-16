import type { Request, Response } from "@deskmvc/mvc";
import { SecretCancelledError } from "@deskmvc/mvc/secrets";
import { MAX_MESSAGE_LENGTH } from "../../chat-limits.ts";
import { sendMessage, summarizeThread } from "../../models/chat.ts";
import { defaultModel, models } from "../../models/options.ts";
import { chatStore, ThreadChangedError } from "../../models/threads.ts";

function isThreadId(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

type ModelSelection = { model?: unknown; effort?: unknown };

function resolveSelection(selection: ModelSelection | null | undefined) {
  const model = models.find(option => option.id === selection?.model);
  const effort = model?.efforts.find(option => option === selection?.effort);
  if (model && effort) return { model: model.id, effort };
}

export default class IndexController {
  async indexAction(_req: Request, res: Response) {
    try {
      const store = await chatStore();
      res.send({ threads: store.listThreads(), defaultModel, models });
    } catch {
      res.send({ threads: [], defaultModel, models, initialError: "Could not open the chat database." });
    }
  }

  async threadAction(req: Request, res: Response) {
    const id = Number(req.params.id);
    if (!isThreadId(id)) {
      res.json({ error: "Select a saved thread." });
      return;
    }

    try {
      const result = (await chatStore()).readThread(id);
      res.json(result ? { thread: result.thread } : { error: "This thread could not be found." });
    } catch {
      res.json({ error: "Could not read the saved thread." });
    }
  }

  async summarizeAction(req: Request, res: Response) {
    const body = req.body as (ModelSelection & { threadId?: unknown }) | null | undefined;
    const id = body?.threadId;
    const selection = resolveSelection(body);
    if (!isThreadId(id) || !selection) {
      res.json({ error: "Select a saved thread, model, and reasoning effort." });
      return;
    }

    try {
      const result = await summarizeThread(id, selection.model, selection.effort);
      res.json(result);
    } catch (error) {
      res.json({ error: error instanceof SecretCancelledError
        ? "API key entry was cancelled."
        : "Could not summarize the thread. Check your API key, model access, and connection." });
    }
  }

  async deleteThreadAction(req: Request, res: Response) {
    const body = req.body as { threadId?: unknown } | null | undefined;
    if (!isThreadId(body?.threadId)) {
      res.json({ error: "Select a saved thread." });
      return;
    }

    try {
      const store = await chatStore();
      store.deleteThread(body.threadId);
      res.json({ threads: store.listThreads() });
    } catch {
      res.json({ error: "Could not delete the saved thread." });
    }
  }

  async sendAction(req: Request, res: Response) {
    const body = req.body as (ModelSelection & { threadId?: unknown; text?: unknown }) | null | undefined;
    const threadId = body?.threadId;
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (threadId !== null && !isThreadId(threadId)) {
      res.json({ error: "Select a saved thread or start a new chat." });
      return;
    }
    if (!text || text.length > MAX_MESSAGE_LENGTH) {
      res.json({ error: `Enter a message between 1 and ${MAX_MESSAGE_LENGTH} characters.` });
      return;
    }

    const selection = resolveSelection(body);
    if (!selection) {
      res.json({ error: "Select a supported model and reasoning effort." });
      return;
    }

    try {
      const result = await sendMessage(threadId, text, selection.model, selection.effort);
      if (result.thread) res.json({ thread: result.thread, threads: result.threads });
      else res.json({ error: result.error });
    } catch (error) {
      if (error instanceof SecretCancelledError) {
        res.json({ error: "API key entry was cancelled." });
      } else if (error instanceof ThreadChangedError) {
        res.json({ error: "This thread changed. Reopen it before retrying." });
      } else {
        res.json({ error: "Could not send the message. Check your API key, model access, and connection." });
      }
    }
  }
}
