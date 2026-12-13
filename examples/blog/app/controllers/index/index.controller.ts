import type { Request, Response } from "@deskmvc/mvc";

export default class IndexController {
  indexAction(_req: Request, res: Response) {
    res.send({ title: "Blog" });
  }
}
