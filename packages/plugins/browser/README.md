# Browser Automation

Playwright controls Chromium, Firefox, or WebKit and can inspect or interact with web pages. Browser binaries are separate from the JavaScript package. The DeskMVC package makes these tools available to a main-process model.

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
