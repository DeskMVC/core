import { spawnSync } from "node:child_process";
import { join } from "node:path";
import chalk from "chalk";
import inquirer from "inquirer";
import ora from "ora";
import { listExamples, workspaceExamples } from "../templates.js";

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

  const { selected } = await inquirer.prompt([{
    type: "select",
    name: "selected",
    message: "Choose an example to build and run",
    choices,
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
