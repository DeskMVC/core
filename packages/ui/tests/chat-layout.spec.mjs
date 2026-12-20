import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { UI } from "./load-ui.mjs";

const uiStyles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
const chatStyles = readFileSync(new URL("../../plugins/chat/src/styles.css", import.meta.url), "utf8")
  .replace(/^@import[^;]+;/, "");

test("long custom-rendered messages retain their height in a scrolling chat panel", async ({ page }) => {
  const messages = Array.from({ length: 12 }, (_, index) => ({
    id: String(index),
    role: index % 2 ? "assistant" : "user",
    content: index % 2
      ? "**Details**\n\n- First detail\n- Second detail\n\n" + "Further explanation of the results. ".repeat(7)
      : "This is a long question about the report and the underlying data. ".repeat(8),
  }));
  const latest = [
    { id: "latest-user", role: "user", content: "What about the last week?" },
    { id: "latest-reply", role: "assistant", content: "Here are the results for the last week." },
  ];
  const renderMessage = message => h(UI.Stack, { gap: "xs" }, h(UI.ChatMessage, message));
  const markup = renderToStaticMarkup(h(UI.Theme, null,
    h("div", { style: { height: 480, display: "grid" } },
      h("aside", { className: "deskmvc-chat-panel" },
        h(UI.Chat, { messages, renderMessage }),
        h("div", { className: "deskmvc-chat-composer" },
          h(UI.PromptInput, { value: "", onChange() {}, onSubmit() {} }))))));

  for (const width of [320, 520]) {
    await page.setViewportSize({ width, height: 480 });
    await page.setContent(`<style>${uiStyles}\n${chatStyles}\nbody { margin: 0; }</style>${markup}`);
    const log = page.getByRole("log");
    await log.evaluate(element => { element.scrollTop = element.scrollHeight; });
    for (const message of latest) {
      await log.evaluate((element, html) => {
        element.insertAdjacentHTML("beforeend", html);
        element.scrollTop = element.scrollHeight;
      }, renderToStaticMarkup(renderMessage(message)));
      await expect(log.locator(".ui-message").last()).toHaveText(message.content);
      await expect(log.getByText(message.content, { exact: true })).toBeInViewport();
    }
    const geometry = await log.evaluate(element => {
      const rows = [...element.children].map(row => ({
        wrapper: row.getBoundingClientRect().toJSON(),
        message: row.querySelector(".ui-message").getBoundingClientRect().toJSON(),
      }));
      element.scrollTop = element.scrollHeight;
      return {
        scrollTop: element.scrollTop,
        scrollHeight: element.scrollHeight,
        clientHeight: element.clientHeight,
        rows,
      };
    });
    expect(geometry.scrollTop).toBeGreaterThan(0);
    expect(geometry.rows).toHaveLength(messages.length + latest.length);
    expect(geometry.scrollHeight - geometry.clientHeight - geometry.scrollTop).toBeLessThanOrEqual(1);
    for (const [index, row] of geometry.rows.entries()) {
      expect(row.wrapper.height).toBeGreaterThanOrEqual(row.message.height);
      if (index > 0) expect(row.message.top).toBeGreaterThan(geometry.rows[index - 1].message.bottom);
    }
    await expect(page.getByRole("textbox", { name: "Prompt" })).toBeInViewport();
  }
});
