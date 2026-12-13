#!/usr/bin/env node

import chalk from "chalk";
import { Command } from "commander";
import { example } from "./actions/example.js";

const cli = new Command().name("desk-mvc").description("DeskMVC development commands");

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
