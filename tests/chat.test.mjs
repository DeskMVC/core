import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire, registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { act, createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import "../packages/ui/tests/load-ui.mjs";

const requireUI = createRequire(new URL("../packages/ui/package.json", import.meta.url));
const { JSDOM } = requireUI("jsdom");
const panel = new URL("../packages/plugins/chat/src/panel.tsx", import.meta.url).href;

registerHooks({
  load(url, context, next) {
    if (url !== panel) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        inlineSourceMap: true,
        inlineSources: true,
      },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

const { ChatPanel, ChatPrompt, ChatThread } = await import("../packages/plugins/chat/src/index.ts");

const messages = [{ id: "one", role: "assistant", author: "Codex", content: "Ready to help." }];
const prompt = { value: "Show the board", onChange() {}, onSubmit() {} };

test("Chat exposes a standalone thread and prompt", () => {
  const thread = renderToStaticMarkup(h(ChatThread, { messages, label: "History" }));
  assert.match(thread, /role="log" aria-label="History"/);
  assert.match(thread, /Ready to help\./);
  const composer = renderToStaticMarkup(h(ChatPrompt, { ...prompt, label: "Message", disabled: true }));
  assert.match(composer, /aria-label="Message"/);
  assert.match(composer, /aria-label="Send"[^>]*disabled/);
});

test("ChatPanel combines a scrollable thread, custom activity, and a working composer", async t => {
  const { window } = new JSDOM("<!doctype html>");
  Object.assign(globalThis, { window, document: window.document, IS_REACT_ACT_ENVIRONMENT: true });
  const { createRoot } = await import("react-dom/client");
  const container = window.document.createElement("div");
  window.document.body.append(container);
  const root = createRoot(container);
  t.after(() => {
    act(() => root.unmount());
    window.close();
  });
  const sent = [];
  const props = {
    label: "Agent conversation",
    className: "sidebar-chat",
    thread: {
      messages,
      afterMessages: h("p", null, "Working…"),
      renderMessage: message => h("p", null, message.content),
    },
    prompt: { ...prompt, onSubmit: value => sent.push(value) },
    promptError: "Previous message could not be sent.",
  };
  act(() => root.render(h(ChatPanel, props)));
  assert.equal(container.querySelector("aside")?.getAttribute("aria-label"), props.label);
  assert.ok(container.querySelector("aside.sidebar-chat"));
  assert.match(container.querySelector('[role="log"]').textContent, /Ready to help\.Working…/);
  assert.equal(container.querySelector('[role="alert"]').textContent, props.promptError);
  act(() => container.querySelector('[aria-label="Send"]').click());
  assert.deepEqual(sent, ["Show the board"]);
  act(() => root.render(h(ChatPanel, { thread: { messages }, prompt: { ...props.prompt, loading: true } })));
  assert.equal(container.querySelector("aside").getAttribute("aria-label"), "Chat");
  assert.equal(container.querySelector('[role="alert"]'), null);
  assert.equal(container.querySelector('[aria-label="Send"]').disabled, true);
});
