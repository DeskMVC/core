import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { temporaryDirectory } from "./fixtures.mjs";

test("desktop startup creates a window and applies the configured navigation and close behavior", async (t) => {
  const project = await temporaryDirectory(t);
  await writeFile(join(project, "app.ts"), `export default { window: {
    externalLinks: ["https://example.invalid/docs", "mailto:test@example.invalid"],
    confirmUnsavedChanges: true,
  }, commands: ["save"], menu: [{ label: "File", submenu: [{ id: "save", label: "Save", enabled: false }] }] };`);

  const windows = [];
  const loaded = Promise.withResolvers();
  class BrowserWindow {
    webContents = Object.assign(new EventEmitter(), { setWindowOpenHandler() {}, send: t.mock.fn() });

    constructor(options) {
      this.options = options;
      windows.push(this);
    }

    async loadFile(file) {
      loaded.resolve(file);
    }

    isVisible() { return true; }

    static getFocusedWindow() { return windows[0] ?? null; }

    static getAllWindows() {
      return windows;
    }
  }

  const app = Object.assign(new EventEmitter(), {
    whenReady: async () => {},
    getAppPath: () => project,
    quit: t.mock.fn(),
    exit: t.mock.fn(code => loaded.reject(new Error(`Electron exited with status ${code}`))),
  });
  const activated = Promise.withResolvers();
  app.on("newListener", event => { if (event === "activate") activated.resolve(); });
  const ipcMain = { handle: t.mock.fn() };
  const dialog = { showMessageBoxSync: t.mock.fn(() => 0) };
  const shell = { openExternal: t.mock.fn(async () => {}) };
  let menuItem;
  const Menu = {
    buildFromTemplate(template) {
      menuItem = { ...template[0].submenu[0] };
      return { getMenuItemById: id => id === "save" ? menuItem : null };
    },
    setApplicationMenu() {},
  };
  t.mock.module("electron", { exports: { app, BrowserWindow, dialog, ipcMain, shell, Menu, nativeTheme: {}, nativeImage: {}, powerMonitor: {} } });
  await import("../packages/mvc/desktop.js");
  assert.equal(await loaded.promise, join(project, "dist", "index.html"));
  await activated.promise;
  assert.ok(ipcMain.handle.mock.calls.some(call => call.arguments[0] === "desk-mvc:dispatch"));

  const [window] = windows;
  assert.ok(window.options.webPreferences.preload.endsWith(join("src", "preload.cjs")));
  const commandState = ipcMain.handle.mock.calls.find(call => call.arguments[0] === "desk-mvc:command-state").arguments[1];
  const senderFrame = { url: new URL(`file://${join(project, "dist", "index.html")}`).href };
  commandState({ senderFrame, sender: window.webContents }, { save: true });
  assert.equal(menuItem.enabled, true);
  assert.throws(() => commandState({ senderFrame, sender: window.webContents }, { unknown: true }), /Invalid command state/);
  menuItem.click();
  assert.deepEqual(window.webContents.send.mock.calls[0].arguments, ["desk-mvc:command", "save"]);
  const preventDefault = t.mock.fn();
  const { webContents } = window;
  webContents.emit("will-navigate", { url: "mailto:test@example.invalid", preventDefault });
  webContents.emit("will-navigate", { url: "https://example.invalid/other", preventDefault });
  assert.equal(preventDefault.mock.callCount(), 0);
  assert.equal(shell.openExternal.mock.callCount(), 0);
  webContents.emit("will-navigate", { url: "https://example.invalid/docs", preventDefault });
  assert.equal(preventDefault.mock.callCount(), 1);
  assert.deepEqual(shell.openExternal.mock.calls[0].arguments, ["https://example.invalid/docs"]);

  const openFailure = Promise.withResolvers();
  t.mock.method(console, "error", (...args) => {
    if (args[0] === "Could not open the link.") openFailure.resolve(args[1]);
  });
  shell.openExternal.mock.mockImplementation(async () => { throw new Error("No external handler"); });
  webContents.emit("will-navigate", { url: "https://example.invalid/docs", preventDefault });
  assert.match((await openFailure.promise).message, /No external handler/);

  preventDefault.mock.resetCalls();
  webContents.emit("will-prevent-unload", { preventDefault });
  assert.equal(preventDefault.mock.callCount(), 0);
  dialog.showMessageBoxSync.mock.mockImplementation(() => 1);
  webContents.emit("will-prevent-unload", { preventDefault });
  assert.equal(preventDefault.mock.callCount(), 1);

  app.emit("activate");
  assert.equal(windows.length, 1);
  windows.pop();
  app.emit("activate");
  assert.equal(windows.length, 1);
  assert.notEqual(windows[0], window);

  app.emit("window-all-closed");
  assert.equal(app.quit.mock.callCount(), process.platform === "darwin" ? 0 : 1);
  assert.equal(app.exit.mock.callCount(), 0);
});
