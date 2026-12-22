import assert from "node:assert/strict";
import { mkdtemp, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { runCodex } from "../packages/plugins/codex/src/index.ts";

const schema = { type: "object" };

async function fixture(t, source) {
  const root = await mkdtemp(join(tmpdir(), "codex-test-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const executable = join(root, "codex");
  await writeFile(executable, `#!/usr/bin/env node\n${source}`, { mode: 0o700 });
  return executable;
}

test("Codex runs in an isolated directory and reads the final JSON", async t => {
  const executable = await fixture(t, `
    const { readFile } = await import("node:fs/promises");
    let prompt = "";
    for await (const chunk of process.stdin) prompt += chunk;
    const args = process.argv.slice(2);
    const schema = JSON.parse(await readFile(args[args.indexOf("--output-schema") + 1], "utf8"));
    console.log(JSON.stringify({ prompt, args, schema, directory: process.cwd() }));
  `);
  const result = await runCodex("Review this issue", { executable, schema });
  assert.equal(result.prompt, "Review this issue");
  assert.deepEqual(result.schema, schema);
  assert.deepEqual(result.args.slice(0, 7), [
    "--ask-for-approval", "never", "exec", "--sandbox", "read-only", "--ignore-user-config", "--ephemeral",
  ]);
  await assert.rejects(stat(result.directory), { code: "ENOENT" });
});

test("Codex reports a missing executable", async t => {
  const executable = await fixture(t, "");
  await rm(executable);
  await assert.rejects(runCodex("Review", { executable, schema }), /executable was not found/);
});

test("Codex reports a failed run", async t => {
  const executable = await fixture(t, "process.exit(1)");
  await assert.rejects(runCodex("Review", { executable, schema }), /run failed/);
});

test("Codex limits output size", async t => {
  const executable = await fixture(t, 'process.stdout.write("x".repeat(2 * 1024 * 1024))');
  await assert.rejects(runCodex("Review", { executable, schema }), /too much data/);
});

test("Codex rejects malformed output", async t => {
  const executable = await fixture(t, 'console.log("not JSON")');
  await assert.rejects(runCodex("Review", { executable, schema }), SyntaxError);
});

test("Codex stops on timeout", async t => {
  const executable = await fixture(t, "setInterval(() => {}, 1000)");
  await assert.rejects(runCodex("Review", { executable, schema, timeoutMs: 200 }), /timed out/);
});

test("Codex cancels an in-flight run", async t => {
  const executable = await fixture(t, "setInterval(() => {}, 1000)");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 100);
  try {
    await assert.rejects(runCodex("Review", { executable, schema, signal: controller.signal }), { name: "AbortError" });
  } finally {
    clearTimeout(timer);
  }
});

test("Codex honors a signal that has already aborted", async () => {
  await assert.rejects(runCodex("Review", { schema, signal: AbortSignal.abort() }), { name: "AbortError" });
});

test("Codex uses workspace-write only when given a workspace", async t => {
  const workspace = await mkdtemp(join(tmpdir(), "codex-project-"));
  t.after(() => rm(workspace, { recursive: true, force: true }));
  const executable = await fixture(t, `
    const { readFile, writeFile } = await import("node:fs/promises");
    const args = process.argv.slice(2);
    const schema = JSON.parse(await readFile(args[args.indexOf("--output-schema") + 1], "utf8"));
    await writeFile("updated.txt", "Updated in the workspace");
    console.log(JSON.stringify({
      mode: args[args.indexOf("--sandbox") + 1],
      schema,
      configs: args.flatMap((arg, index) => arg === "--config" ? [args[index + 1]] : []),
    }));
  `);
  assert.deepEqual(await runCodex("Update this project", { schema, executable, workspace }), {
    mode: "workspace-write",
    schema,
    configs: [],
  });
  const confined = await runCodex("Update this project", { schema, executable, workspace, confineWorkspace: true });
  assert.deepEqual(confined.configs, [
    "sandbox_workspace_write.exclude_tmpdir_env_var=true",
    "sandbox_workspace_write.exclude_slash_tmp=true",
  ]);
  assert.ok((await stat(join(workspace, "updated.txt"))).isFile());
});

test("Codex streams activity before returning the structured result", async t => {
  const executable = await fixture(t, `
    import { stat, writeFile } from "node:fs/promises";
    const args = process.argv.slice(2);
    if (!args.includes("--json")) process.exit(1);
    const marker = process.argv[1] + ".seen";
    process.stdout.write('{"type":"item.');
    process.stdout.write('started","item":{"id":"one"}}\\ninvalid line\\n{}\\n');
    for (let i = 0; i < 100; i++) {
      if (await stat(marker).catch(() => undefined)) break;
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    await stat(marker);
    console.log(JSON.stringify({ type: "item.completed", item: { id: "one" } }));
    await writeFile(args[args.indexOf("--output-last-message") + 1], '{"summary":"finished"}');
  `);
  const events = [];
  const { writeFileSync } = await import("node:fs");
  const result = await runCodex("Run checks", {
    schema,
    executable,
    onEvent(event) {
      events.push(event);
      if (event.type === "item.started") writeFileSync(executable + ".seen", "");
    },
  });
  assert.deepEqual(events.map(event => event.type), ["item.started", "item.completed"]);
  assert.deepEqual(result, { summary: "finished" });
});

test("Codex rejects when an activity observer fails", async t => {
  const executable = await fixture(t, `
    console.log(JSON.stringify({ type: "item.started" }));
    setInterval(() => {}, 1000);
  `);
  await assert.rejects(runCodex("Run checks", {
    schema,
    executable,
    onEvent() {
      throw new Error("Observer failed");
    },
  }), /Observer failed/);
});

test("Codex streams historical output larger than its former buffer limit", async t => {
  const executable = await fixture(t, `
    import { writeFile } from "node:fs/promises";
    const args = process.argv.slice(2);
    const event = JSON.stringify({ type: "item.completed", payload: "x".repeat(128 * 1024) });
    for (let index = 0; index < 150; index++) console.log(event);
    await writeFile(args[args.indexOf("--output-last-message") + 1], '{"ok":true}');
  `);
  let count = 0;
  const result = await runCodex("Stream", { schema, executable, onEvent() { count++; } });
  assert.equal(count, 150);
  assert.deepEqual(result, { ok: true });
});
