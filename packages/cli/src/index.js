#!/usr/bin/env node

import chalk from "chalk";
import { Command } from "commander";
import { pluginCatalog } from "./catalog.js";
import { example } from "./actions/example.js";
import { newProject } from "./actions/new.js";

const cli = new Command().name("deskmvc").description("DeskMVC development commands");

cli.command("new [my-project]")
  .description("Create a new app from the blank starter or an example")
  .option("-t, --template <template>", "Use a template without showing the picker")
  .option("-o, --out <directory>", "Create the project inside this directory")
  .option("--no-install", "Create source only for a managed toolchain")
  .option("--no-launch", "Install dependencies without starting Electron")
  .action(newProject);

cli.command("example")
  .description("Select an example to build and run")
  .action(example);

cli.command("plugins").description("Print the versioned plugin catalog as JSON")
  .action(async () => console.log(JSON.stringify(await pluginCatalog(), null, 2)));

try {
  await cli.parseAsync();
} catch (error) {
  if (error.name !== "ExitPromptError") {
    console.error(chalk.red(error.message));
    process.exitCode = 1;
  }
}
