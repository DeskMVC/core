import type { Request, Response } from "@deskmvc/mvc";
import { listActivity } from "../../models/admin.ts";

export default class ActivityController {
  indexAction(_req: Request, res: Response) {
    res.send({ activity: listActivity() });
  }
}
