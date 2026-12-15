import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import { basename, join } from "node:path";
import test from "node:test";
import { temporaryDirectory } from "./fixtures.mjs";

test("scaffolding rolls back partial copies and template discovery reports filesystem errors", async (t) => {
  const directory = await temporaryDirectory(t);
  const original = process.cwd();
  const denied = Object.assign(new Error("Permission denied"), { code: "EACCES" });
  const interrupted = new Error("Copy interrupted");
  let markerError;
  t.mock.module("node:fs/promises", { exports: {
    ...fs,
    access(path, ...args) {
      if (markerError && basename(path) === "pnpm-workspace.yaml") throw markerError;
      return fs.access(path, ...args);
    },
    mkdir(path, ...args) {
      if (basename(path) === "denied") throw denied;
      return fs.mkdir(path, ...args);
    },
    async cp(_source, destination) {
      await fs.writeFile(join(destination, "partial.txt"), "incomplete");
      throw interrupted;
    },
  } });
  t.mock.method(console, "log", () => {});
  const { bundledExamples, projectExamples } = await import("../packages/cli/src/templates.js");
  const { newProject } = await import("../packages/cli/src/actions/new.js");
  process.chdir(directory);
  try {
    await assert.rejects(newProject("denied", { template: "blank" }), error => error === denied);
    await assert.rejects(newProject("partial", { template: "blank" }), error => error === interrupted);
    await assert.rejects(fs.stat(join(directory, "partial")), { code: "ENOENT" });

    markerError = Object.assign(new Error("Marker absent"), { code: "ENOENT" });
    assert.equal(await projectExamples(), bundledExamples);
    markerError = denied;
    await assert.rejects(projectExamples(), error => error === denied);
  } finally {
    process.chdir(original);
  }
});
