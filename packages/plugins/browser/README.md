# Browser Automation

Playwright controls Chromium, Firefox, or WebKit and can inspect or interact with web pages. The DeskMVC package exposes those browsers and a reusable page capture API that returns a PNG screenshot, rendered text, and rendered DOM HTML. These tools run in a main-process model. Browser binaries are separate from the JavaScript package.

## Why use it

A desktop publishing workflow can open a generated report and verify that expected content is present. The same API can capture a screenshot or exercise a browser flow under test.

## Install

```sh
npm install @deskmvc/browser
```

## Usage

Install the browser required by your app and ensure Playwright can find it. The example loads a small local HTML string into Chromium.

```ts
import { chromium } from "@deskmvc/browser";

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.setContent("<h1>Inventory</h1>");
  console.log(await page.locator("h1").textContent());
} finally {
  await browser.close();
}
```

Install the matching Playwright browser binaries first. The example reads a heading from a local test page.

## Capture a rendered page

Use `capturePage(url)` to capture a page after its JavaScript has loaded. Pass the URL of a running application. You can optionally wait for a specific visible selector, choose the viewport, capture the full scrollable page, restrict navigation to the original origin, or cancel with an `AbortSignal`.

```ts
import { capturePage, captureScreenshot } from "@deskmvc/browser";

const url = "http://127.0.0.1:5173/";
const { screenshot, text, html, url: renderedUrl } = await capturePage(url, {
  viewport: { width: 1280, height: 800 },
  sameOrigin: true,
});
console.log(renderedUrl, text);

// Use the PNG Buffer directly when only the image is needed.
const png = await captureScreenshot(url);
```

The capture uses a fresh headless browser and closes it automatically. It waits for page load and briefly for network idle by default. Set `readySelector` when a JavaScript application exposes a particular ready element. `text` contains rendered body text, `html` contains the serialized DOM after rendering, and `screenshot` is a PNG Buffer. Install matching Playwright Chromium with `npx playwright install chromium`; capture can also use installed Google Chrome if the bundled Chromium executable is missing. The Codex Kanban example uses page captures as issue evidence.
