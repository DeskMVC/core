import assert from "node:assert/strict";
import { mkdir, readFile, symlink, writeFile } from "node:fs/promises";
import { registerHooks, stripTypeScriptTypes } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import viteConfig from "../packages/mvc/vite.config.ts";
import { temporaryDirectory } from "./fixtures.mjs";

test("Vite configuration uses the project directory and escapes window titles", async (t) => {
  const project = await temporaryDirectory(t);
  const cwd = process.cwd();
  process.chdir(project);
  try {
    const defaults = await viteConfig();
    const html = "<title>DeskMVC</title>";
    assert.equal(defaults.plugins[0].transformIndexHtml(html), html);
    await writeFile(join(project, "app.ts"), 'export default { window: { title: "<DeskMVC> & friends" } };');
    const config = await viteConfig();
    assert.equal(config.resolve.alias["@project"], process.cwd());
    assert.equal(config.publicDir, join(process.cwd(), "public"));
    assert.equal(config.build.outDir, join(process.cwd(), "dist"));
    assert.equal(config.base, "./");
    assert.equal(config.plugins[0].transformIndexHtml(html), "<title>&lt;DeskMVC&gt; &amp; friends</title>");
  } finally {
    process.chdir(cwd);
  }
});

test("renderer entry resolves views and composes the closest layout with each route state", async (t) => {
  const entry = new URL("../packages/mvc/renderer.ts", import.meta.url);
  const bundleSource = stripTypeScriptTypes(await readFile(entry, "utf8"))
    .replaceAll("import.meta.glob", "globalThis.testRendererGlob");
  const AppLayout = () => null;
  const SharedLayout = () => null;
  const PostsLayout = () => null;
  const ScreensLayout = () => null;
  const ServerLayout = () => null;
  const Home = () => null;
  const Post = () => null;
  const Settings = () => null;
  const Servers = () => null;
  const fixtures = new Map([
    ["@project/app/styles.css", {}],
    ["@project/app/Layout.tsx", { "/app/Layout.tsx": AppLayout }],
    ["@project/app/controllers/**/Layout.tsx", { "/app/controllers/Layout.tsx": SharedLayout, "/app/controllers/posts/Layout.tsx": PostsLayout,
      "/app/controllers/screens/Layout.tsx": ScreensLayout, "/app/controllers/screens/servers/Layout.tsx": ServerLayout }],
    ["@project/app/controllers/**/*.tsx", { "/app/controllers/index/index.tsx": Home, "/app/controllers/posts/edit.tsx": Post,
      "/app/controllers/screens/settings/index.tsx": Settings, "/app/controllers/screens/servers/index.tsx": Servers }],
  ]);
  const calls = [];
  globalThis.testRendererGlob = pattern => {
    calls.push(pattern);
    return fixtures.get(Array.isArray(pattern) ? pattern[0] : pattern);
  };
  const container = {};
  globalThis.document = { getElementById(id) { assert.equal(id, "root"); return container; } };
  const { createViewResolver } = await import("../packages/mvc/src/index.ts");
  const mountApp = t.mock.fn();
  // Replace only Vite's compile-time glob calls and the renderer mount boundary.
  const hook = registerHooks({
    resolve(specifier, context, next) {
      if (context.parentURL?.startsWith(entry.href) && specifier === "./src/index.ts") {
        return next(new URL("./mvc-renderer-mount.mjs", import.meta.url).href, context);
      }
      return next(specifier, context);
    },
    load(url, context, next) {
      if (url.startsWith(entry.href)) return { format: "module", source: bundleSource, shortCircuit: true };
      return next(url, context);
    },
  });
  globalThis.testRendererMount = { createViewResolver, mountApp };
  t.after(() => {
    hook.deregister();
    delete globalThis.testRendererGlob;
    delete globalThis.testRendererMount;
    delete globalThis.document;
  });
  await import(entry.href);
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[3], ["@project/app/controllers/**/*.tsx", "!@project/app/controllers/**/Layout.tsx"]);
  const [target, options] = mountApp.mock.calls[0].arguments;
  assert.equal(target, container);
  assert.equal(options.resolveView("/"), Home);
  assert.equal(options.resolveView("/posts/edit?a=1"), Post);
  assert.equal(options.resolveView("/screens/settings"), Settings);
  assert.equal(options.resolveView("/screens/servers"), Servers);
  const view = { type: Post };
  const post = options.render({ path: "/posts/edit", status: "ready", view });
  assert.equal(post.type, PostsLayout);
  assert.equal(post.props.children, view);
  assert.equal(options.render({ path: "/screens/settings", status: "ready", view }).type, ScreensLayout);
  assert.equal(options.render({ path: "/screens/servers", status: "ready", view }).type, ServerLayout);
  const missing = options.render({ path: "/missing", status: "not-found" });
  assert.equal(missing.type, SharedLayout);
  assert.equal(missing.props.children.props.children, "Page unavailable.");
  const error = options.render({ path: "/invalid/route/extra", status: "error" });
  assert.equal(error.type, AppLayout);
  assert.equal(error.props.children.props.role, "alert");
  fixtures.set("@project/app/controllers/**/Layout.tsx", { "/app/controllers/posts/Layout.tsx": PostsLayout,
    "/app/controllers/screens/Layout.tsx": ScreensLayout });
  await import(`${entry.href}?no-shared-layout`);
  const [, fallback] = mountApp.mock.calls[1].arguments;
  assert.equal(fallback.render({ path: "/", status: "ready", view }).type, AppLayout);
  assert.equal(fallback.render({ path: "/screens/servers", status: "ready", view }).type, ScreensLayout);
  fixtures.set("@project/app/Layout.tsx", {});
  await import(`${entry.href}?no-layout`);
  const [, bare] = mountApp.mock.calls[2].arguments;
  assert.equal(bare.render({ path: "/", status: "ready", view }), view);
});

test("typecheck entry succeeds for valid projects and reports TypeScript diagnostics", async (t) => {
  const root = await temporaryDirectory(t);
  const modules = join(root, "node_modules");
  await mkdir(modules);
  for (const [name, source] of [
    ["typescript", "../node_modules/typescript"],
    ["vite", "../node_modules/vite"],
    ["@types", "../packages/ui/node_modules/@types"],
  ]) {
    await symlink(fileURLToPath(new URL(source, import.meta.url)), join(modules, name),
      process.platform === "win32" ? "junction" : "dir");
  }
  const cwd = process.cwd();
  const exitCode = process.exitCode;
  const diagnostic = t.mock.method(process.stderr, "write", () => true);
  process.chdir(root);
  try {
    await writeFile(join(root, "app.ts"), "export const label: string = 'valid';");
    await import("../packages/mvc/typecheck.mjs");
    assert.equal(process.exitCode, exitCode, diagnostic.mock.calls.map(call => call.arguments[0]).join("\n"));
    assert.equal(diagnostic.mock.callCount(), 0);
    await writeFile(join(root, "app.ts"), "export const label: string = 42;");
    await import("../packages/mvc/typecheck.mjs?invalid");
    assert.equal(process.exitCode, 1);
    assert.match(diagnostic.mock.calls[0].arguments[0], /TS2322/);
  } finally {
    process.chdir(cwd);
    process.exitCode = exitCode;
  }
});
