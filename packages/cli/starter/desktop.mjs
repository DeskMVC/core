import { readFileSync } from "node:fs";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { app, nativeTheme, shell } from "electron";

// Use the Core loader when available, with compatibility for older starter dependencies.
const loader = await import("@deskmvc/mvc/loader").catch(error => {
  if (error.code !== "ERR_PACKAGE_PATH_NOT_EXPORTED") throw error;
});
if (loader) loader.registerDeskMVCLoader(app.getAppPath());
else registerHooks({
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

const { default: config } = await import("./app.ts");
if (config?.window?.themeSource === "dark") nativeTheme.themeSource = "dark";

const externalLinks = new Set((config?.window?.externalLinks ?? [])
  .map(href => new URL(href))
  .filter(url => url.protocol === "http:" || url.protocol === "https:")
  .map(url => url.href));

if (externalLinks.size) {
  app.on("web-contents-created", (_event, contents) => {
    contents.setWindowOpenHandler(({ url }) => {
      if (!externalLinks.has(url)) return { action: "allow" };
      void shell.openExternal(url).catch(error => console.error("Could not open the link.", error));
      return { action: "deny" };
    });
  });
}

await import("./node_modules/@deskmvc/mvc/desktop.ts");
