import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { bundledExamples, copyExample, listExamples, workspaceExamples, workspacePluginIndex, writeManifest } from "../src/templates.js";

import { pluginCatalog } from "../src/catalog.js";

await rm(bundledExamples, { recursive: true, force: true });
await mkdir(bundledExamples, { recursive: true });
await cp(workspacePluginIndex, join(bundledExamples, "plugins.json"));
await writeFile(join(bundledExamples, "plugin-catalog.json"), JSON.stringify(await pluginCatalog(), null, 2) + "\n");
for (const template of await listExamples(workspaceExamples)) {
  const destination = join(bundledExamples, template);
  await mkdir(destination, { recursive: true });
  const { manifest, ignore } = await copyExample(workspaceExamples, template, destination);
  await writeManifest(destination, manifest);
  await writeFile(join(destination, "template.gitignore"), ignore);
}
