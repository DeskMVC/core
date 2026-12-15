import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";
import { createState } from "../packages/state/src/index.ts";

test("mountApp tracks navigation, drops stale responses, and disposes its root", async (t) => {
  const root = { render: t.mock.fn(), unmount: t.mock.fn() };
  const createRoot = t.mock.fn(() => root);
  t.mock.module("react-dom/client", { exports: { createRoot } });
  const { mountApp, navigate } = await import("../packages/mvc/src/index.ts");

  const View = () => null;
  const pending = new Map();
  const dispatch = t.mock.fn((path, _body, onData) => {
    const response = Promise.withResolvers();
    pending.set(path, { ...response, onData });
    return response.promise;
  });
  const container = { ownerDocument: { defaultView: { deskMVC: { dispatch } } } };
  const render = t.mock.fn(() => null);
  const current = () => render.mock.calls.at(-1).arguments[0];
  const report = t.mock.method(console, "error", () => {});
  const dispose = mountApp(container, {
    state: createState(),
    initialPlatform: {},
    resolveView: path => path === "/missing" ? undefined : View,
    render,
  });
  assert.deepEqual(createRoot.mock.calls[0].arguments, [container]);
  assert.deepEqual(current(), { path: "/", status: "loading" });
  navigate("/next");
  assert.deepEqual(current(), { path: "/next", status: "loading" });
  pending.get("/").onData({ title: "Stale" });
  pending.get("/").reject(new Error("Stale failure"));
  await Promise.resolve();
  assert.deepEqual(current(), { path: "/next", status: "loading" });
  assert.equal(report.mock.callCount(), 0);

  const props = { title: "Current" };
  pending.get("/next").onData(props);
  pending.get("/next").resolve({ kind: "view", props });
  await Promise.resolve();
  assert.equal(current().status, "ready");
  assert.equal(current().view.props.children.type, View);
  assert.deepEqual(current().view.props.children.props, props);

  navigate("/missing");
  assert.deepEqual(current(), { path: "/missing", status: "not-found" });
  assert.equal(pending.has("/missing"), false);
  navigate("/no-response");
  pending.get("/no-response").resolve(undefined);
  await Promise.resolve();
  assert.deepEqual(current(), { path: "/no-response", status: "not-found" });
  navigate("/failure");
  pending.get("/failure").reject(new Error("Current failure"));
  await Promise.resolve();
  assert.deepEqual(current(), { path: "/failure", status: "error" });
  assert.equal(report.mock.callCount(), 1);

  navigate("/pending");
  dispose();
  const renders = root.render.mock.callCount();
  pending.get("/pending").onData({});
  pending.get("/pending").resolve(undefined);
  await Promise.resolve();
  navigate("/after-dispose");
  assert.equal(root.unmount.mock.callCount(), 1);
  assert.equal(root.render.mock.callCount(), renders);
  assert.equal(pending.has("/after-dispose"), false);
});

test("preload routes concurrent responses and cleans up listeners after failure", async (t) => {
  const ipcRenderer = new EventEmitter();
  const requests = [];
  ipcRenderer.invoke = (channel, id, route, body) => {
    const response = Promise.withResolvers();
    requests.push({ channel, id, route, body, ...response });
    return response.promise;
  };
  const contextBridge = { exposeInMainWorld: t.mock.fn() };
  t.mock.module("electron", { exports: { contextBridge, ipcRenderer } });
  await import("../packages/mvc/src/preload.cjs");

  const [name, api] = contextBridge.exposeInMainWorld.mock.calls[0].arguments;
  assert.equal(name, "deskMVC");
  const received = [];
  const first = api.dispatch("/first", { id: 1 }, props => received.push(props.title));
  const second = api.dispatch("/second", undefined, assert.fail);
  const [one, two] = requests;
  assert.equal(one.channel, "desk-mvc:dispatch");
  assert.equal(one.route, "/first");
  assert.deepEqual(one.body, { id: 1 });
  assert.notEqual(one.id, two.id);

  const update = (revision, title) => ({ revision, result: { kind: "view", props: { title } } });
  const send = message => ipcRenderer.emit("desk-mvc:props", {}, one.id, message);
  send(update(2, "first delivery"));
  send(update(1, "out of order"));
  one.resolve(update(2, "duplicate"));
  assert.deepEqual(await first, update(2, "duplicate").result);
  assert.deepEqual(received, ["first delivery"]);
  assert.equal(ipcRenderer.listenerCount("desk-mvc:props"), 1);

  two.reject(new Error("IPC failed"));
  await assert.rejects(second, /IPC failed/);
  assert.equal(ipcRenderer.listenerCount("desk-mvc:props"), 0);

  const fallback = api.dispatch("/fallback", undefined, props => received.push(props.title));
  requests.at(-1).resolve(update(1, "final response"));
  await fallback;
  assert.deepEqual(received, ["first delivery", "final response"]);

  const json = api.dispatch("/json");
  assert.equal(ipcRenderer.listenerCount("desk-mvc:props"), 0);
  const result = { kind: "json", data: [1, 2] };
  requests.at(-1).resolve({ revision: 1, result });
  assert.deepEqual(await json, result);
});
