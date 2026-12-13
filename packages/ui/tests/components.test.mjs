import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const src = new URL("../src/", import.meta.url).href;
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.startsWith(src) && /^\.\/?[^.]+$/.test(specifier)) {
      const file = new URL(`${specifier}.tsx`, context.parentURL);
      return { url: file.href, shortCircuit: true };
    }
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.startsWith(src) || !url.endsWith(".tsx")) return next(url, context);
    const source = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    return { format: "module", source, shortCircuit: true };
  },
});

const UI = await import("../src/index.ts");
const registry = JSON.parse(readFileSync(new URL("../registry.json", import.meta.url), "utf8"));

function render(Component, props, children) {
  return renderToStaticMarkup(createElement(UI.Theme, null, createElement(Component, props, children)));
}

test("the registry describes every component and includes examples and prop definitions", () => {
  assert.deepEqual(registry.components.map(item => item.name).sort(), Object.keys(UI).sort());
  for (const item of registry.components) {
    assert.ok(item.example && item.description && item.composition);
    assert.equal(new Set(item.properties.map(prop => prop.name)).size, item.properties.length);
  }
  const button = registry.components.find(item => item.name === "Button");
  const size = button.properties.find(prop => prop.name === "size");
  assert.deepEqual(new Set(size.allowedValues), new Set(["sm", "md", "lg"]));
  assert.equal(size.default, '"md"');
});

test("loading actions are disabled and expose their status", () => {
  assert.match(render(UI.Button, { loading: true }, "Save"), /disabled="" aria-busy="true"/);
  assert.match(render(UI.IconButton, { icon: "add", label: "New" }), /aria-label="New"/);
});

test("field labels and descriptions point to the control and its error", () => {
  const html = render(UI.FormField, { label: "Name", description: "Enter a name", error: "Required", id: "name" },
    createElement(UI.Input));
  assert.match(html, /for="name"/);
  assert.match(html, /id="name" aria-describedby="name-help name-error" aria-invalid="true"/);
  assert.match(html, /id="name-error" role="alert"/);
});

test("Markdown renders markup while raw HTML and unsafe links stay inert", () => {
  const html = render(UI.Markdown, { source: "# Title\n\n**Bold**\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert(1))" });
  assert.match(html, /<h1[^>]*>Title/);
  assert.match(html, /<strong>Bold<\/strong>/);
  assert.doesNotMatch(html, /<script|href="javascript:/);
});

test("empty data and missing optional shell regions render safely", () => {
  assert.match(render(UI.Table, { columns: [], rows: [], rowKey: () => "" }), /No rows/);
  assert.doesNotMatch(render(UI.ApplicationShell, {}, "Workspace"), /data-region=/);
  assert.match(render(UI.SplitPane, { first: "A", second: "B", value: 120 }), /aria-valuenow="90"/);
});
