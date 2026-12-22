import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { cp, link, mkdir, readFile, realpath, symlink, readlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { copyElectronRuntime, exportProjectSource, installedPackages, provisionDependencies, retainHostToolchain } from "../packages/mvc/toolchain.mjs";
import { isolatedCommand } from "../packages/mvc/isolation.mjs";
import { registerDeskMVCLoader } from "../packages/mvc/loader.mjs";
import { createEventChannel, createLogChannel, registerEvents } from "../packages/mvc/src/events.ts";
import { createTestBridge, createTestWorkspace, dispatchController } from "../packages/mvc/src/testing.ts";
import { temporaryDirectory } from "./fixtures.mjs";

test("the Core loader imports TypeScript from an installed DeskMVC plugin", async t => {
  const root = await temporaryDirectory(t);
  const scope = join(root, "node_modules", "@deskmvc");
  await mkdir(scope, { recursive: true });
  const plugin = join(scope, "workspace");
  await mkdir(plugin);
  await cp(new URL("../packages/plugins/workspace/src/", import.meta.url), join(plugin, "src"), { recursive: true });
  await cp(new URL("../packages/plugins/workspace/package.json", import.meta.url), join(plugin, "package.json"));
  const entry = join(root, "app.mjs");
  await writeFile(entry, 'export { createWorkspace } from "@deskmvc/workspace";');
  const hook = registerDeskMVCLoader(root);
  try {
    const { createWorkspace } = await import(pathToFileURL(entry).href);
    const workspace = await createWorkspace(join(root, "data"));
    await workspace.writeFile("sample.txt", "installed plugin");
    assert.equal(await workspace.readText("sample.txt"), "installed plugin");
  } finally { hook.deregister(); }
});

test("public testing helpers use the production dispatcher and clean up fixtures", async () => {
  class IndexController {
    indexAction(req, res) { res.send({ first: req.params.name }); res.send({ second: req.body }); }
  }
  const controllers = { index: IndexController };
  const { found, responses } = await dispatchController(controllers, "/?name=hello", 42);
  assert.equal(found, true);
  assert.deepEqual(responses, [{ kind: "view", props: { first: "hello" } }, { kind: "view", props: { second: 42 } }]);
  const props = [];
  await createTestBridge(controllers).dispatch("/?name=hello", 42, data => props.push(data));
  assert.deepEqual(props, responses.map(response => response.props));
  const workspace = await createTestWorkspace();
  await writeFile(join(workspace.root, "data.txt"), "data");
  await workspace.dispose();
  await assert.rejects(writeFile(join(workspace.root, "data.txt"), "data"), { code: "ENOENT" });
});

test("events deliver snapshots and updates only to subscribed application windows", () => {
  const handlers = new Map();
  const renderer = join(process.cwd(), "dist", "index.html");
  registerEvents({ handle: (name, callback) => handlers.set(name, callback) }, renderer);
  let value = 3;
  const channel = createEventChannel("test.values", () => value);
  const emitted = [];
  const sender = Object.assign(new EventEmitter(), { isDestroyed: () => false, send: (...args) => emitted.push(args) });
  const frame = { url: pathToFileURL(renderer).href, parent: null };
  const subscribe = handlers.get("desk-mvc:subscribe");
  assert.throws(() => subscribe({ sender, senderFrame: { ...frame, url: "https://example.invalid" } }, "test.values"), /Unrecognized/);
  assert.deepEqual(subscribe({ sender, senderFrame: frame }, "test.values"), { cursor: 0, data: 3 });
  channel.publish(++value);
  assert.deepEqual(emitted, [["desk-mvc:event", "test.values", { cursor: 1, data: 4 }]]);
  sender.emit("did-navigate");
  channel.publish(++value);
  assert.equal(emitted.length, 1);
  assert.deepEqual(subscribe({ sender, senderFrame: frame }, "test.values"), { cursor: 2, data: 5 });
  handlers.get("desk-mvc:unsubscribe")({ sender, senderFrame: frame }, "test.values");
  assert.equal(sender.listenerCount("destroyed"), 0);
});


test("native isolation rejects preexisting hard-link escapes", { skip: process.platform !== "darwin" }, async t => {
  const root = await temporaryDirectory(t);
  const writable = join(root, "data");
  await mkdir(writable);
  const outside = join(root, "outside.txt");
  await writeFile(outside, "original");
  await link(outside, join(writable, "linked.txt"));
  assert.throws(() => isolatedCommand({ executable: process.execPath, writableRoots: [writable] }), /hard-linked file/);
});


test("log channels replay bounded history and stream individual entries", () => {
  const handlers = new Map();
  const renderer = join(process.cwd(), "dist", "index.html");
  registerEvents({ handle: (name, callback) => handlers.set(name, callback) }, renderer);
  const log = createLogChannel("test.logs", 2);
  log.append("old");
  log.append("first");
  const second = log.append("second", "warning");
  const emitted = [];
  const sender = Object.assign(new EventEmitter(), { isDestroyed: () => false, send: (...args) => emitted.push(args) });
  const senderFrame = { url: pathToFileURL(renderer).href, parent: null };
  const snapshot = handlers.get("desk-mvc:subscribe")({ sender, senderFrame }, "test.logs");
  assert.equal(snapshot.cursor, 3);
  assert.deepEqual(snapshot.data.map(entry => entry.message), ["first", "second"]);
  assert.equal(second.level, "warning");
  const latest = log.append("latest", "error");
  assert.deepEqual(emitted, [["desk-mvc:event", "test.logs", { cursor: 4, data: latest }]]);
  sender.emit("destroyed");
});


test("managed dependency provisioning and source export preserve installed versions", async t => {
  const source = await temporaryDirectory(t);
  const destination = await temporaryDirectory(t);
  const [mvc] = installedPackages(process.cwd(), ["@deskmvc/mvc"]);
  await mkdir(join(source, "app"));
  await writeFile(join(source, "app.ts"), "export default {};");
  await writeFile(join(source, "package.json"), JSON.stringify({ name: "sample", main: "node_modules/@deskmvc/mvc/desktop.ts", dependencies: { "@deskmvc/mvc": "workspace:*" } }));
  await provisionDependencies(source, [mvc]);
  await provisionDependencies(source, [mvc]);
  assert.equal(await realpath(join(source, "node_modules", "@deskmvc", "mvc")), mvc.root);
  const exported = join(destination, "export");
  await exportProjectSource(source, exported, [mvc]);
  const manifest = JSON.parse(await readFile(join(exported, "package.json"), "utf8"));
  assert.equal(manifest.dependencies["@deskmvc/mvc"], mvc.version);
  assert.equal(manifest.main, "node_modules/@deskmvc/mvc/desktop.js");
  await assert.rejects(realpath(join(exported, "node_modules")), { code: "ENOENT" });
  assert.deepEqual(retainHostToolchain({ devDependencies: { electron: "45", typescript: "7", "@electron-forge/cli": "8" } }), {
    dependencies: { typescript: "7" }, devDependencies: { electron: "45", "@electron-forge/cli": "8" },
  });
});

test("runtime copying preserves relative framework symlinks and rejects absolute ones", { skip: process.platform === "win32" }, async t => {
  const root = await temporaryDirectory(t);
  const source = join(root, "runtime"), destination = join(root, "copied");
  await mkdir(join(source, "Versions", "A"), { recursive: true });
  await symlink("A", join(source, "Versions", "Current"));
  await copyElectronRuntime(source, destination);
  assert.equal(await readlink(join(destination, "Versions", "Current")), "A");
  await symlink(join(source, "Versions", "A"), join(source, "absolute"));
  await assert.rejects(copyElectronRuntime(source, join(root, "invalid")), /Non-relocatable link/);
});
