import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";

// Node's built-in type stripping skips TypeScript inside node_modules.
registerHooks({
  load(url, context, nextLoad) {
    if (url.startsWith("file:") && url.includes("/node_modules/@deskmvc/") && url.endsWith(".ts")) {
      return {
        format: "module",
        shortCircuit: true,
        source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8")),
      };
    }
    return nextLoad(url, context);
  },
});

await import("./node_modules/@deskmvc/mvc/desktop.ts");
