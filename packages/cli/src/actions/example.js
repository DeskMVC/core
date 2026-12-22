import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import chalk from "chalk";
import inquirer from "inquirer";
import ora from "ora";
import { listExamples, workspaceExamples } from "../templates.js";

async function rememberExample(path, selected) {
  const temporary = `${path}.${randomUUID()}.tmp`;
  try {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(temporary, `${selected}\n`);
    await rename(temporary, path);
  } catch {
    // The picker remains usable when the preference cannot be saved.
    await rm(temporary, { force: true }).catch(() => {});
  }
}

export async function example() {
  const directory = workspaceExamples;
  const spinner = ora("Finding examples").start();
  let choices;
  try {
    choices = await listExamples(directory);
  } finally {
    spinner.stop();
  }

  if (!choices.length) throw new Error("No runnable examples found.");

  const preference = join(homedir(), ".deskmvc", "last-example");
  const last = await readFile(preference, "utf8").then(value => value.trim(), () => undefined);
  const { selected } = await inquirer.prompt([{
    type: "select",
    name: "selected",
    message: "Choose an example to build and run",
    choices,
    default: choices.includes(last) ? last : undefined,
  }]);

  await rememberExample(preference, selected);
  console.log(chalk.cyan(`Running ${selected}`));
  const pnpm = process.env.npm_execpath;
  const result = spawnSync(pnpm ? process.execPath : "pnpm", [
    ...(pnpm ? [pnpm] : []), "run", "dev",
  ], {
    cwd: join(directory, selected),
    stdio: "inherit",
    shell: !pnpm && process.platform === "win32",
  });

  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
