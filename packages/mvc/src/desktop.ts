import { glob } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import type { IpcMain, WebContents } from "electron";
import { dispatch, type ActionResult, type Controller } from "./dispatch.ts";

export async function discoverControllers(projectRoot: string) {
  const entries: [string, Controller][] = [];
  const directory = join(projectRoot, "app", "controllers");

  for await (const file of glob("**/*.controller.ts", { cwd: directory })) {
    const name = basename(dirname(file));
    if (basename(file) !== `${name}.controller.ts`) continue;
    const module = await import(pathToFileURL(join(directory, file)).href);
    if (typeof module.default !== "function" || !module.default.prototype) {
      throw new Error(`Expected a default-exported controller class in ${file}.`);
    }
    entries.push([dirname(file).replaceAll("\\", "/"), module.default]);
  }

  return Object.fromEntries(entries);
}

export function registerDispatch(
  ipcMain: IpcMain,
  renderer: string,
  controllers: Record<string, Controller>,
  runAction: (sender: WebContents, action: () => Promise<boolean>) => Promise<boolean> =
    (_sender, action) => action(),
) {
  const rendererURL = pathToFileURL(renderer).href;

  ipcMain.handle("desk-mvc:dispatch", async (event, id, route, body) => {
    const frame = event.senderFrame;
    if (!frame || frame.parent || frame.url.split("#")[0] !== rendererURL) {
      throw new Error("Unrecognized DeskMVC renderer.");
    }
    if (typeof route !== "string") throw new Error("Expected a route.");

    let latest: { revision: number; result: ActionResult } | undefined;
    let revision = 0;
    const found = await runAction(event.sender, () => dispatch(controllers, route, body, result => {
      latest = { revision: ++revision, result };
      if (result.kind === "view" && !frame.detached) frame.send("desk-mvc:props", id, latest);
    }));
    if (found && !latest) throw new Error("Controller action did not send a response.");
    return latest;
  });
}

export type { DesktopConfig, WindowConfig } from "./config.ts";
export { createEventChannel, createLogChannel, type EventChannelOptions } from "./events.ts";

/** Resolve the writable settings directory for standalone and managed applications. */
export async function applicationSettingsDirectory() {
  const { app } = await import("electron");
  return app.getPath("userData");
}
