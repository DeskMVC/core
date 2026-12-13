import type { Request, Response } from "@deskmvc/mvc";
import { listActivity, listMembers } from "../../models/admin.ts";

export default class IndexController {
  indexAction(_req: Request, res: Response) {
    const members = listMembers();
    res.send({
      members: members.length,
      active: members.filter(member => member.active).length,
      admins: members.filter(member => member.role === "Admin").length,
      activity: listActivity().slice(0, 2),
    });
  }
}
