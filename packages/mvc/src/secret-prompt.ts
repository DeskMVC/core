import { fileURLToPath } from "node:url";
import { BrowserWindow, type WebContents } from "electron";
import { SecretCancelledError } from "./secrets.ts";

const page = fileURLToPath(new URL("./secret-prompt.html", import.meta.url));
const preload = fileURLToPath(new URL("./secret-prompt.cjs", import.meta.url));

export async function promptForSecret(
  sender: WebContents,
  key: string,
  save: (value: string, global: boolean) => Promise<void>,
): Promise<string> {
  const parent = sender.isDestroyed() ? null : BrowserWindow.fromWebContents(sender);
  if (!parent) throw new SecretCancelledError();

  const window = new BrowserWindow({
    parent,
    modal: true,
    show: false,
    width: 420,
    height: 270,
    resizable: false,
    autoHideMenuBar: true,
    webPreferences: { preload, sandbox: true, contextIsolation: true, nodeIntegration: false },
  });

  try {
    return await new Promise<string>((resolve, reject) => {
      let saving = false;
      window.on("close", event => {
        if (saving) event.preventDefault();
      });
      window.once("closed", () => reject(new SecretCancelledError()));
      window.once("ready-to-show", () => window.show());
      window.webContents.on("will-navigate", event => event.preventDefault());
      window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      window.webContents.once("render-process-gone", () => window.destroy());
      window.webContents.ipc.handle("desk-mvc:save-secret", async (event, value: unknown, global: unknown) => {
        if (event.senderFrame !== window.webContents.mainFrame || saving) return false;
        if (typeof value !== "string" || !value.length || value.includes("\0")) return false;
        if (typeof global !== "boolean") return false;

        saving = true;
        try {
          await save(value, global);
        } catch {
          return false;
        } finally {
          saving = false;
        }
        resolve(value);
        return true;
      });

      void window.loadFile(page, { query: { key } }).catch(() => {
        reject(new Error("Could not load the secret dialog."));
      });
    });
  } finally {
    if (!window.isDestroyed()) window.destroy();
  }
}
