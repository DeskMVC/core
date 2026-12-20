import assert from "node:assert/strict";
import * as childProcess from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import { syncBuiltinESMExports } from "node:module";
import { join } from "node:path";
import test from "node:test";
import { temporaryDirectory } from "./fixtures.mjs";

const cli = new URL("../packages/cli/src/index.js", import.meta.url);

test("example picker stops its spinner and forwards runner outcomes", async (t) => {
  const runExample = new URL("./actions/example.js", cli);
  const home = await temporaryDirectory(t);
  const preference = join(home, ".deskmvc", "last-example");
  let selected = "greeting";
  const inquirer = { prompt: t.mock.fn(async () => ({ selected })) };
  const stop = t.mock.fn();
  const start = t.mock.fn(() => ({ stop }));
  let available = true;
  let result = { status: 0 };
  const spawnSync = t.mock.fn(() => result);
  const workspaceExamples = join(process.cwd(), "examples");
  t.mock.module("node:fs/promises", { exports: {
    ...fs,
    async *glob(...args) {
      if (available instanceof Error) throw available;
      if (available) yield* fs.glob(...args);
    },
  } });
  const homedir = t.mock.method(os.default, "homedir", () => home);
  syncBuiltinESMExports();
  t.mock.module(import.meta.resolve("inquirer", runExample.href), { exports: { default: inquirer } });
  t.mock.module(import.meta.resolve("ora", runExample.href), { exports: { default: () => ({ start }) } });
  t.mock.module("node:child_process", { exports: { ...childProcess, spawnSync } });
  t.mock.method(console, "log", () => {});
  const originalExitCode = process.exitCode;
  const originalRunner = process.env.npm_execpath;
  try {
    const { example } = await import(runExample.href);
    delete process.env.npm_execpath;
    await example();
    const [binary, args, options] = spawnSync.mock.calls[0].arguments;
    assert.deepEqual([binary, args], ["pnpm", ["run", "dev"]]);
    assert.equal(options.cwd, join(workspaceExamples, "greeting"));
    assert.equal(options.shell, process.platform === "win32");
    assert.ok(inquirer.prompt.mock.calls[0].arguments[0][0].choices.includes("greeting"));
    assert.equal(inquirer.prompt.mock.calls[0].arguments[0][0].default, undefined);
    assert.equal(await fs.readFile(preference, "utf8"), "greeting\n");

    process.env.npm_execpath = "pnpm.cjs";
    result = { status: null };
    selected = "todo-db-sqlite";
    await example();
    assert.equal(inquirer.prompt.mock.calls[1].arguments[0][0].default, "greeting");
    assert.equal(await fs.readFile(preference, "utf8"), "todo-db-sqlite\n");
    assert.deepEqual(spawnSync.mock.calls[1].arguments.slice(0, 2),
      [process.execPath, ["pnpm.cjs", "run", "dev"]]);
    assert.equal(process.exitCode, 1);
    result = { error: new Error("Unable to spawn") };
    await fs.writeFile(preference, "removed-example\n");
    await assert.rejects(example(), result.error);
    assert.equal(inquirer.prompt.mock.calls[2].arguments[0][0].default, undefined);

    available = false;
    await assert.rejects(example(), /No runnable examples/);
    available = new Error("Unable to read examples");
    await assert.rejects(example(), available);
    assert.equal(stop.mock.callCount(), 5);
    assert.equal(spawnSync.mock.callCount(), 3);
  } finally {
    homedir.mock.restore();
    syncBuiltinESMExports();
    process.exitCode = originalExitCode;
    if (originalRunner === undefined) delete process.env.npm_execpath;
    else process.env.npm_execpath = originalRunner;
  }
});
