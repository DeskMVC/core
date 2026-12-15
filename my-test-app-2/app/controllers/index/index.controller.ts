import type { Request, Response } from "@deskmvc/mvc";
import { createGreeting, resourceLinks } from "../../models/greeting.ts";

export default class IndexController {
  indexAction(_req: Request, res: Response) {
    res.send({ message: createGreeting(), links: resourceLinks });
  }
}
