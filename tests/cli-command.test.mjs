import assert from "node:assert/strict";
import test from "node:test";

const cli = new URL("../packages/cli/src/index.js", import.meta.url);

test("CLI dispatches commands and reports ordinary errors while allowing prompt cancellation", async (t) => {
  let failure;
  const inquirer = { prompt: t.mock.fn(async () => { throw failure; }) };
  t.mock.module(import.meta.resolve("inquirer", cli.href), { exports: { default: inquirer } });
  const report = t.mock.method(console, "error", () => {});
  const errors = () => report.mock.calls.map(call => call.arguments[0])
    .filter(message => !message.includes("ExperimentalWarning"));
  const originalArgv = process.argv;
  const originalExitCode = process.exitCode;
  try {
    process.argv = [process.execPath, "deskmvc", "new", "sample", "--template", "unknown"];
    await import(cli.href);
    assert.match(errors()[0], /Unknown template/);
    assert.equal(process.exitCode, 1);

    process.argv = [process.execPath, "deskmvc", "example"];
    process.exitCode = undefined;
    failure = Object.assign(new Error("Canceled"), { name: "ExitPromptError" });
    await import(`${cli.href}?canceled`);
    assert.equal(errors().length, 1);
    assert.equal(process.exitCode, undefined);

    failure = new Error("Build failed");
    await import(`${cli.href}?error`);
    assert.match(errors()[1], /Build failed/);
    assert.equal(process.exitCode, 1);
    assert.equal(inquirer.prompt.mock.callCount(), 2);
  } finally {
    process.argv = originalArgv;
    process.exitCode = originalExitCode;
  }
});
