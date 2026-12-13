import type { Request, Response } from "@deskmvc/mvc";
import { addTodo, completeTodo, deleteTodo, listTodos } from "../../models/todos.ts";

function bodyObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Expected a task.");
  return body as Record<string, unknown>;
}

function todoId(id: unknown) {
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id < 1) {
    throw new Error("Invalid task ID.");
  }
  return id;
}

export default class IndexController {
  async indexAction(_req: Request, res: Response) {
    res.send({ todos: await listTodos() });
  }

  async addAction(req: Request, res: Response) {
    const { title } = bodyObject(req.body);
    if (typeof title !== "string") throw new Error("Expected a task title.");
    res.json({ todos: await addTodo(title) });
  }

  async completeAction(req: Request, res: Response) {
    const { id, completed } = bodyObject(req.body);
    if (typeof completed !== "boolean") throw new Error("Expected a completion status.");
    res.json({ todos: await completeTodo(todoId(id), completed) });
  }

  async deleteAction(req: Request, res: Response) {
    const { id } = bodyObject(req.body);
    res.json({ todos: await deleteTodo(todoId(id)) });
  }
}
