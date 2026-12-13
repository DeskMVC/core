import { spawnSync } from "node:child_process";
import { glob, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import chalk from "chalk";
import inquirer from "inquirer";
import ora from "ora";

export async function example() {
  const directory = fileURLToPath(new URL("../../../../examples/", import.meta.url));
  const spinner = ora("Finding examples").start();
  const choices = [];
  try {
    for await (const file of glob("*/package.json", { cwd: directory })) {
      const manifest = JSON.parse(await readFile(join(directory, file), "utf8"));
      if (manifest.scripts?.dev) choices.push(dirname(file));
    }
  } finally {
    spinner.stop();
  }

  if (!choices.length) throw new Error("No runnable examples found.");

  const { selected } = await inquirer.prompt([{
    type: "select",
    name: "selected",
    message: "Choose an example to build and run",
    choices: choices.sort(),
  }]);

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
