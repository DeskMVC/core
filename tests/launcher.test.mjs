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
  } };`);

  const windows = [];
  const loaded = Promise.withResolvers();
  class BrowserWindow {
    webContents = new EventEmitter();

    constructor(options) {
      this.options = options;
      windows.push(this);
    }

    async loadFile(file) {
      loaded.resolve(file);
    }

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
  const ipcMain = { handle: t.mock.fn() };
  const dialog = { showMessageBoxSync: t.mock.fn(() => 0) };
  const shell = { openExternal: t.mock.fn(async () => {}) };
  t.mock.module("electron", { exports: { app, BrowserWindow, dialog, ipcMain, shell } });
  await import("../packages/mvc/desktop.js");
  assert.equal(await loaded.promise, join(project, "dist", "index.html"));
  await Promise.resolve();
  assert.equal(ipcMain.handle.mock.calls[0].arguments[0], "desk-mvc:dispatch");

  const [window] = windows;
  assert.ok(window.options.webPreferences.preload.endsWith(join("src", "preload.cjs")));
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
