import { access, cp, glob, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const starter = fileURLToPath(new URL("../starter/", import.meta.url));
export const bundledExamples = fileURLToPath(new URL("../examples/", import.meta.url));
const root = fileURLToPath(new URL("../../../", import.meta.url));
export const workspaceExamples = join(root, "examples");

export async function projectExamples() {
  try {
    await access(join(root, "pnpm-workspace.yaml"));
    return workspaceExamples;
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return bundledExamples;
  }
}

export async function listExamples(directory) {
  const examples = [];
  for await (const file of glob("*/package.json", { cwd: directory })) {
    const path = join(directory, dirname(file));
    const manifest = await readManifest(path);
    if (manifest.scripts?.dev) examples.push(basename(path));
  }
  return examples.sort();
}

export async function readManifest(directory) {
  return JSON.parse(await readFile(join(directory, "package.json"), "utf8"));
}

export async function copyExample(directory, template, destination) {
  const source = join(directory, template);
  const manifest = await readManifest(source);
  const fromWorkspace = directory === workspaceExamples;

  if (fromWorkspace) {
    const versions = new Map();
    for await (const file of glob(["packages/*/package.json", "packages/plugins/*/package.json"], { cwd: root })) {
      const pkg = JSON.parse(await readFile(join(root, file), "utf8"));
      versions.set(pkg.name, pkg.version);
    }

    for (const dependencies of [manifest.dependencies, manifest.devDependencies]) {
      for (const [name, version] of Object.entries(dependencies ?? {})) {
        if (version === "workspace:*") {
          const published = versions.get(name);
          if (!published) throw new Error(`No package version found for ${name}.`);
          dependencies[name] = published;
        }
      }
    }

    manifest.main = "desktop.mjs";
    manifest.scripts.dev = "npm run build && electron .";
    manifest.engines = (await readManifest(starter)).engines;
  }

  await cp(join(source, "app"), join(destination, "app"), { recursive: true });
  await cp(join(source, "app.ts"), join(destination, "app.ts"));

  const ignoreFile = fromWorkspace ? ".gitignore" : "template.gitignore";
  const ignore = await readFile(join(source, ignoreFile), "utf8").catch(error => {
    if (error.code !== "ENOENT") throw error;
    return "";
  });
  return { manifest, ignore };
}

export async function writeManifest(directory, manifest) {
  await writeFile(join(directory, "package.json"), JSON.stringify(manifest, null, 2) + "\n");
}
