import { createRequire } from "node:module";
import { dirname, join } from "node:path";

export function applicationReactAliases(projectRoot: string) {
  const require = createRequire(join(projectRoot, "package.json"));
  return Object.fromEntries(["react", "react-dom"].flatMap(name => {
    try { return [[name, dirname(require.resolve(`${name}/package.json`))]]; }
    catch { return []; }
  }));
}

