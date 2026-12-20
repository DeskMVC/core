import type { Workspace } from "./project-workspace.ts";
import { randomUUID } from "node:crypto";
import type { TestLink } from "./server-info.ts";
import { ServerTesting } from "./server-testing.ts";
import type { Servers } from "./servers.ts";

/** A request for rendered page evidence at a configured server route. */
export type ScreenshotRequest = TestLink & { caption: string };
/** The persisted identity, caption, URL, and capture time of issue evidence. */
export type IssueScreenshot = ScreenshotRequest & { id: string; url: string; capturedAt: string };
/** A complete page capture including image, rendered text, and HTML. */
export type IssuePageCapture = { screenshot: IssueScreenshot; png: Buffer; text: string; html: string };

/**
 * The project's captured page evidence.
 *
 * Responsible for browser capture, evidence storage, retrieval, and removal.
 */
export class Screenshots {
  /** The workspace containing saved page evidence. */
  private readonly workspace: Workspace;

  /** Creates the screenshot store for the supplied project workspace. */
  constructor(workspace: Workspace) {
    this.workspace = workspace;
  }

  /** Returns the workspace-relative directory for a valid screenshot ID. */
  private screenshotDirectory(id: string) {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id)) throw new Error("Invalid screenshot ID.");
    return `screenshots/${id}`;
  }

  /**
   * Persists a complete page capture.
   *
   * @param id - The capture ID.
   * @param png - The captured PNG image.
   * @param text - The rendered page text.
   * @param html - The rendered page HTML.
   */
  async saveScreenshot(id: string, png: Uint8Array, text: string, html: string) {
    const directory = this.screenshotDirectory(id);
    const temporary = `${directory}.${randomUUID()}.tmp`;
    await this.workspace.mkdir("screenshots", { recursive: true });
    try {
      await this.workspace.mkdir(temporary);
      await this.workspace.writeFile(`${temporary}/page.png`, png);
      await this.workspace.writeFile(`${temporary}/page.txt`, text);
      await this.workspace.writeFile(`${temporary}/page.html`, html);
      await this.workspace.rename(temporary, directory);
    } finally {
      await this.workspace.rm(temporary, { recursive: true, force: true });
    }
  }

  /** Returns the saved image data URL, rendered text, and HTML for a capture. */
  async readScreenshot(id: string) {
    const directory = this.screenshotDirectory(id);
    const [png, text, html] = await Promise.all([
      this.workspace.readFile(`${directory}/page.png`),
      this.workspace.readText(`${directory}/page.txt`),
      this.workspace.readText(`${directory}/page.html`),
    ]);
    return { image: `data:image/png;base64,${png.toString("base64")}`, text, html };
  }

  /** Removes the saved evidence for a capture ID. */
  async removeScreenshot(id: string) {
    await this.workspace.rm(this.screenshotDirectory(id), { recursive: true, force: true });
  }


  /**
   * Captures rendered evidence from a project server.
   *
   * @param servers - The project's server manager.
   * @param request - The requested server route and caption.
   * @param signal - The cancellation signal.
   * @returns The captured screenshot, rendered text, and HTML.
   */
  static async captureIssueScreenshot(
    servers: Awaited<ReturnType<typeof Servers.open>>, request: ScreenshotRequest, signal: AbortSignal,
  ): Promise<IssuePageCapture> {
    const observation = await ServerTesting.checkServer(servers, request, signal);
    if (observation.error || !observation.url) throw new Error(observation.error ?? "The server did not return a page.");
    if (observation.status === undefined || observation.status < 200 || observation.status >= 400) {
      throw new Error(`The page returned HTTP ${observation.status ?? "no response"}.`);
    }
    const { capturePage } = await import("@deskmvc/browser");
    const page = await capturePage(observation.url, { sameOrigin: true, signal });
    signal.throwIfAborted();
    if (page.screenshot.length > 8 * 1024 * 1024) throw new Error("The screenshot is too large.");
    const screenshot: IssueScreenshot = {
      ...request, id: randomUUID(), url: page.url, capturedAt: new Date().toISOString(),
    };
    return { screenshot, png: page.screenshot, text: page.text, html: page.html };
  }
}
