import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveCompiler } from "./compiler.mjs";

const root = process.cwd();
const { cli } = resolveCompiler(root);
const config = JSON.parse(readFileSync(new URL("./tsconfig.json", import.meta.url), "utf8"));
const configPath = join(root, `.deskmvc-typecheck-${randomUUID()}.json`);
try {
  writeFileSync(configPath, JSON.stringify({ ...config, files: [fileURLToPath(new URL("./renderer.ts", import.meta.url))] }), { flag: "wx" });
  const result = spawnSync(process.execPath, [cli, "--project", configPath], { stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exitCode = result.status ?? 1;
} finally {
  rmSync(configPath, { force: true });
}
