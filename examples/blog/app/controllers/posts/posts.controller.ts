import type { Request, Response } from "@deskmvc/mvc";
import { deletePost, getPost, listPosts, savePost } from "../../models/posts.ts";

export default class PostsController {
  async indexAction(_req: Request, res: Response) {
    res.send({ posts: (await listPosts()).slice(0, 6) });
  }

  async createAction(req: Request, res: Response) {
    if (req.body === undefined) {
      res.send({});
      return;
    }
    res.json({ post: await savePost(undefined, req.body) });
  }

  async editAction(req: Request, res: Response) {
    const id = req.params.id;
    if (req.body === undefined) {
      res.send({ post: await getPost(id) });
      return;
    }
    if (!id) throw new Error("Expected a post ID.");
    res.json({ post: await savePost(id, req.body) });
  }

  async deleteAction(req: Request, res: Response) {
    await deletePost(req.params.id);
    res.json({ deleted: true });
  }
}
