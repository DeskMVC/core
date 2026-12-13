import type { Request, Response } from "@deskmvc/mvc";
import { openNotes } from "../../models/notes.ts";

export default class IndexController {
  async indexAction(_req: Request, res: Response) {
    res.send({ notes: await (await openNotes()).list() });
  }

  async saveAction(req: Request, res: Response) {
    if (!req.body || typeof req.body !== "object" || !("markdown" in req.body)) {
      throw new Error("Expected a note.");
    }
    const id = "id" in req.body ? req.body.id : undefined;
    res.json({ note: await (await openNotes()).save(id, req.body.markdown) });
  }
}
