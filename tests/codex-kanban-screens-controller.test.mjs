import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { discoverControllers } from "../packages/mvc/src/desktop.ts";
import { dispatch } from "../packages/mvc/src/dispatch.ts";

test("Nested screens and API controllers are discovered with their own routes", async t => {
  const root = new URL("../examples/codex-kanban/", import.meta.url);
  const controller = new URL("app/controllers/screens/servers/servers.controller.ts", root);
  const project = { id: "my-calendar", name: "Calendar", sourceDirectory: "app" };
  const skills = { Backlog: "Review issues", Dev: "Implement", Testing: "Verify", Done: "Release" };
  const servers = [{ id: "web", name: "App", url: "http://127.0.0.1:5312/", status: "Running" }];
  const calls = [];
  t.mock.module(new URL("app/models/projects.ts", root), { exports: { Projects: {
    getProjects: async () => ({ state: () => ({ selectedId: project.id, projects: [project] }) }),
    getManager: async id => {
      assert.equal(id, project.id);
      return {
        project,
        boardState: () => ({ skills }),
        async dispatch(command, body) { calls.push([command, body]); return { skills }; },
        servers: {
          state: () => servers,
          async save(body) { calls.push(["save", body]); return servers; },
          async control(action, id) { calls.push(["control", action, id]); return servers; },
          link(id, path) { calls.push(["link", id, path]); return `http://127.0.0.1:5312${path}`; },
        },
      };
    },
  } } });
  t.mock.module(import.meta.resolve("electron", controller.href), { exports: {
    shell: { async openExternal(url) { calls.push(["open", url]); } },
  } });
  const controllers = await discoverControllers(fileURLToPath(root));
  assert.ok(controllers["screens/settings"]);
  assert.ok(controllers["screens/servers"]);
  assert.ok(controllers["api/chat"]);
  assert.ok(controllers["api/projects"]);
  assert.equal(controllers.screens, undefined);
  assert.equal(controllers.settings, undefined);
  assert.equal(controllers.servers, undefined);
  async function request(action, body, query = "") {
    let reply;
    const route = `/screens/${action}?project=${project.id}${query}`;
    assert.equal(await dispatch(controllers, route, body, result => { reply = result; }), true);
    return reply;
  }
  const settings = await request("settings", undefined, "&from=planner");
  assert.equal(settings.kind, "view");
  assert.deepEqual(settings.props.skills, skills);
  assert.equal(settings.props.returnPage, "planner");
  const screen = await request("servers", undefined, "&from=testing");
  assert.deepEqual(screen, { kind: "view", props: { project, initial: servers, returnPage: "testing" } });
  assert.equal((await request("settings", undefined, "&from=invalid")).props.returnPage, "workflow");
  assert.deepEqual(await request("servers/state"), { kind: "json", data: servers });
  await request("settings/save", { stage: "Dev", skill: "Develop carefully" });
  await request("servers/save", { id: "web", name: "App" });
  await request("servers/control", { action: "stop", id: "web" });
  await request("servers/open", { serverId: "web", path: "/history" });
  let projects;
  assert.equal(await dispatch(controllers, "/api/projects/state", undefined, result => { projects = result; }), true);
  assert.deepEqual(projects, { kind: "json", data: { selectedId: project.id, projects: [project] } });
  assert.deepEqual(calls, [
    ["skill", { stage: "Dev", skill: "Develop carefully" }],
    ["save", { id: "web", name: "App" }],
    ["control", "stop", "web"],
    ["link", "web", "/history"],
    ["open", "http://127.0.0.1:5312/history"],
  ]);
});
