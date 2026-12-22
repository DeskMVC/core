import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { temporaryDirectory } from "./fixtures.mjs";

test("desktop startup uses default window behavior and reports a failed activation", async (t) => {
  const project = await temporaryDirectory(t);
  const activated = Promise.withResolvers();
  const failed = Promise.withResolvers();
  const app = Object.assign(new EventEmitter(), {
    whenReady: async () => {},
    getAppPath: () => project,
    exit: code => failed.resolve(code),
  });
  app.on("newListener", event => {
    if (event === "activate") activated.resolve();
  });
  let attempts = 0;
  class BrowserWindow {
    webContents = Object.assign(new EventEmitter(), { setWindowOpenHandler() {} });

    async loadFile() {
      if (++attempts === 2) throw new Error("Could not load window");
      assert.equal(this.webContents.listenerCount("will-navigate"), 0);
      assert.equal(this.webContents.listenerCount("will-prevent-unload"), 0);
    }

    isVisible() { return true; }

    static getAllWindows() {
      return [];
    }
  }
  const report = t.mock.method(console, "error", () => {});
  t.mock.module("electron", { exports: {
    app, BrowserWindow, dialog: {}, ipcMain: { handle() {} }, shell: {}, Menu: {}, nativeTheme: {}, nativeImage: {}, powerMonitor: {},
  } });
  await import("../packages/mvc/desktop.ts");
  await activated.promise;
  app.emit("activate");
  assert.equal(await failed.promise, 1);
  const recorded = report.mock.calls.find(call => call.arguments[0] === "DeskMVC failed to start.");
  assert.match(recorded?.arguments[1]?.message ?? "", /Could not load window/);
});
