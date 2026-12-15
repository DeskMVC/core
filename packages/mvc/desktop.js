import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";

const directory = new URL(".", import.meta.url).href;

// Electron's built-in type stripping skips TypeScript in node_modules.
registerHooks({
  load(url, context, nextLoad) {
    if (url.startsWith(directory) && url.endsWith(".ts")) {
      return {
        format: "module",
        shortCircuit: true,
        source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8")),
      };
    }
    return nextLoad(url, context);
  },
});

await import("./desktop.ts");
