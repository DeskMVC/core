import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { workspacePluginIndex, workspaceExamples, projectExamples, readManifest, starter } from "./templates.js";

export async function pluginCatalog() {
  const examples = await projectExamples();
  if (examples !== workspaceExamples) return JSON.parse(await readFile(join(examples, "plugin-catalog.json"), "utf8"));
  const index = JSON.parse(await readFile(workspacePluginIndex, "utf8"));
  const plugins = [];
  for (const entry of index) {
    if (entry.status === "proposed") continue;
    const name = entry.package ?? `@deskmvc/${entry.slug}`;
    const path = join(dirname(workspacePluginIndex), name.split("/").at(-1), "package.json");
    const pkg = JSON.parse(await readFile(path, "utf8"));
    plugins.push({ ...entry, package: pkg.name, version: pkg.version, peers: pkg.peerDependencies ?? {},
      platforms: pkg.os ?? null, engines: pkg.engines ?? {}, capabilities: pkg.deskmvc?.capabilities ?? null,
      documentation: `https://deskmvc.com/plugins/${name.split("/").at(-1)}` });
  }
  const packages = dirname(dirname(workspacePluginIndex));
  const framework = Object.fromEntries(await Promise.all(["mvc", "ui", "state"].map(async slug => {
    const manifest = await readManifest(join(packages, slug));
    return [manifest.name, { version: manifest.version, peers: manifest.peerDependencies ?? {} }];
  })));
  const defaults = await readManifest(starter);
  return { schemaVersion: 1, framework, toolchain: {
    typescriptMajors: [6, 7], node: defaults.engines.node,
    typescript: defaults.devDependencies.typescript, electron: defaults.devDependencies.electron, vite: defaults.devDependencies.vite,
  }, plugins };
}
