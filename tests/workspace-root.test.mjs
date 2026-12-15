import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { temporaryDirectory } from "./fixtures.mjs";

test("workspace refuses a root replaced with a file during initialization", async (t) => {
  const project = await temporaryDirectory(t);
  const root = join(project, "workspace");
  t.mock.module("node:fs/promises", { exports: {
    ...fs,
    async mkdir(path, options) {
      const result = await fs.mkdir(path, options);
      if (path === root) {
        await fs.rename(root, join(project, "original"));
        await fs.writeFile(root, "replacement");
      }
      return result;
    },
  } });
  const { createWorkspace } = await import("../packages/plugins/workspace/src/index.ts");
  await assert.rejects(createWorkspace(root), /Workspace root must be a directory/);
});
