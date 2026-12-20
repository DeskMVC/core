#!/usr/bin/env node

import chalk from "chalk";
import { Command } from "commander";
import { example } from "./actions/example.js";
import { newProject } from "./actions/new.js";

const cli = new Command().name("deskmvc").description("DeskMVC development commands");

cli.command("new [my-project]")
  .description("Create a new app from the blank starter or an example")
  .option("-t, --template <template>", "Use a template without showing the picker")
  .option("-o, --out <directory>", "Create the project inside this directory")
  .action(newProject);

cli.command("example")
  .description("Select an example to build and run")
  .action(example);

try {
  await cli.parseAsync();
} catch (error) {
  if (error.name !== "ExitPromptError") {
    console.error(chalk.red(error.message));
    process.exitCode = 1;
  }
}
