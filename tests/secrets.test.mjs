import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { pathToFileURL } from "node:url";
import { registerDispatch } from "../packages/mvc/src/desktop.ts";

test("desktop actions resume after a keychain save and share a prompt for the same key", async t => {
  const saved = new Map();
  let unavailable = false;
  class AsyncEntry {
    constructor(service, key, options) {
      assert.equal(options.linux.store, "secret-service");
      this.key = JSON.stringify([service, key]);
    }
    async getPassword() {
      if (unavailable) throw new Error("Keychain locked");
      return saved.get(this.key) ?? null;
    }
    async setPassword(value) {
      saved.set(this.key, value);
    }
  }
  const secretsURL = new URL("../packages/mvc/src/secrets.ts", import.meta.url);
  t.mock.module(import.meta.resolve("@napi-rs/keyring", secretsURL.href), { exports: { AsyncEntry } });
  const { createSecretScope, getSecret, SecretCancelledError } = await import(secretsURL);
  const { getSecret: getPluginSecret } = await import(`${secretsURL.href}?linked-plugin`);
  const promptOpened = Promise.withResolvers();
  const userInput = Promise.withResolvers();
  const prompt = t.mock.fn(async (key, save) => {
    if (key === "cancel") throw new SecretCancelledError();
    promptOpened.resolve();
    const value = await userInput.promise;
    await save(value, false);
    return value;
  });
  const withSecrets = createSecretScope(() => "test-app");
  class Index {
    async indexAction(_req, res) {
      const secret = await getPluginSecret("api-key");
      assert.equal(secret, "test value");
      res.send({ ready: true });
    }
  }
  const ipc = { handle: t.mock.fn() };
  registerDispatch(ipc, "/app/index.html", { index: Index }, (_sender, action) => withSecrets(prompt, action));
  const [, dispatch] = ipc.handle.mock.calls[0].arguments;
  const frame = { url: pathToFileURL("/app/index.html").href, send: t.mock.fn() };
  const first = dispatch({ senderFrame: frame }, 1, "/");
  const second = dispatch({ senderFrame: frame }, 2, "/");
  await promptOpened.promise;
  assert.equal(frame.send.mock.callCount(), 0);
  assert.equal(prompt.mock.callCount(), 1);

  userInput.resolve("test value");
  for (const result of await Promise.all([first, second, dispatch({ senderFrame: frame }, 3, "/")])) {
    assert.deepEqual(result.result.props, { ready: true });
  }
  const freshScope = createSecretScope(() => "test-app");
  assert.equal(await freshScope(prompt, () => getSecret("api-key")), "test value");
  assert.equal(prompt.mock.callCount(), 1);

  const otherApp = createSecretScope(() => "other-app");
  const saveGlobal = t.mock.fn(async (_key, save) => {
    await save("shared value", true);
    return "shared value";
  });
  assert.equal(await otherApp(saveGlobal, () => getSecret("api-key")), "shared value");
  assert.equal(saveGlobal.mock.callCount(), 1);
  assert.equal(await freshScope(prompt, () => getSecret("api-key")), "shared value");
  assert.equal(await createSecretScope(() => "third-app")(prompt, () => getSecret("api-key")), "shared value");
  assert.equal(prompt.mock.callCount(), 1);
  assert.equal(saved.get(JSON.stringify(["test-app", "api-key"])), "test value");
  assert.equal(saved.get(JSON.stringify(["DeskMVC/Global", "api-key"])), "shared value");
  assert.equal(saved.has(JSON.stringify(["other-app", "api-key"])), false);

  await assert.rejects(withSecrets(prompt, () => getSecret("cancel")), SecretCancelledError);
  await assert.rejects(withSecrets(prompt, () => getSecret("cancel")), SecretCancelledError);
  unavailable = true;
  await assert.rejects(withSecrets(prompt, () => getSecret("unknown")), /Keychain locked/);
  assert.equal(prompt.mock.callCount(), 3);
  await assert.rejects(getSecret("api-key"), /controller action/);
  for (const invalid of [null, " ", "x".repeat(257), "x\0y"]) {
    await assert.rejects(getSecret(invalid), TypeError);
  }
});

test("the secret dialog validates its sender, retries failed saves, and handles closing", async t => {
  let window;
  let loadError;
  const parent = {};
  const destroyed = t.mock.fn(() => false);
  const sender = { isDestroyed: destroyed };
  class BrowserWindow extends EventEmitter {
    constructor(options) {
      super();
      assert.equal(options.parent, parent);
      assert.equal(options.modal, true);
      assert.equal(options.webPreferences.sandbox, true);
      window = this;
    }
    webContents = Object.assign(new EventEmitter(), {
      mainFrame: {},
      ipc: { handle: t.mock.fn() },
      setWindowOpenHandler: t.mock.fn(),
    });
    show = t.mock.fn();
    loadFile = t.mock.fn(async () => {
      if (loadError) throw loadError;
    });
    isDestroyed = () => this.closed === true;
    destroy() {
      this.closed = true;
      this.emit("closed");
    }
    static fromWebContents = t.mock.fn(() => parent);
  }
  t.mock.module("electron", { exports: { BrowserWindow } });
  const { promptForSecret } = await import("../packages/mvc/src/secret-prompt.ts");
  const { SecretCancelledError } = await import("../packages/mvc/src/secrets.ts");
  const saving = Promise.withResolvers();
  let saveAttempts = 0;
  const save = t.mock.fn(async () => {
    if (++saveAttempts === 1) throw new Error("Keychain locked");
    await saving.promise;
  });
  const result = promptForSecret(sender, "key", save);
  window.emit("ready-to-show");
  assert.equal(window.show.mock.callCount(), 1);
  assert.deepEqual(window.loadFile.mock.calls[0].arguments[1], { query: { key: "key" } });
  const [allowWindow] = window.webContents.setWindowOpenHandler.mock.calls[0].arguments;
  assert.deepEqual(allowWindow(), { action: "deny" });
  const preventDefault = t.mock.fn();
  window.webContents.emit("will-navigate", { preventDefault });
  assert.equal(preventDefault.mock.callCount(), 1);

  const [, submit] = window.webContents.ipc.handle.mock.calls[0].arguments;
  const event = { senderFrame: window.webContents.mainFrame };
  assert.equal(await submit({}, "test value", true), false);
  for (const invalid of [null, "", "x\0y"]) assert.equal(await submit(event, invalid, false), false);
  for (const invalid of [undefined, "true", 1]) assert.equal(await submit(event, "test value", invalid), false);
  assert.equal(await submit(event, "test value", false), false);
  const retry = submit(event, "test value", true);
  assert.equal(await submit(event, "another value", true), false);
  window.emit("close", { preventDefault });
  assert.equal(preventDefault.mock.callCount(), 2);
  saving.resolve();
  assert.equal(await retry, true);
  assert.equal(await result, "test value");
  assert.deepEqual(save.mock.calls.map(call => call.arguments), [["test value", false], ["test value", true]]);
  assert.equal(window.isDestroyed(), true);

  const cancelled = promptForSecret(sender, "key", save);
  window.emit("close", { preventDefault });
  assert.equal(preventDefault.mock.callCount(), 2);
  window.destroy();
  await assert.rejects(cancelled, SecretCancelledError);
  const crashed = promptForSecret(sender, "key", save);
  window.webContents.emit("render-process-gone");
  await assert.rejects(crashed, SecretCancelledError);
  loadError = new Error("Failed to load");
  await assert.rejects(promptForSecret(sender, "key", save), /Could not load the secret dialog/);
  destroyed.mock.mockImplementation(() => true);
  await assert.rejects(promptForSecret(sender, "key", save), SecretCancelledError);
});

test("the masked prompt keeps the value masked while saving and allows retry", async t => {
  const { createRequire } = await import("node:module");
  const requireUI = createRequire(new URL("../packages/ui/package.json", import.meta.url));
  const { JSDOM } = requireUI("jsdom");
  const { readFile } = await import("node:fs/promises");
  const html = await readFile(new URL("../packages/mvc/src/secret-prompt.html", import.meta.url), "utf8");
  const { window } = new JSDOM(html, { url: "file:///prompt.html?key=%3Ctoken%3E" });
  const { document } = window;
  const previous = Object.getOwnPropertyDescriptors(globalThis);
  Object.assign(globalThis, { window, document, location: window.location });
  t.after(() => {
    for (const key of ["window", "document", "location"]) {
      if (previous[key]) Object.defineProperty(globalThis, key, previous[key]);
      else delete globalThis[key];
    }
    window.close();
  });
  const invoke = t.mock.fn();
  t.mock.module("electron", { exports: { ipcRenderer: { invoke } } });
  await import("../packages/mvc/src/secret-prompt.cjs");
  window.dispatchEvent(new window.Event("DOMContentLoaded"));
  const input = document.querySelector("input");
  const global = document.querySelector("#global");
  const form = document.querySelector("form");
  const error = document.querySelector('[role="alert"]');
  assert.equal(document.querySelector("bdi").textContent, "<token>");
  assert.equal(input.type, "password");
  assert.equal(global.checked, false);
  const submit = () => form.dispatchEvent(new window.Event("submit", { cancelable: true }));
  const escape = () => document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
  const close = t.mock.method(window, "close", () => {});
  document.querySelector('button[type="button"]').click();
  escape();
  document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Tab" }));
  assert.equal(close.mock.callCount(), 2);

  const failed = Promise.withResolvers();
  invoke.mock.mockImplementationOnce(() => failed.promise);
  input.value = "test value";
  submit();
  submit();
  escape();
  assert.equal(input.disabled, true);
  assert.equal(global.disabled, true);
  assert.equal(close.mock.callCount(), 2);
  assert.equal(invoke.mock.callCount(), 1);
  assert.deepEqual(invoke.mock.calls[0].arguments, ["desk-mvc:save-secret", "test value", false]);
  failed.reject(new Error("IPC unavailable"));
  await new Promise(setImmediate);
  assert.match(error.textContent, /Could not save/);
  assert.equal(input.disabled, false);
  assert.equal(global.disabled, false);
  assert.equal(document.activeElement, input);

  invoke.mock.mockImplementationOnce(async () => true);
  global.checked = true;
  submit();
  await new Promise(setImmediate);
  assert.equal(error.textContent, "");
  assert.equal(input.disabled, true);
  assert.equal(global.disabled, true);
  assert.deepEqual(invoke.mock.calls[1].arguments, ["desk-mvc:save-secret", "test value", true]);
  close.mock.restore();
});
