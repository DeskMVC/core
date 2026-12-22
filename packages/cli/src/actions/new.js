import { spawnSync } from "node:child_process";
import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import chalk from "chalk";
import inquirer from "inquirer";
import { pluginCatalog } from "../catalog.js";
import { copyExample, copyPluginIndex, listExamples, projectExamples, readManifest, starter, writeManifest } from "../templates.js";

const displayNames = { db: "DB", sqlite: "SQLite", ui: "UI" };

function validateName(name) {
  // Use a portable folder name that is also valid in package.json.
  if (name.length > 214 || !/^[a-z0-9][a-z0-9_-]*$/.test(name)
    || /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9]|node_modules)$/.test(name)) {
    return "Use a project name like my-project with lowercase letters, numbers, hyphens, or underscores.";
  }
  return true;
}

export async function newProject(name, { template, out, install = true, launch = true }) {
  console.log(chalk.bold.cyan("Welcome to DeskMVC!"));

  const examples = await projectExamples();
  const templates = ["blank", ...await listExamples(examples)];
  const interactive = process.stdin.isTTY && process.stdout.isTTY;
  if (!template && interactive) {
    ({ template } = await inquirer.prompt([{
      type: "select",
      name: "template",
      message: "Choose a project template",
      choices: templates.map(value => ({
        name: value === "blank" ? "Blank project" : value.split("-")
          .map(word => displayNames[word] ?? word.charAt(0).toUpperCase() + word.slice(1)).join(" "),
        value,
      })),
      default: "blank",
    }]));
  }
  template ??= "blank";

  if (!templates.includes(template)) {
    throw new Error(`Unknown template "${template}". Choose from ${templates.join(", ")}.`);
  }

  if (!name && interactive) {
    ({ name } = await inquirer.prompt([{
      type: "input",
      name: "name",
      message: "Project name",
      default: "my-project",
      validate: validateName,
    }]));
  }

  if (!name) throw new Error("Supply a project name when running without an interactive terminal.");
  const validName = validateName(name);
  if (validName !== true) throw new Error(validName);

  const parent = resolve(out ?? ".");
  const directory = resolve(parent, name);
  if (out !== undefined) await mkdir(parent, { recursive: true });
  try {
    await mkdir(directory);
  } catch (error) {
    if (error.code === "EEXIST") throw new Error(`Destination already exists: ${directory}`);
    throw error;
  }

  try {
    let manifest;
    let ignore = "";
    if (template === "blank") {
      manifest = await readManifest(starter);
      await cp(starter, directory, { recursive: true });
    } else {
      ({ manifest, ignore } = await copyExample(examples, template, directory));
      await cp(resolve(starter, "desktop.mjs"), resolve(directory, "desktop.mjs"));
      await cp(resolve(starter, ".agents"), resolve(directory, ".agents"), { recursive: true });
    }
    await copyPluginIndex(examples, directory);
    await writeFile(resolve(directory, ".agents", "skills", "deskmvc-mvc", "plugin-catalog.json"), JSON.stringify(await pluginCatalog(), null, 2) + "\n");
    await writeManifest(directory, { ...manifest, name });
    await writeFile(resolve(directory, ".gitignore"), `node_modules/\ndist/\n${ignore}`);
  } catch (error) {
    await rm(directory, { recursive: true, force: true });
    throw error;
  }

  console.log(chalk.green(`Created ${directory}.`));
  if (!install) return;
  // pnpm exports its settings and mangled scope registry keys into script environments.
  // npm reads scoped registries from .npmrc and warns about those inherited keys.
  const pnpmConfig = /^npm_config_(?:verify[-_]deps[-_]before[-_]run|_[\w-]+[-_]registry)$/i;
  const npmEnv = Object.fromEntries(Object.entries(process.env)
    .filter(([key]) => !pnpmConfig.test(key)));

  for (const [message, args] of [
    ["Installing dependencies…", ["install", "--foreground-scripts"]],
    ["Starting the app. On first launch, Electron may download its binary from GitHub Releases.", ["run", "dev"]],
  ]) {
    if (!launch && args[0] === "run") break;
    console.log(chalk.cyan(message));
    const result = spawnSync("npm", args, {
      cwd: directory,
      env: npmEnv,
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    if (result.error) throw result.error;
    if (result.signal === "SIGINT") {
      process.exitCode = 130;
      return;
    }
    if (result.status !== 0) {
      console.error(chalk.red(`npm ${args.join(" ")} failed in ${directory}.`));
      process.exitCode = result.status ?? 1;
      return;
    }
  }
}
