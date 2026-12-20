import { dialog } from "electron";
import type { Request, Response } from "@deskmvc/mvc";
import { importMedia, freeze, narrate, openProject, listProjects, saveProject, startExport, exportStatus, cancelExport } from "../../models/editor.ts";
import type { Project } from "../../models/timeline.ts";

function body(req: Request) {
  if (!req.body || typeof req.body !== "object") throw new Error("Missing request data.");
  return req.body as Record<string, unknown>;
}
export default class IndexController {
  async indexAction(_req: Request, res: Response) { res.send({ initial: await openProject(), projects: await listProjects() }); }
  async importAction(_req: Request, res: Response) {
    const result = await dialog.showOpenDialog({ properties: ["openFile", "multiSelections"], filters: [{ name: "Media", extensions: ["mp4", "mov", "mkv", "webm", "mp3", "wav", "m4a", "aac", "png", "jpg", "jpeg", "webp"] }] });
    res.json(await Promise.all(result.filePaths.map(importMedia)));
  }
  async freezeAction(req: Request, res: Response) {
    const { path, time } = body(req);
    res.json(await freeze(path as string, time as number));
  }
  async narrateAction(req: Request, res: Response) {
    const { text, voice } = body(req);
    res.json(await narrate(text as string, voice as Parameters<typeof narrate>[1]));
  }
  async saveAction(req: Request, res: Response) { await saveProject(body(req).project as Project); res.json(true); }
  async openAction(req: Request, res: Response) {
    const name = body(req).name;
    if (typeof name !== "string") throw new Error("Select a saved project.");
    res.json(await openProject(name));
  }
  async projectsAction(_req: Request, res: Response) { res.json(await listProjects()); }
  async exportAction(req: Request, res: Response) {
    const result = await dialog.showSaveDialog({ defaultPath: "video.mp4", filters: [{ name: "MP4", extensions: ["mp4"] }] });
    if (result.filePath) startExport(body(req).project as Project, result.filePath);
    res.json(!result.canceled);
  }
  statusAction(_req: Request, res: Response) { res.json(exportStatus() ?? null); }
  cancelAction(_req: Request, res: Response) { cancelExport(); res.json(true); }
}
