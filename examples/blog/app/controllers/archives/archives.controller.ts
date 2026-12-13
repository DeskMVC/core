import type { Request, Response } from "@deskmvc/mvc";
import { listPosts } from "../../models/posts.ts";

export default class ArchivesController {
  async indexAction(_req: Request, res: Response) {
    const posts = (await listPosts()).map(({ id, title }) => ({ id, title }));
    res.send({ posts });
  }
}
