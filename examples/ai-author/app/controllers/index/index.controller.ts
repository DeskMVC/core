import type { Request, Response } from "@deskmvc/mvc";
import { SecretCancelledError } from "@deskmvc/mvc/secrets";
import { fields, projectStore, type ProjectFields } from "../../models/projects.ts";
import { generate } from "../../models/generation.ts";

function body(req: Request) {
  return (req.body ?? {}) as Record<string, unknown>;
}

function fail(res: Response, error: unknown, fallback: string) {
  res.json({ error: error instanceof SecretCancelledError ? "API key entry was cancelled." : fallback });
}

export default class IndexController {
  async indexAction(_req: Request, res: Response) {
    try {
      res.send({ projects: await (await projectStore()).list() });
    } catch {
      res.send({ projects: [], initialError: "Could not load projects." });
    }
  }

  async createAction(req: Request, res: Response) {
    const { title } = body(req);
    if (typeof title !== "string" || !title.trim() || title.length > 200) {
      res.json({ error: "Enter a project title of up to 200 characters." });
      return;
    }
    try {
      res.json({ project: await (await projectStore()).create(title) });
    } catch {
      res.json({ error: "Could not create the project." });
    }
  }

  async saveAction(req: Request, res: Response) {
    const data = body(req);
    const changes = {} as ProjectFields;
    for (const field of fields) {
      const value = data[field];
      if (typeof value !== "string" || (field === "title" && (!value.trim() || value.length > 200))) {
        res.json({ error: "Enter valid project fields and a title." });
        return;
      }
      changes[field] = field === "title" ? value.trim() : value;
    }
    try {
      res.json({ project: await (await projectStore()).update(data.id, data.revision, changes) });
    } catch {
      res.json({ error: "Could not save the project. Reopen it if it has changed elsewhere." });
    }
  }

  async generateAction(req: Request, res: Response) {
    const { id, revision, task, message } = body(req);
    if (task !== "outline" && task !== "draft" && task !== "chat") {
      res.json({ error: "Select a generation task." });
      return;
    }
    if (task === "chat" && (typeof message !== "string" || !message.trim())) {
      res.json({ error: "Enter a chat message." });
      return;
    }
    try {
      const store = await projectStore();
      const project = await store.current(id, revision);
      if (task === "draft" && !project.outline.trim()) {
        res.json({ error: "Create an outline before generating a draft." });
        return;
      }
      const answer = await generate(project, task, typeof message === "string" ? message : "");
      const changes = task === "chat"
        ? { messages: [...project.messages, { role: "user" as const, content: (message as string).trim() },
          { role: "assistant" as const, content: answer }] }
        : { [task]: answer };
      res.json({ project: await store.update(id, revision, changes) });
    } catch (error) {
      fail(res, error, "Generation failed. Check your API key, model access, connection, and project version.");
    }
  }

  async publishAction(req: Request, res: Response) {
    const { id, revision } = body(req);
    try {
      res.json({ path: await (await projectStore()).publish(id, revision) });
    } catch {
      res.json({ error: "Could not publish. Save a draft and check your workspace." });
    }
  }
}
