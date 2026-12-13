import type { Request, Response } from "@deskmvc/mvc";
import { listMembers } from "../../models/admin.ts";

export default class MembersController {
  indexAction(_req: Request, res: Response) {
    res.send({ members: listMembers() });
  }
}
