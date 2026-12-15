import type { Request, Response } from "@deskmvc/mvc";
import { listNotes, saveNote } from "../../models/notes.ts";

export default class IndexController {
  async indexAction(_req: Request, res: Response) {
    res.send({ notes: await listNotes() });
  }

  async saveAction(req: Request, res: Response) {
    if (!req.body || typeof req.body !== "object" || !("markdown" in req.body)) {
      throw new Error("Expected a note.");
    }
    const id = "id" in req.body ? req.body.id : undefined;
    res.json({ note: await saveNote(id, req.body.markdown) });
  }
}
