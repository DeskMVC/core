import { createInterface } from "node:readline";
import { createHash } from "node:crypto";
import { stat } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { app, BrowserWindow, dialog, ipcMain, shell, Menu, nativeTheme, nativeImage, powerMonitor, type BrowserWindowConstructorOptions } from "electron";
import { discoverControllers, registerDispatch } from "./src/desktop.ts";
import { registerEvents } from "./src/events.ts";
import { promptForSecret } from "./src/secret-prompt.ts";
import { createSecretScope } from "./src/secrets.ts";

import type { DesktopConfig } from "./src/config.ts";

async function loadWindowConfig(projectRoot: string): Promise<DesktopConfig> {
  const configFile = join(projectRoot, "app.ts");
  try {
    await stat(configFile);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return {};
    throw error;
  }
  const { default: config } = await import(pathToFileURL(configFile).href);
  return config ?? {};
}

if (process.env.DESKMVC_USER_DATA_DIR) {
  app.setPath("userData", process.env.DESKMVC_USER_DATA_DIR);
  app.setPath("sessionData", process.env.DESKMVC_USER_DATA_DIR);
  if (process.env.TMPDIR) app.setPath("temp", process.env.TMPDIR);
}
if (process.env.DESKMVC_APP_TITLE) app.setName(process.env.DESKMVC_APP_TITLE);

async function start() {
  await app.whenReady();
  const projectRoot = app.getAppPath();
  const renderer = join(projectRoot, "dist", "index.html");
  const preload = fileURLToPath(new URL("./src/preload.cjs", import.meta.url));
  const [controllers, desktop] = await Promise.all([
    discoverControllers(projectRoot),
    loadWindowConfig(projectRoot),
  ]);

  const config = desktop.window ?? {};
  const iconPath = config.icon && (isAbsolute(config.icon) ? config.icon : join(projectRoot, config.icon));
  if (iconPath && app.dock) app.dock.setIcon(nativeImage.createFromPath(iconPath));
  if (config.themeSource) nativeTheme.themeSource = config.themeSource;
  if (desktop.about) app.setAboutPanelOptions(desktop.about);
  if (desktop.menu) {
    const commands = new Set(desktop.commands ?? []);
    function bindCommands(items: NonNullable<DesktopConfig["menu"]>): NonNullable<DesktopConfig["menu"]> {
      return items.map(item => ({ ...item,
        ...(Array.isArray(item.submenu) ? { submenu: bindCommands(item.submenu) } : {}),
        ...(item.id && commands.has(item.id) ? { click: () => BrowserWindow.getFocusedWindow()?.webContents.send("desk-mvc:command", item.id) } : {}),
      }));
    }
    const menu = Menu.buildFromTemplate(bindCommands(desktop.menu));
    Menu.setApplicationMenu(menu);
    const defaults = new Map([...commands].map(id => [id, menu.getMenuItemById(id)?.enabled ?? false]));
    const windowStates = new WeakMap<Electron.WebContents, Record<string, boolean>>();
    function applyState(sender: Electron.WebContents) {
      const state = windowStates.get(sender);
      for (const id of commands) {
        const item = menu.getMenuItemById(id);
        if (item) item.enabled = state?.[id] ?? defaults.get(id) ?? false;
      }
    }
    if (commands.size) {
      app.on("browser-window-focus", (_event, window) => applyState(window.webContents));
      ipcMain.handle("desk-mvc:command-state", (event, state: unknown) => {
        const frame = event.senderFrame;
        if (!frame || frame.parent || frame.url.split("#")[0] !== pathToFileURL(renderer).href) throw new Error("Unrecognized DeskMVC renderer.");
        if (!state || typeof state !== "object" || Array.isArray(state)) throw new Error("Expected command state.");
        const next = { ...windowStates.get(event.sender) };
        for (const [id, enabled] of Object.entries(state)) {
          if (!commands.has(id) || typeof enabled !== "boolean") throw new Error("Invalid command state.");
          next[id] = enabled;
        }
        windowStates.set(event.sender, next);
        if (BrowserWindow.getFocusedWindow()?.webContents === event.sender) applyState(event.sender);
      });
    }
  }
  if (desktop.lifecycle?.suspend) powerMonitor.on("suspend", desktop.lifecycle.suspend);
  if (desktop.lifecycle?.resume) powerMonitor.on("resume", desktop.lifecycle.resume);
  let quitReady = false;
  let quitting = false;
  app.on("before-quit", event => {
    if (quitReady || !desktop.lifecycle?.beforeQuit) return;
    event.preventDefault();
    if (quitting) return;
    quitting = true;
    Promise.resolve().then(desktop.lifecycle.beforeQuit).then(() => { quitReady = true; app.quit(); }, fail);
  });
  app.on("window-all-closed", () => {
    if (config.quitOnClose ?? (Boolean(process.env.DESKMVC_APP_ID) || process.platform !== "darwin")) app.quit();
  });

  const withSecrets = createSecretScope(() => {
    const appIdentity = process.env.DESKMVC_APP_ID ?? (app.isPackaged ? app.getPath("userData") : projectRoot);
    const namespace = createHash("sha256").update(appIdentity).digest("hex");
    return `DeskMVC/${process.env.DESKMVC_APP_ID ?? app.getName()}/${namespace}`;
  });
  registerDispatch(ipcMain, renderer, controllers, (sender, action) =>
    withSecrets((key, save) => promptForSecret(sender, key, save), action));
  registerEvents(ipcMain, renderer);

  const externalLinks = new Set((config.externalLinks ?? []).map(href => new URL(href))
    .filter(url => url.protocol === "https:" || url.protocol === "http:")
    .map(url => url.href));

  async function openWindow() {
    const options: BrowserWindowConstructorOptions = { title: config.title, icon: iconPath, width: config.width, height: config.height, minWidth: config.minWidth, minHeight: config.minHeight, webPreferences: { preload, contextIsolation: true, nodeIntegration: false, sandbox: true } };
    const window = new BrowserWindow(options);
    window.webContents.setWindowOpenHandler(({ url }) => {
      if (externalLinks.has(url)) void shell.openExternal(url).catch(console.error);
      return { action: externalLinks.has(url) || process.env.DESKMVC_APP_ID ? "deny" : "allow" };
    });

    if (externalLinks.size || process.env.DESKMVC_APP_ID) {
      window.webContents.on("will-navigate", event => {
        if (!externalLinks.has(event.url)) {
          if (process.env.DESKMVC_APP_ID) event.preventDefault();
          return;
        }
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

    const ready = process.env.DESKMVC_READY_TOKEN ? new Promise<void>((resolve, reject) => {
      const receive = (event: Electron.IpcMainEvent, status: unknown) => {
        if (event.sender !== window.webContents || event.senderFrame?.parent || event.senderFrame?.url.split("#")[0] !== pathToFileURL(renderer).href) return;
        ipcMain.removeListener("desk-mvc:renderer-ready", receive);
        if (status === "ready") resolve();
        else reject(new Error("Initial DeskMVC view failed to load."));
      };
      ipcMain.on("desk-mvc:renderer-ready", receive);
      window.once("closed", () => { ipcMain.removeListener("desk-mvc:renderer-ready", receive); reject(new Error("Window closed before the renderer was ready.")); });
    }) : Promise.resolve();
    await Promise.all([window.loadFile(renderer), ready]);
    if (!window.isVisible()) await new Promise<void>(resolve => window.once("show", resolve));
  }

  if (process.env.DESKMVC_READY_TOKEN) {
    const input = createInterface({ input: process.stdin });
    input.on("line", line => { if (line === `${process.env.DESKMVC_READY_TOKEN}:quit`) app.quit(); });
    input.on("close", () => app.quit());
  }
  await openWindow();
  await desktop.lifecycle?.ready?.();
  if (process.env.DESKMVC_READY_TOKEN) process.stdout.write(`\n${process.env.DESKMVC_READY_TOKEN}\n`);
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) void openWindow().catch(fail);
  });
}

function fail(error: unknown) {
  console.error("DeskMVC failed to start.", error);
  app.exit(1);
}

void start().catch(fail);
