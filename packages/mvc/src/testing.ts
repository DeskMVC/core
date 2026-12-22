import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dispatch, type ActionResult, type Controller } from "./dispatch.ts";

export async function dispatchController(controllers: Record<string, Controller>, route: string, body?: unknown) {
  const responses: ActionResult[] = [];
  const found = await dispatch(controllers, route, body, result => responses.push(result));
  if (found && !responses.length) throw new Error("Controller action did not send a response.");
  return { found, responses, result: responses.at(-1) };
}

export function createTestBridge(controllers: Record<string, Controller>) {
  return {
    async dispatch(route: string, body?: unknown, onData?: (props: object) => void) {
      let latest: ActionResult | undefined;
      const found = await dispatch(controllers, route, body, result => {
        latest = result;
        if (result.kind === "view") onData?.(result.props);
      });
      if (found && !latest) throw new Error("Controller action did not send a response.");
      return latest;
    },
  };
}

export async function createTestWorkspace() {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-test-"));
  return { root, dispose: () => rm(root, { recursive: true, force: true }) };
}

import { applicationReactAliases } from "./react-aliases.ts";
export { applicationReactAliases };

/** Recommended configuration for Vitest renderer tests. */
export function viewTestConfig(root = process.cwd()) {
  return {
    resolve: { alias: applicationReactAliases(root), dedupe: ["react", "react-dom"], conditions: ["browser"] },
    test: { environment: "jsdom" as const },
  };
}

/** Stable defaults for optional Playwright screenshot comparisons. */
export function visualTestConfig() {
  return {
    testDir: "./tests/visual",
    outputDir: "./test-results/visual",
    snapshotPathTemplate: "./tests/visual/snapshots/{testFileName}/{arg}{-platform}{ext}",
    use: { browserName: "chromium" as const, headless: true, locale: "en-US", reducedMotion: "reduce" as const,
      viewport: { width: 1280, height: 800 } },
  };
}
