import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

/** Register source loading for installed and linked DeskMVC packages. */
export function registerDeskMVCLoader(root = process.cwd()) {
  const parentURL = pathToFileURL(join(root, "package.json")).href;
  const roots = new Set([new URL(".", import.meta.url).href]);
  return registerHooks({
    resolve(specifier, context, nextResolve) {
      const mvc = specifier === "@deskmvc/mvc" || specifier.startsWith("@deskmvc/mvc/");
      const result = nextResolve(specifier, mvc ? { ...context, parentURL } : context);
      if (specifier.startsWith("@deskmvc/") && result.url.startsWith("file:")) {
        let directory = dirname(fileURLToPath(result.url));
        while (directory !== dirname(directory)) {
          try {
            const manifest = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
            if (manifest.name?.startsWith("@deskmvc/")) roots.add(pathToFileURL(directory + "/").href);
            break;
          } catch (error) {
            if (error.code !== "ENOENT") throw error;
          }
          directory = dirname(directory);
        }
      }
      return result;
    },
    load(url, context, nextLoad) {
      if (url.endsWith(".ts") && [...roots].some(root => url.startsWith(root))) {
        return { format: "module", shortCircuit: true, source: stripTypeScriptTypes(readFileSync(new URL(url), "utf8")) };
      }
      return nextLoad(url, context);
    },
  });
}
