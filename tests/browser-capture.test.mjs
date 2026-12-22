import assert from "node:assert/strict";
import test from "node:test";

test("Browser capture returns rendered text and PNG, supports screenshot-only calls, and closes the browser", async t => {
  const plugin = new URL("../packages/plugins/browser/src/index.ts", import.meta.url);
  const calls = [];
  const png = Buffer.from("renderedPNG");
  let failNavigation = false;
  let timeoutNetworkIdle = false;
  let unavailableChromium = true;
  class TimeoutError extends Error {}
  const page = {
    async route(pattern, handler) { calls.push(["route", pattern, handler]); },
    async goto(url, options) { calls.push(["goto", url, options]); return { ok: () => !failNavigation, status: () => 404 }; },
    url() { return "http://localhost:4567/page"; },
    locator(selector) {
      return {
        first() { return this; },
        async waitFor(options) { calls.push(["ready", selector, options]); },
        async innerText() { calls.push(["text", selector]); return "Rendered by JavaScript"; },
      };
    },
    async waitForLoadState(state, options) {
      calls.push(["wait", state, options]);
      if (timeoutNetworkIdle) throw new TimeoutError("Long-running connection");
    },
    async content() { return "<html><body>Rendered by JavaScript</body></html>"; },
    async screenshot(options) { calls.push(["screenshot", options]); return png; },
  };
  const browser = {
    async newPage(options) { calls.push(["page", options]); return page; },
    async close() { calls.push(["close"]); },
  };
  const chromium = {
    async launch(options) {
      calls.push(["launch", options]);
      if (unavailableChromium && !options.channel) throw new Error("Executable doesn't exist at browser path");
      return browser;
    },
  };
  t.mock.module(import.meta.resolve("playwright", plugin.href), {
    exports: { chromium, firefox: {}, webkit: {}, errors: { TimeoutError } },
  });
  const { capturePage, captureScreenshot } = await import(plugin.href);
  const url = "http://localhost:4567/page";
  assert.deepEqual(await capturePage(url, { sameOrigin: true, readySelector: "#ready", fullPage: true }), {
    screenshot: png, text: "Rendered by JavaScript", html: "<html><body>Rendered by JavaScript</body></html>", url,
  });
  assert.equal(calls[1][1].channel, "chrome");
  assert.deepEqual(calls.find(call => call[0] === "page")[1], { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  assert.equal(calls.find(call => call[0] === "ready")[1], "#ready");
  const routeHandler = calls.find(call => call[0] === "route")[2];
  let blocked = false;
  await routeHandler({ request: () => ({ isNavigationRequest: () => true, url: () => "https://example.com/" }), abort: () => { blocked = true; } });
  assert.equal(blocked, true);
  assert.equal(calls.find(call => call[0] === "screenshot")[1].fullPage, true);
  assert.equal(calls.at(-1)[0], "close");

  unavailableChromium = false;
  timeoutNetworkIdle = true;
  assert.deepEqual(await captureScreenshot(url), png);
  assert.ok(calls.some(call => call[0] === "wait" && call[1] === "networkidle"));
  failNavigation = true;
  await assert.rejects(capturePage(url), /HTTP 404/);
  assert.equal(calls.at(-1)[0], "close");
  await assert.rejects(capturePage("file:///private/file"), /HTTP or HTTPS/);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(capturePage(url, { signal: controller.signal }), { name: "AbortError" });
});
