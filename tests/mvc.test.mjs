import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import { discoverControllers, registerDispatch } from "../packages/mvc/src/desktop.ts";
import { dispatch } from "../packages/mvc/src/dispatch.ts";
import { createViewResolver, requestJson } from "../packages/mvc/src/index.ts";
import { parseRoute } from "../packages/mvc/src/route.ts";
import { temporaryDirectory } from "./fixtures.mjs";

test("routes default to index and preserve query strings", () => {
  assert.deepEqual(parseRoute("/"), { controller: "index", action: "index", query: undefined });
  assert.deepEqual(parseRoute("posts"), { controller: "posts", action: "index", query: undefined });
  assert.deepEqual(parseRoute("//posts/edit/?name=a?b"), {
    controller: "posts", action: "edit", query: "name=a?b",
  });
  assert.equal(parseRoute("/posts/edit/extra"), undefined);
  const exists = name => ["screens/settings", "screens/servers", "api/chat"].includes(name);
  assert.deepEqual(parseRoute("/screens/settings?project=a", exists), {
    controller: "screens/settings", action: "index", query: "project=a",
  });
  assert.deepEqual(parseRoute("/api/chat/send", exists), {
    controller: "api/chat", action: "send", query: undefined,
  });
  assert.equal(parseRoute("/screens/settings/save/extra", exists), undefined);
});

test("view resolution uses controller and action filenames", () => {
  const home = () => null;
  const edit = () => null;
  const settings = () => null;
  const serverEdit = () => null;
  const resolve = createViewResolver({ "/app/index/index.tsx": home, "/app/posts/edit.tsx": edit,
    "/app/controllers/screens/settings/index.tsx": settings,
    "/app/controllers/screens/servers/edit.tsx": serverEdit });
  assert.equal(resolve("/"), home);
  assert.equal(resolve("/posts/edit?id=1"), edit);
  assert.equal(resolve("/posts"), undefined);
  assert.equal(resolve("/posts/edit/extra"), undefined);
  assert.equal(resolve("/screens/settings?project=a"), settings);
  assert.equal(resolve("/screens/servers/edit"), serverEdit);
  assert.equal(resolve("/screens/servers"), undefined);
});

test("dispatch awaits each action, creates fresh controllers, and streams views", async () => {
  const body = { title: "Draft" };
  class Index {
    revision = 0;

    async indexAction(req, res) {
      assert.equal(req.body, body);
      assert.equal(Object.getPrototypeOf(req.params), null);
      assert.ok(Object.isFrozen(req.params));
      assert.deepEqual({ ...req.params }, { name: "A B", id: "2" });
      res.send({ revision: ++this.revision });
      await Promise.resolve();
      res.send({ revision: ++this.revision });
    }
  }

  for (let call = 0; call < 2; call++) {
    const results = [];
    assert.equal(await dispatch({ index: Index }, "/?name=A+B&id=1&id=2", body,
      result => results.push(result)), true);
    assert.deepEqual(results, [
      { kind: "view", props: { revision: 1 } },
      { kind: "view", props: { revision: 2 } },
    ]);
  }
});

test("dispatch ignores missing routes and actions outside the controller prototype", async () => {
  class Parent {
    inheritedAction() {}
  }
  class Index extends Parent {
    instanceAction = () => {};

    get getterAction() {
      assert.fail("Action getters must not be evaluated");
    }

    helper() {
      assert.fail("Methods without the action suffix must not run");
    }
  }

  const controllers = Object.assign(Object.create({ other: Index }), { index: Index });
  for (const route of ["/missing", "/other", "/index/inherited", "/index/instance",
    "/index/getter", "/index/helper", "/index/index/extra"]) {
    assert.equal(await dispatch(controllers, route, undefined, assert.fail), false, route);
  }
});

test("JSON responses are serialized before being sent", async () => {
  const payload = { nested: [{ count: 1 }], omitted: undefined };
  class Index {
    indexAction(_req, res) {
      res.json(payload);
      payload.nested[0].count = 2;
    }
  }
  const results = [];
  await dispatch({ index: Index }, "/", undefined, result => results.push(result));
  assert.deepEqual(results, [{ kind: "json", data: { nested: [{ count: 1 }] } }]);
});

test("dispatch rejects mixed or repeated JSON responses and propagates action errors", async () => {
  const failure = new Error("Action failed");
  class Index {
    viewThenJsonAction(_req, res) {
      res.send({});
      res.json(null);
    }

    jsonThenViewAction(_req, res) {
      res.json(null);
      res.send({});
    }

    jsonTwiceAction(_req, res) {
      res.json(null);
      res.json(null);
    }

    async failureAction() {
      throw failure;
    }
  }
  for (const [action, message] of [
    ["viewThenJson", /only response/],
    ["jsonThenView", /already sent/],
    ["jsonTwice", /only response/],
  ]) {
    const sent = [];
    await assert.rejects(dispatch({ index: Index }, `/index/${action}`, undefined,
      result => sent.push(result)), message);
    assert.equal(sent.length, 1);
  }
  await assert.rejects(dispatch({ index: Index }, "/index/failure", undefined, assert.fail), failure);
});

test("requestJson forwards inputs and requires a JSON result", async (t) => {
  let response = { kind: "json", data: null };
  const body = { id: 42 };
  const invoke = t.mock.fn(async () => response);
  globalThis.window = { deskMVC: { dispatch: invoke } };
  t.after(() => delete globalThis.window);

  assert.equal(await requestJson("/posts/save", body), null);
  assert.deepEqual(invoke.mock.calls[0].arguments, ["/posts/save", body]);
  for (response of [undefined, { kind: "view", props: {} }]) {
    await assert.rejects(requestJson("/posts/save"), /Expected a JSON response from \/posts\/save/);
  }
});

test("discoverControllers loads only matching controller files", async (t) => {
  const root = await temporaryDirectory(t);
  const directory = join(root, "app", "controllers", "posts");
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "posts.controller.ts"), "export default class Posts {}");
  await writeFile(join(directory, "ignored.controller.ts"), "throw new Error('must not import');");
  const nested = join(root, "app", "controllers", "screens", "posts");
  await mkdir(nested, { recursive: true });
  await writeFile(join(nested, "posts.controller.ts"), `export default class ScreenPosts {
    indexAction(_req, res) { res.send({ title: "Posts screen" }); }
    saveAction(req, res) { res.json(req.body); }
  }`);
  const controllers = await discoverControllers(root);
  assert.deepEqual(Object.keys(controllers).sort(), ["posts", "screens/posts"]);
  assert.equal(controllers.posts.name, "Posts");
  assert.equal(controllers["screens/posts"].name, "ScreenPosts");
  const results = [];
  await dispatch(controllers, "/screens/posts", undefined, result => results.push(result));
  await dispatch(controllers, "/screens/posts/save", { id: 4 }, result => results.push(result));
  assert.deepEqual(results, [
    { kind: "view", props: { title: "Posts screen" } },
    { kind: "json", data: { id: 4 } },
  ]);
});

test("discoverControllers rejects invalid default exports", async (t) => {
  const root = await temporaryDirectory(t);
  const directory = join(root, "app", "controllers", "posts");
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "posts.controller.ts"), "export default () => ({});");
  await assert.rejects(discoverControllers(root), /Expected a default-exported controller class/);
});

test("IPC dispatch correlates view revisions and returns the latest response", async (t) => {
  const renderer = join(await temporaryDirectory(t), "index.html");
  const ipc = { handle: t.mock.fn() };
  class Index {
    indexAction(_req, res) {
      res.send({ title: "Loading" });
      res.send({ title: "Ready" });
    }

    jsonAction(req, res) {
      res.json(req.body);
    }

    emptyAction() {}
  }
  registerDispatch(ipc, renderer, { index: Index });
  const [channel, handler] = ipc.handle.mock.calls[0].arguments;
  assert.equal(channel, "desk-mvc:dispatch");
  const frame = { url: pathToFileURL(renderer).href + "#route", send: t.mock.fn() };
  const event = { senderFrame: frame };
  const result = await handler(event, 42, "/");
  assert.deepEqual(result, { revision: 2, result: { kind: "view", props: { title: "Ready" } } });
  assert.deepEqual(frame.send.mock.calls.map(call => call.arguments), [
    ["desk-mvc:props", 42, { revision: 1, result: { kind: "view", props: { title: "Loading" } } }],
    ["desk-mvc:props", 42, result],
  ]);

  frame.send.mock.resetCalls();
  assert.deepEqual(await handler(event, 43, "/index/json", { ok: true }), {
    revision: 1, result: { kind: "json", data: { ok: true } },
  });
  frame.detached = true;
  assert.deepEqual(await handler(event, 44, "/"), result);
  assert.equal(frame.send.mock.callCount(), 0);
  assert.equal(await handler(event, 45, "/missing"), undefined);
  await assert.rejects(handler(event, 46, "/index/empty"), /did not send a response/);
  await assert.rejects(handler(event, 47, null), /Expected a route/);

  for (const senderFrame of [null, { ...frame, parent: {} }, { ...frame, url: "about:blank" }]) {
    await assert.rejects(handler({ senderFrame }, 48, "/"), /Unrecognized DeskMVC renderer/);
  }
});
