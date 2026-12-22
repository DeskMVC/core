import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { act, createElement as h } from "react";
import ts from "typescript";
import "../packages/ui/tests/load-ui.mjs";

const requireUI = createRequire(new URL("../packages/ui/package.json", import.meta.url));
const { JSDOM } = requireUI("jsdom");
const panel = new URL("../packages/plugins/devserver-ui/src/manager.tsx", import.meta.url).href;
registerHooks({
  load(url, context, next) {
    if (url !== panel) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022,
        inlineSourceMap: true, inlineSources: true },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});
const { ServerManager } = await import("../packages/plugins/devserver-ui/src/index.ts");

test("Dev Server UI exposes presets and delegates server lifecycle actions", async t => {
  const { window } = new JSDOM("<!doctype html>");
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  const { createRoot } = await import("react-dom/client");
  const container = window.document.createElement("div");
  window.document.body.append(container);
  const root = createRoot(container);
  t.after(() => { act(() => root.unmount()); window.close(); });
  const calls = [];
  const server = { id: "web", name: "Frontend", directory: "app", command: "vite", args: [], port: 5173,
    url: "http://127.0.0.1:5173/", status: "Stopped", output: "" };
  await act(async () => root.render(h(ServerManager, { servers: [server], defaultDirectory: "app",
    onControl: async (...args) => { calls.push(args); }, onSave: async () => {}, onOpen: async () => {} })));
  const button = name => [...container.querySelectorAll("button")].find(node => node.textContent === name);
  await act(async () => button("Start").click());
  assert.deepEqual(calls, [["web", "start"]]);
  assert.equal(button("Stop").disabled, true);
  await act(async () => button("+ New server").click());
  const select = container.querySelector("select");
  assert.ok([...select.options].some(option => option.value === "angular"));
  await act(async () => {
    select.value = "angular";
    select.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
  assert.equal([...container.querySelectorAll("label")].find(label => label.textContent === "Command").querySelector("input").value, "ng");
  assert.match(container.querySelector("textarea").value, /serve\n--host\n\{host\}/);
  const portMode = [...container.querySelectorAll("label")].find(label => label.textContent === "Port assignmentAutomaticFixed").querySelector("select");
  assert.equal(portMode.value, "auto");
  assert.equal(container.querySelector("input[type=number]"), null);
  await act(async () => {
    portMode.value = "fixed";
    portMode.dispatchEvent(new window.Event("change", { bubbles: true }));
  });
  assert.equal(container.querySelector("input[type=number]").value, "4200");
});

test("Dev Server UI renders and updates logs through the read-only Terminal plugin", async t => {
  const { window } = new JSDOM("<!doctype html>");
  const writes = [];
  let options;
  let disposals = 0;
  let disconnects = 0;
  class Terminal {
    constructor(value) { options = value; }
    loadAddon() {}
    open(host) { host.dataset.terminal = "open"; }
    write(text) { writes.push(text); }
    dispose() { disposals++; }
  }
  class FitAddon { fit() {} }
  class ResizeObserver {
    observe() {}
    disconnect() { disconnects++; }
  }
  t.mock.module(new URL("../packages/plugins/terminal/src/renderer.ts", import.meta.url).href, {
    exports: { Terminal, FitAddon },
  });
  Object.assign(globalThis, { window, document: window.document, ResizeObserver, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import("react-dom/client");
  const container = window.document.createElement("div");
  window.document.body.append(container);
  const root = createRoot(container);
  t.after(() => { act(() => root.unmount()); window.close(); });
  const server = { id: "web", name: "Frontend", directory: "app", command: "vite", args: [], port: 5173,
    url: "http://127.0.0.1:5173/", status: "Running" };
  const render = output => root.render(h(ServerManager, { servers: [{ ...server, output }], showTitle: false,
    onControl: async () => {}, onSave: async () => {}, onOpen: async () => {} }));
  const original = "\x1b[32mReady\x1b[0m\n";
  await act(async () => render(original));
  assert.equal(container.querySelector("h1"), null);
  assert.ok([...container.querySelectorAll("button")].some(button => button.textContent === "+ New server"));
  const details = container.querySelector("details");
  assert.equal(container.querySelector(".deskmvc-server-terminal"), null);
  await act(async () => {
    details.open = true;
    details.dispatchEvent(new window.Event("toggle"));
  });
  for (let attempt = 0; attempt < 20 && !writes.length; attempt++) {
    await act(async () => new Promise(resolve => setTimeout(resolve, 10)));
  }
  assert.equal(options.disableStdin, true);
  assert.equal(container.querySelector("[data-terminal=open]").getAttribute("aria-label"), "Frontend logs");
  assert.deepEqual(writes, [original]);
  await act(async () => render(original + "Updated\n"));
  assert.deepEqual(writes, [original, "Updated\n"]);
  await act(async () => render("New log window\n"));
  assert.equal(writes.at(-1), "\x1bcNew log window\n");
  await act(async () => {
    details.open = false;
    details.dispatchEvent(new window.Event("toggle"));
  });
  assert.equal(disposals, 1);
  assert.equal(disconnects, 1);
});
