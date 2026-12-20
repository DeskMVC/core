import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { act, createElement as h } from "react";
import ts from "typescript";
import { createState } from "../packages/state/src/index.ts";

const requireUI = createRequire(new URL("../packages/ui/package.json", import.meta.url));
const { JSDOM } = requireUI("jsdom");
const app = new URL("../examples/codex-kanban/app/", import.meta.url).href;
registerHooks({
  load(url, context, next) {
    if (!url.startsWith(app) || !url.endsWith(".tsx")) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

test("Kanban shows live server status and returns from Servers and Settings to the previous board page", async t => {
  const { window } = new JSDOM("<!doctype html><div id='root'></div>");
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { mountApp } = await import("../packages/mvc/src/index.ts");
  const { default: AppLayout } = await import("../examples/codex-kanban/app/Layout.tsx");
  const { default: ScreenLayout, useScreenLayout } = await import("../examples/codex-kanban/app/controllers/screens/Layout.tsx");
  const { usePageLayout } = await import("../examples/codex-kanban/app/views/page-layout.tsx");
  const project = { id: "astro-blog", name: "Astro Blog", sourceDirectory: "app" };
  const selection = { selectedId: project.id, projects: [project] };
  const routes = [];
  window.deskMVC = {
    async dispatch(path, _body, onData) {
      const url = new URL(path, "http://localhost");
      if (url.pathname === "/api/projects/state") return { kind: "json", data: selection };
      if (url.pathname === "/screens/servers/state") {
        assert.equal(url.searchParams.get("project"), project.id);
        return { kind: "json", data: [{ status: "Running" }, { status: "Stopped" }] };
      }
      assert.ok(onData, `Unexpected JSON route ${path}`);
      routes.push(path);
      const props = { page: url.pathname === "/" ? "workflow" : url.pathname.split("/").at(-1), returnPage: url.searchParams.get("from") };
      onData(props);
      return { kind: "view", props };
    },
  };

  function Page({ page }) {
    usePageLayout(page, project);
    return h("main", null, page);
  }

  function Screen({ page, returnPage }) {
    useScreenLayout(page === "settings" ? "Settings" : "Servers", project.id, returnPage);
    return h("main", null, page);
  }

  const container = window.document.getElementById("root");
  let dispose;
  await act(async () => {
    dispose = mountApp(container, {
      state: createState(), initialPlatform: {}, resolveView: path => path.startsWith("/screens/") ? Screen : Page,
      render: ({ path, view }) => h(path.startsWith("/screens/") ? ScreenLayout : AppLayout, null, view),
    });
  });
  t.after(() => { act(() => dispose()); window.close(); });

  const click = async selector => act(async () => container.querySelector(selector).click());
  const assertBack = title => {
    assert.equal(container.querySelectorAll(".back-button").length, 1);
    const header = container.querySelector(".screen-toolbar");
    assert.equal(header.firstElementChild.className, "back-button");
    assert.equal(header.children.length, 2);
    assert.equal(header.querySelector("h1").textContent, title);
    assert.equal(container.querySelector(".app-toolbar"), null);
    assert.equal(container.querySelector(".status-bar"), null);
  };
  assert.match(container.querySelector(".server-control").textContent, /1\/2 running · 1 stopped/);
  await click('.board-views button:first-child');
  await click(".server-control");
  assert.equal(routes.at(-1), "/screens/servers?from=planner&project=astro-blog");
  assertBack("Servers");
  await click(".back-button");
  assert.equal(routes.at(-1), "/planner?project=astro-blog");
  await click(".settings-button");
  assert.equal(routes.at(-1), "/screens/settings?from=planner&project=astro-blog");
  assertBack("Settings");
  await click(".back-button");
  assert.equal(routes.at(-1), "/planner?project=astro-blog");
  assert.equal(container.querySelector(".back-button"), null);
});
