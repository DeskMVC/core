import { chromium, errors } from "playwright";

export type ScreenCaptureOptions = {
  viewport?: { width: number; height: number };
  fullPage?: boolean;
  sameOrigin?: boolean;
  timeoutMs?: number;
  readySelector?: string;
  signal?: AbortSignal;
};

async function launchBrowser(timeout: number) {
  try {
    return await chromium.launch({ headless: true, timeout });
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("Executable doesn't exist")) throw error;
    try {
      return await chromium.launch({ channel: "chrome", headless: true, timeout });
    } catch {
      throw new Error("Install Playwright Chromium or Google Chrome to capture screenshots.");
    }
  }
}

/** Capture the rendered HTML, visible text and PNG of a page in one browser visit. */
export async function capturePage(url: string | URL, {
  viewport = { width: 1280, height: 800 }, fullPage = false, sameOrigin = false,
  timeoutMs = 15_000, readySelector, signal,
}: ScreenCaptureOptions = {}) {
  const target = new URL(url);
  if (!["http:", "https:"].includes(target.protocol) || target.username || target.password) {
    throw new Error("Expected an HTTP or HTTPS URL without embedded credentials.");
  }
  signal?.throwIfAborted();
  const browser = await launchBrowser(timeoutMs);
  const abort = () => { void browser.close().catch(() => {}); };
  signal?.addEventListener("abort", abort, { once: true });
  try {
    signal?.throwIfAborted();
    const page = await browser.newPage({ viewport, deviceScaleFactor: 1 });
    if (sameOrigin) await page.route("**/*", route => {
      const request = route.request();
      return request.isNavigationRequest() && new URL(request.url()).origin !== target.origin
        ? route.abort() : route.continue();
    });
    const response = await page.goto(target.href, { waitUntil: "load", timeout: timeoutMs });
    if (!response?.ok()) throw new Error(`The page returned HTTP ${response?.status() ?? "no response"}.`);
    if (readySelector) await page.locator(readySelector).first().waitFor({ state: "visible", timeout: timeoutMs });
    else {
      // Long-running requests should not prevent capturing an otherwise rendered page.
      await page.waitForLoadState("networkidle", { timeout: Math.min(timeoutMs, 3000) }).catch(error => {
        if (!(error instanceof errors.TimeoutError)) throw error;
      });
    }
    if (sameOrigin && new URL(page.url()).origin !== target.origin) throw new Error("The page left the requested origin.");
    signal?.throwIfAborted();
    const text = await page.locator("body").innerText({ timeout: timeoutMs });
    const html = await page.content();
    const screenshot = await page.screenshot({ type: "png", fullPage, animations: "disabled", timeout: timeoutMs });
    signal?.throwIfAborted();
    const renderedUrl = page.url();
    if (sameOrigin && new URL(renderedUrl).origin !== target.origin) throw new Error("The page left the requested origin.");
    return { screenshot, text, html, url: renderedUrl };
  } finally {
    signal?.removeEventListener("abort", abort);
    await browser.close().catch(() => {});
  }
}

/** Capture just the PNG bytes of a rendered page. */
export async function captureScreenshot(url: string | URL, options?: ScreenCaptureOptions): Promise<Buffer> {
  return (await capturePage(url, options)).screenshot;
}
