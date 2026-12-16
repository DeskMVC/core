import { createHash } from "node:crypto";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { app, BrowserWindow, dialog, ipcMain, shell } from "electron";
import { discoverControllers, registerDispatch } from "./src/desktop.ts";
import { promptForSecret } from "./src/secret-prompt.ts";
import { createSecretScope } from "./src/secrets.ts";

type WindowConfig = {
  confirmUnsavedChanges?: boolean;
  externalLinks?: string[];
};

async function loadWindowConfig(projectRoot: string): Promise<WindowConfig> {
  const configFile = join(projectRoot, "app.ts");
  try {
    await stat(configFile);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return {};
    throw error;
  }
  const { default: config } = await import(pathToFileURL(configFile).href);
  return config?.window ?? {};
}

async function start() {
  await app.whenReady();
  const projectRoot = app.getAppPath();
  const renderer = join(projectRoot, "dist", "index.html");
  const preload = fileURLToPath(new URL("./src/preload.cjs", import.meta.url));
  const [controllers, config] = await Promise.all([
    discoverControllers(projectRoot),
    loadWindowConfig(projectRoot),
  ]);

  const withSecrets = createSecretScope(() => {
    const appIdentity = app.isPackaged ? app.getPath("userData") : projectRoot;
    const namespace = createHash("sha256").update(appIdentity).digest("hex");
    return `DeskMVC/${app.getName()}/${namespace}`;
  });
  registerDispatch(ipcMain, renderer, controllers, (sender, action) =>
    withSecrets((key, save) => promptForSecret(sender, key, save), action));

  const externalLinks = new Set((config.externalLinks ?? []).map(href => new URL(href))
    .filter(url => url.protocol === "https:" || url.protocol === "http:")
    .map(url => url.href));

  function openWindow() {
    const window = new BrowserWindow({ webPreferences: { preload } });

    if (externalLinks.size) {
      window.webContents.on("will-navigate", event => {
        if (!externalLinks.has(event.url)) return;
        event.preventDefault();
        void shell.openExternal(event.url).catch(error => console.error("Could not open the link.", error));
      });
    }

    if (config.confirmUnsavedChanges) {
      window.webContents.on("will-prevent-unload", event => {
        const choice = dialog.showMessageBoxSync(window, {
          type: "warning",
          message: "Discard unsaved changes?",
          buttons: ["Keep editing", "Discard changes"],
          defaultId: 0,
          cancelId: 0,
        });
        if (choice === 1) event.preventDefault();
      });
    }

    return window.loadFile(renderer);
  }

  await openWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void openWindow().catch(fail);
  });
}

function fail(error: unknown) {
  console.error("DeskMVC failed to start.", error);
  app.exit(1);
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

void start().catch(fail);
