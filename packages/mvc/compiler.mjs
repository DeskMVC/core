import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { readFileSync, realpathSync } from "node:fs";

/** Locate the application compiler and its optional native executable. */
export function resolveCompiler(root = process.cwd()) {
  const require = createRequire(join(root, "package.json"));
  const manifest = require.resolve("typescript/package.json");
  const directory = dirname(manifest);
  const { version } = JSON.parse(readFileSync(manifest, "utf8"));
  const cli = join(directory, "bin", "tsc");
  const native = Number(version.split(".")[0]) >= 7
    ? realpathSync(join(dirname(createRequire(manifest).resolve(`@typescript/typescript-${process.platform}-${process.arch}/package.json`)), "lib", process.platform === "win32" ? "tsc.exe" : "tsc"))
    : undefined;
  return { version, cli, native };
}
