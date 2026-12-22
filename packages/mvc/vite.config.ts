import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { registerDeskMVCLoader } from "./loader.mjs";
import { applicationReactAliases } from "./src/react-aliases.ts";
export { applicationReactAliases } from "./src/react-aliases.ts";

export default async function () {
  const projectRoot = process.cwd();
  const configFile = join(projectRoot, "app.ts");
  const hook = registerDeskMVCLoader(projectRoot);
  let config;
  try {
    config = existsSync(configFile) ? (await import(pathToFileURL(configFile).href)).default : undefined;
  } finally { hook.deregister(); }
  const title = (config?.window?.title ?? "DeskMVC")
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  return {
    root: fileURLToPath(new URL(".", import.meta.url)),
    base: "./",
    envDir: projectRoot,
    publicDir: join(projectRoot, "public"),
    resolve: {
      alias: { "@project": projectRoot, ...applicationReactAliases(projectRoot) },
      dedupe: ["react", "react-dom"],
    },
    oxc: { jsx: { runtime: "automatic" } },
    build: {
      outDir: join(projectRoot, "dist"),
      emptyOutDir: true,
    },
    plugins: [{
      name: "desk-mvc-renderer-shell",
      transformIndexHtml(html: string) {
        return html.replace("<title>DeskMVC</title>", () => `<title>${title}</title>`);
      },
    }],
  };
}
