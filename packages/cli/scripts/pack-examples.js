import { cp, mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { bundledExamples, copyExample, listExamples, workspaceExamples, workspacePluginIndex, writeManifest } from "../src/templates.js";

await rm(bundledExamples, { recursive: true, force: true });
await mkdir(bundledExamples, { recursive: true });
await cp(workspacePluginIndex, join(bundledExamples, "plugins.json"));
for (const template of await listExamples(workspaceExamples)) {
  const destination = join(bundledExamples, template);
  await mkdir(destination, { recursive: true });
  const { manifest, ignore } = await copyExample(workspaceExamples, template, destination);
  await writeManifest(destination, manifest);
  await writeFile(join(destination, "template.gitignore"), ignore);
}
