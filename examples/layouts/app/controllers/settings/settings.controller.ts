import type { Request, Response } from "@deskmvc/mvc";
import { readSettings, saveSettings } from "../../models/settings.ts";

export default class SettingsController {
  async indexAction(_req: Request, res: Response) {
    res.send({ settings: await readSettings() });
  }

  async currentAction(_req: Request, res: Response) {
    res.json({ settings: await readSettings() });
  }

  async saveAction(req: Request, res: Response) {
    res.json({ settings: await saveSettings(req.body) });
  }
}
