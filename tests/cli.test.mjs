import assert from "node:assert/strict";
import * as childProcess from "node:child_process";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import {
  copyExample, copyPluginIndex, listExamples, projectExamples, readManifest, starter, workspaceExamples, workspacePluginIndex, writeManifest,
} from "../packages/cli/src/templates.js";
import { temporaryDirectory } from "./fixtures.mjs";

test("template discovery lists runnable apps in name order", async (t) => {
  const directory = await temporaryDirectory(t);
  for (const [name, scripts] of [["z-last", { dev: "run" }], ["lib", { build: "build" }], ["a-first", { dev: "run" }]]) {
    const path = join(directory, name);
    await mkdir(path);
    await writeManifest(path, { name, scripts });
    assert.deepEqual(await readManifest(path), { name, scripts });
  }
  assert.deepEqual(await listExamples(directory), ["a-first", "z-last"]);
  assert.equal(await projectExamples(), workspaceExamples);
});

test("workspace templates become standalone projects with published dependencies", async (t) => {
  const destination = await temporaryDirectory(t);
  const template = "todo-db-sqlite";
  const source = join(workspaceExamples, template);
  const original = await readManifest(source);
  const release = await readManifest(starter);
  const { manifest } = await copyExample(workspaceExamples, template, destination);
  assert.equal(manifest.main, "desktop.mjs");
  assert.equal(manifest.scripts.dev, "npm run build && electron .");
  assert.deepEqual(manifest.engines, release.engines);
  assert.equal(manifest.dependencies["@deskmvc/db-sqlite"], release.dependencies["@deskmvc/mvc"]);
  assert.ok(Object.values(manifest.dependencies).every(range => range !== "workspace:*"));
  assert.deepEqual(await readManifest(source), original);
  assert.equal(await readFile(join(destination, "app.ts"), "utf8"),
    await readFile(join(source, "app.ts"), "utf8"));
  assert.ok((await stat(join(destination, "app", "models", "todos.ts"))).isFile());
});

test("bundled templates preserve their manifest and optional ignore rules", async (t) => {
  const directory = await temporaryDirectory(t);
  const template = join(directory, "sample");
  const destination = join(directory, "destination");
  const manifest = { name: "sample", scripts: { dev: "electron ." } };
  await mkdir(join(template, "app"), { recursive: true });
  await writeManifest(template, manifest);
  await writeFile(join(template, "app.ts"), "export default {};");
  await writeFile(join(template, "template.gitignore"), "workspace/\n");
  assert.deepEqual(await copyExample(directory, "sample", destination), { manifest, ignore: "workspace/\n" });
  const index = JSON.stringify([{ slug: "workspace", status: "public" }]);
  await writeFile(join(directory, "plugins.json"), index);
  const skill = join(destination, ".agents", "skills", "deskmvc-mvc");
  await mkdir(skill, { recursive: true });
  await copyPluginIndex(directory, destination);
  assert.equal(await readFile(join(skill, "plugins.json"), "utf8"), index);
});

test("newProject scaffolds a project and checks inputs before running npm", async (t) => {
  const directory = await temporaryDirectory(t);
  const original = process.cwd();
  process.chdir(directory);
  let outcome = { status: 0 };
  const spawnSync = t.mock.fn(() => outcome);
  const prompt = t.mock.fn(async ([field]) => ({
    [field.name]: field.name === "template" ? "greeting" : "prompted-project",
  }));
  const action = new URL("../packages/cli/src/actions/new.js", import.meta.url);
  t.mock.module(import.meta.resolve("inquirer", action.href), { exports: { default: { prompt } } });
  t.mock.module("node:child_process", { exports: { ...childProcess, spawnSync } });
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  const originalExitCode = process.exitCode;
  const originalTTY = [process.stdin.isTTY, process.stdout.isTTY];
  try {
    const { newProject } = await import(action.href);
    process.stdin.isTTY = false;
    process.stdout.isTTY = false;
    await assert.rejects(newProject(undefined, { template: "blank" }), /Supply a project name/);
    await assert.rejects(newProject("valid-name", { template: "unknown" }), /Unknown template/);
    await assert.rejects(newProject("../outside", { template: "blank" }), /Use a project name/);
    await newProject("valid-name", { template: "blank" });
    const project = join(process.cwd(), "valid-name");
    assert.equal((await readManifest(project)).name, "valid-name");
    assert.ok((await stat(join(project, "desktop.mjs"))).isFile());
    const skills = join(".agents", "skills");
    const pluginIndex = join(skills, "deskmvc-mvc", "plugins.json");
    const catalog = await readFile(workspacePluginIndex, "utf8");
    assert.equal(await readFile(join(project, pluginIndex), "utf8"), catalog);
    assert.match(await readFile(join(project, ".gitignore"), "utf8"), /node_modules\/\ndist\//);
    await assert.rejects(newProject("valid-name", { template: "blank" }), /Destination already exists/);
    assert.deepEqual(spawnSync.mock.calls.map(call => call.arguments.slice(0, 2)), [
      ["npm", ["install", "--foreground-scripts"]],
      ["npm", ["run", "dev"]],
    ]);
    assert.equal(spawnSync.mock.calls[0].arguments[2].cwd, project);

    spawnSync.mock.resetCalls();
    await newProject("desktop", { template: "blank", out: "nested/packages" });
    const output = join(process.cwd(), "nested", "packages");
    const desktop = join(output, "desktop");
    assert.equal((await readManifest(desktop)).name, "desktop");
    assert.ok(spawnSync.mock.calls.every(call => call.arguments[2].cwd === desktop));
    await assert.rejects(newProject("desktop", { template: "blank", out: output }), /Destination already exists/);
    await newProject("another", { template: "greeting", out: output });
    assert.equal((await readManifest(join(output, "another"))).name, "another");

    spawnSync.mock.resetCalls();
    outcome = { status: 2 };
    await newProject("failed-install", { template: "greeting" });
    assert.equal(process.exitCode, 2);
    assert.deepEqual(spawnSync.mock.calls.map(call => call.arguments.slice(0, 2)), [["npm", ["install", "--foreground-scripts"]]]);
    assert.equal((await readManifest(join(directory, "failed-install"))).name, "failed-install");
    assert.equal(await readFile(join(directory, "failed-install", pluginIndex), "utf8"), catalog);
    assert.ok((await stat(join(directory, "failed-install", skills, "deskmvc-ui", "SKILL.md"))).isFile());
    outcome = { signal: "SIGINT" };
    await newProject("interrupted", { template: "blank" });
    assert.equal(process.exitCode, 130);
    outcome = { error: new Error("npm unavailable") };
    await assert.rejects(newProject("unavailable", { template: "blank" }), outcome.error);

    process.stdin.isTTY = true;
    process.stdout.isTTY = true;
    outcome = { status: 0 };
    await newProject(undefined, {});
    assert.equal((await readManifest(join(directory, "prompted-project"))).name, "prompted-project");
    const [picker, input] = prompt.mock.calls.map(call => call.arguments[0][0]);
    assert.equal(picker.choices.find(choice => choice.value === "todo-db-sqlite").name, "Todo DB SQLite");
    assert.equal(input.validate("working-name"), true);
    assert.match(input.validate("node_modules"), /Use a project name/);
  } finally {
    for (const [stream, value] of [[process.stdin, originalTTY[0]], [process.stdout, originalTTY[1]]]) {
      if (value === undefined) delete stream.isTTY;
      else stream.isTTY = value;
    }
    process.exitCode = originalExitCode;
    process.chdir(original);
  }
});
