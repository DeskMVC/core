import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { setTimeout as delay } from "node:timers/promises";
import { Manager } from "../examples/codex-kanban/app/models/manager.ts";

async function installCodex(t, root, source) {
  const executable = join(root, "codex");
  const previousExecutable = process.env.DESKMVC_CODEX_BIN;
  process.env.DESKMVC_CODEX_BIN = executable;
  t.after(async () => {
    if (previousExecutable === undefined) delete process.env.DESKMVC_CODEX_BIN;
    else process.env.DESKMVC_CODEX_BIN = previousExecutable;
    await rm(root, { recursive: true, force: true });
  });
  await writeFile(executable, source, { mode: 0o700 });
}

async function listenOnPort(port = 0) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });
  return server;
}

async function closeListener(server) {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
}

test("Play after reset starts the first Backlog card and continues when Dev is empty", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-play-"));
  await installCodex(t, root, `#!/usr/bin/env node
    import { writeFile } from "node:fs/promises";
    const args = process.argv.slice(2);
    let prompt = "";
    for await (const chunk of process.stdin) prompt += chunk;
    if (prompt.startsWith("Implement")) {
      const issue = JSON.parse(prompt.split("Selected card:\\n\\n")[1]);
      console.log(JSON.stringify({ type: "item.started", item: {
        id: "step", type: "command_execution", status: "in_progress", command: "Develop " + issue.id,
      } }));
      await new Promise(resolve => setTimeout(resolve, 150));
      await writeFile(args[args.indexOf("--output-last-message") + 1],
        JSON.stringify({ completed: true, summary: "Implemented and verified", question: null }));
    } else if (prompt.startsWith("Write a manual QA checklist")) {
      console.log(JSON.stringify({ steps: [
        { action: "Perform the first check", expected: "It passes" },
        { action: "Perform the second check", expected: "It passes" },
      ] }));
    } else {
      process.exitCode = 1;
    }
  `);

  const manager = await Manager.open(root);
  await manager.dispatch("reset", {});
  assert.equal(manager.boardState().playing, false);
  assert.ok(manager.boardState().issues.every(card => card.stage === "Backlog"));

  const started = await manager.dispatch("playback", { playing: true });
  assert.deepEqual(started.development, [{ id: "KB-1", stopping: false }]);
  assert.equal(started.issues[0].stage, "Dev");
  assert.deepEqual(started.devQueue, ["KB-1", "KB-2", "KB-3"]);
  assert.equal(started.issues.filter(card => card.stage === "Dev").length, 3);
  assert.deepEqual(manager.chatState().threads["KB-2"].messages, []);
  assert.deepEqual(manager.chatState().threads["KB-1"].messages, [{ role: "codex", text: "Started KB-1 · Mark tasks complete", issueId: "KB-1" }]);
  const activityDeadline = Date.now() + 5_000;
  while (!manager.chatState().activity.length && Date.now() < activityDeadline) await delay(10);
  assert.equal(manager.chatState().activity[0]?.detail, "Develop KB-1");
  const read = id => manager.boardState().issues.find(card => card.id === id);
  const deadline = Date.now() + 5_000;
  while (!manager.chatState().threads["KB-2"].messages.some(message => message.text.startsWith("Started")) && Date.now() < deadline) await delay(20);
  assert.equal(read("KB-1").stage, "Testing");
  assert.notEqual(read("KB-2").stage, "Backlog");
  assert.equal(manager.chatState().threads["KB-2"].messages.filter(message => message.text === "Started KB-2 · Remove a task").length, 1);
  assert.ok(manager.chatState().activity.every(step => step.detail !== "Develop KB-1"));

  await manager.dispatch("stop", {});
  while ((manager.boardState().development.length || manager.boardState().testing.length) && Date.now() < deadline) await delay(20);
  assert.deepEqual(manager.boardState().development, []);
  assert.deepEqual(manager.chatState().activity, []);
  assert.equal(read("KB-1").testScript?.length, 2);
  assert.equal(manager.boardState().playing, false);
});

test("Kanban migrates legacy agent skills and persists the board view in settings.json", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-settings-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const boardFile = join(root, "board.json");
  const settingsFile = join(root, "settings.json");
  await writeFile(boardFile, JSON.stringify({
    issues: [{ id: "KB-1", title: "Released task", details: "", stage: "Production" }],
    skills: { Backlog: "Keep existing backlog instructions", Production: "Keep existing Done instructions" },
  }));

  await writeFile(settingsFile, JSON.stringify({ devConcurrency: 3 }));
  const manager = await Manager.open(root);
  assert.equal(manager.boardState().issues[0].stage, "Done");
  assert.equal(manager.boardState().skills.Done, "Keep existing Done instructions");
  await manager.dispatch("skill", { stage: "Testing", skill: "Check the user-visible result" });
  await manager.dispatch("view", { view: "testing" });

  const settings = JSON.parse(await readFile(settingsFile, "utf8"));
  assert.equal(settings.view, "testing");
  assert.equal("devConcurrency" in settings, false);
  assert.equal(settings.skills.Backlog, "Keep existing backlog instructions");
  assert.equal(settings.skills.Testing, "Check the user-visible result");
  assert.deepEqual(Object.keys(JSON.parse(await readFile(boardFile, "utf8"))), ["issues", "features"]);
  assert.equal((await Manager.open(root)).boardState().view, "testing");

  await manager.dispatch("reset", {});
  const resetSettings = JSON.parse(await readFile(settingsFile, "utf8"));
  assert.equal(resetSettings.view, "workflow");
  assert.equal("devConcurrency" in resetSettings, false);
  assert.notEqual(resetSettings.skills.Testing, "Check the user-visible result");
});

test("A blocked Dev card keeps its question while the next issue runs, then resumes with the answer", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-blocked-"));
  await installCodex(t, root, `#!/usr/bin/env node
    import { stat, writeFile } from "node:fs/promises";
    import { dirname, join } from "node:path";
    const args = process.argv.slice(2);
    let prompt = "";
    for await (const chunk of process.stdin) prompt += chunk;
    if (prompt.startsWith("Write a manual QA checklist")) {
      console.log(JSON.stringify({ steps: [
        { action: "Perform the first check", expected: "It passes" },
        { action: "Perform the second check", expected: "It passes" },
      ] }));
    } else if (prompt.startsWith("Implement")) {
      const issue = JSON.parse(prompt.split("Selected card:\\n\\n")[1]);
      if (issue.id === "KB-2") {
        for (let attempt = 0; attempt < 300; attempt++) {
          if (await stat(join(dirname(process.argv[1]), "continue")).catch(() => undefined)) break;
          await new Promise(resolve => setTimeout(resolve, 20));
        }
        await stat(join(dirname(process.argv[1]), "continue"));
      }
      if (issue.id === "KB-1" && issue.clarificationAnswers?.length &&
        issue.clarificationAnswers.at(-1).answer !== "Completed items stay visible.") process.exit(1);
      const question = issue.id === "KB-1" && !issue.clarificationAnswers?.length ? "Should completed items stay visible?" : null;
      const result = { completed: !question, summary: question ? "Waiting for a decision" : "Verified", question };
      await writeFile(args[args.indexOf("--output-last-message") + 1], JSON.stringify(result));
    } else {
      process.exitCode = 1;
    }
  `);

  const manager = await Manager.open(root);
  const card = id => manager.boardState().issues.find(issue => issue.id === id);
  async function waitFor(condition) {
    for (let i = 0; i < 250 && !condition(); i++) await delay(20);
    assert.ok(condition(), "Timed out waiting for board state");
  }

  await manager.dispatch("issue", { ...card("KB-1"), blocksDevelopment: true });
  await manager.dispatch("playback", { playing: true });
  await waitFor(() => manager.boardState().development[0]?.id === "KB-2");
  const question = card("KB-1").clarification;
  assert.equal(card("KB-1").stage, "Dev");
  assert.deepEqual(manager.boardState().devQueue, ["KB-2", "KB-3", "KB-5"]);
  assert.equal(card("KB-4").stage, "Backlog");
  assert.deepEqual(manager.boardState().blockers["KB-4"], ["KB-1"]);
  assert.equal(question.question, "Should completed items stay visible?");
  assert.ok(manager.chatState().threads["KB-1"].messages.some(message => message.clarification?.questionId === question.id));
  const reopened = await Manager.open(root);
  assert.equal(reopened.boardState().issues[0].clarification.id, question.id);
  assert.equal(reopened.chatState().threads["KB-1"].messages.find(message => message.clarification)?.clarification.issueId, "KB-1");

  await assert.rejects(manager.answerChat("KB-1", "old", "Ignore this"), /no longer waiting/);
  await manager.answerChat("KB-1", question.id, "Completed items stay visible.");
  assert.equal(card("KB-1").clarification, undefined);
  assert.equal(manager.boardState().development[0]?.id, "KB-2");
  await writeFile(join(root, "continue"), "");
  await waitFor(() => card("KB-1").stage === "Testing");
  assert.deepEqual(card("KB-1").clarificationAnswers, [{
    question: question.question, answer: "Completed items stay visible.",
  }]);
  await manager.dispatch("stop", {});
  await waitFor(() => !manager.boardState().development.length && !manager.boardState().testing.length);
});

test("Queued Dev runs execute one at a time against updated source", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-serial-"));
  await installCodex(t, root, `#!/usr/bin/env node
    import { appendFile, readFile, writeFile } from "node:fs/promises";
    import { dirname, join } from "node:path";
    let prompt = "";
    for await (const chunk of process.stdin) prompt += chunk;
    if (prompt.startsWith("Write a manual QA checklist")) {
      console.log(JSON.stringify({ steps: [
        { action: "Perform the first check", expected: "It passes" },
        { action: "Perform the second check", expected: "It passes" },
      ] }));
    } else if (prompt.startsWith("Implement")) {
      const issue = JSON.parse(prompt.split("Selected card:\\n\\n")[1]);
      const root = dirname(process.argv[1]);
      await appendFile(join(root, issue.id + ".runs"), process.cwd() + "\\n");
      const original = await readFile("main.jsx", "utf8");
      for (let attempt = 0; attempt < 300; attempt++) {
        if (await readFile(join(root, "proceed"), "utf8").catch(() => undefined) !== undefined) break;
        await new Promise(resolve => setTimeout(resolve, 15));
      }
      if (issue.id === "KB-2" && !original.includes("// KB-1")) {
        for (let attempt = 0; attempt < 300; attempt++) {
          if ((await readFile(join(root, "task-list/main.jsx"), "utf8")).includes("// KB-1")) break;
          await new Promise(resolve => setTimeout(resolve, 15));
        }
      }
      await appendFile("main.jsx", "\\n// " + issue.id + "\\n");
      const args = process.argv.slice(2);
      await writeFile(args[args.indexOf("--output-last-message") + 1], JSON.stringify({
        completed: true, summary: "Verified", question: null,
      }));
    }
  `);

  const manager = await Manager.open(root);
  for (const card of manager.boardState().issues.slice(2)) {
    await manager.dispatch("issue", { ...card, stage: "Done" });
  }
  const state = await manager.dispatch("playback", { playing: true });
  assert.deepEqual(state.devQueue, ["KB-1", "KB-2"]);
  assert.deepEqual(state.development.map(run => run.id), ["KB-1"]);
  await assert.rejects(readFile(join(root, "KB-2.runs")), { code: "ENOENT" });
  assert.doesNotMatch(await readFile(join(root, "task-list/main.jsx"), "utf8"), /\/\/ KB-/);
  await writeFile(join(root, "proceed"), "");

  const deadline = Date.now() + 6_000;
  while ((manager.boardState().development.length || manager.boardState().testing.length) && Date.now() < deadline) {
    await delay(20);
  }
  const counts = await Promise.all(["KB-1", "KB-2"].map(async id =>
    (await readFile(join(root, id + ".runs"), "utf8")).trim().split("\n")));
  assert.equal(counts[0].length, 1);
  assert.equal(counts[1].length, 1);
  assert.equal(new Set(counts.flat()).size, 2);
  assert.deepEqual(manager.boardState().issues.slice(0, 2).map(card => card.stage), ["Testing", "Testing"]);
  assert.match(await readFile(join(root, "task-list/main.jsx"), "utf8"), /\/\/ KB-1\s+\/\/ KB-2/);
});

test("Feature drafts add to Backlog idempotently and the feature completes when its issues are Done", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-planner-"));
  await installCodex(t, root, `#!/usr/bin/env node
    let prompt = "";
    for await (const chunk of process.stdin) prompt += chunk;
    if (!prompt.includes("Let people archive tasks")) process.exit(1);
    console.log(JSON.stringify({
      title: "Archive tasks",
      issues: [
        { title: "Archive a task", details: "An archive action moves the task out of the active list.", dependsOn: [], dependsOnIssues: [], blocksDevelopment: false },
        { title: "List archived tasks", details: "Archived tasks appear in their own list.", dependsOn: [], dependsOnIssues: [], blocksDevelopment: false },
      ],
    }));
  `);

  const manager = await Manager.open(root);
  const plan = await manager.generateFeature("Let people archive tasks.");
  const feature = plan.features.find(item => item.id === plan.selectedId);
  assert.equal(feature.title, "Archive tasks");
  assert.equal(feature.status, "Draft");
  assert.equal(manager.boardState().issues.length, 5);

  const first = await manager.addPlannedIssues(feature.id, feature.drafts[0].id);
  assert.equal(first.features[0].drafts[0].stage, "Backlog");
  assert.equal(first.features[0].drafts[1].stage, null);
  await manager.addPlannedIssues(feature.id, feature.drafts[0].id);
  assert.equal(manager.boardState().issues.length, 6);
  const added = await manager.addPlannedIssues(feature.id, undefined);
  assert.equal(manager.boardState().issues.length, 7);
  assert.deepEqual(added.features[0].drafts.map(draft => draft.stage), ["Backlog", "Backlog"]);

  const [one, two] = manager.boardState().issues.slice(-2);
  await manager.dispatch("issue", { ...one, stage: "Done" });
  assert.equal(manager.plannerState().features[0].status, "In progress");
  await manager.dispatch("issue", { ...two, stage: "Done" });
  assert.equal((await Manager.open(root)).plannerState().features[0].status, "Done");
  await manager.dispatch("reset", {});
  assert.deepEqual(manager.plannerState().features, []);
});

test("Board and issue conversations stay separate across restart and clear on reset", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-threads-"));
  await installCodex(t, root, `#!/usr/bin/env node
    let prompt = "";
    for await (const chunk of process.stdin) prompt += chunk;
    const context = JSON.parse(prompt.trim().split("\\n\\n").at(-1));
    console.log(JSON.stringify({ reply: "Reply for " + (context.focusedIssueId ?? "board"), actions: [] }));
  `);
  const manager = await Manager.open(root);
  await manager.sendChat("What is on the board?");
  await manager.sendChat("What about this issue?", "KB-1");
  await manager.sendChat("A different issue", "KB-2");
  for (let i = 0; i < 250 && manager.chatState().busy; i++) await delay(20);
  assert.equal(manager.chatState().busy, false);

  const reopened = await Manager.open(root);
  assert.deepEqual(reopened.chatState().messages.map(message => message.text), ["What is on the board?", "Reply for board"]);
  assert.deepEqual(reopened.issueThread("KB-1").messages.map(message => message.text), ["What about this issue?", "Reply for KB-1"]);
  assert.deepEqual(reopened.issueThread("KB-2").messages.map(message => message.text), ["A different issue", "Reply for KB-2"]);
  await reopened.dispatch("reset", {});
  const reset = await Manager.open(root);
  assert.deepEqual(reset.chatState().messages, []);
  assert.deepEqual(reset.issueThread("KB-1").messages, []);
});

test("Planned foundations release the waiting Dev queue when implementation reaches Testing", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-dependencies-"));
  await installCodex(t, root, `#!/usr/bin/env node
    import { writeFile } from "node:fs/promises";
    let prompt = "";
    for await (const chunk of process.stdin) prompt += chunk;
    if (prompt.startsWith("Plan a feature")) {
      console.log(JSON.stringify({ title: "React foundation", issues: [
        { title: "Create the React base app", details: "Render the starter screen.", dependsOn: [], dependsOnIssues: [], blocksDevelopment: true },
        { title: "Add a task page", details: "The route renders the task page.", dependsOn: [1], dependsOnIssues: [], blocksDevelopment: false },
      ] }));
    } else if (prompt.startsWith("Write a manual QA checklist")) {
      console.log(JSON.stringify({ steps: [
        { action: "Load the app", expected: "The app opens" },
        { action: "Read the header", expected: "The starter heading appears" },
      ] }));
    } else {
      if (!prompt.includes("Create the React base app")) await new Promise(resolve => setTimeout(resolve, 5000));
      const args = process.argv.slice(2);
      await writeFile(args[args.indexOf("--output-last-message") + 1], JSON.stringify({ completed: true, summary: "Verified", question: null }));
    }
  `);
  const manager = await Manager.open(root);
  const generated = await manager.generateFeature("Create the React base app before adding the task page.");
  const plan = generated.features[0];
  const { features } = await manager.addPlannedIssues(plan.id, plan.drafts[1].id);
  const [base, page] = features[0].drafts;
  assert.ok(base.issueId);
  assert.ok(page.issueId);
  assert.deepEqual(manager.boardState().blockers[page.issueId], [base.issueId]);
  assert.deepEqual(manager.boardState().blockers["KB-1"], [base.issueId]);

  for (const card of manager.boardState().issues.filter(issue => ["KB-2", "KB-3", "KB-4", "KB-5"].includes(issue.id))) {
    await manager.dispatch("issue", { ...card, stage: "Done" });
  }
  const running = await manager.dispatch("playback", { playing: true });
  assert.deepEqual(running.development.map(run => run.id), [base.issueId]);
  const read = id => manager.boardState().issues.find(issue => issue.id === id);
  for (let i = 0; i < 250 && (!read(base.issueId).testScript || read(page.issueId).stage === "Backlog"); i++) {
    await delay(20);
  }
  assert.equal(read(base.issueId).stage, "Testing");
  assert.deepEqual(manager.boardState().development.map(run => run.id), ["KB-1"]);
  assert.deepEqual(manager.boardState().devQueue, ["KB-1", page.issueId]);
  assert.equal(read(page.issueId).stage, "Dev");
  assert.equal(manager.boardState().blockers[page.issueId], undefined);
  assert.equal(read(base.issueId).testChecks, undefined);
  await manager.dispatch("stop", {});
  for (let i = 0; i < 250 && manager.boardState().development.length; i++) await delay(20);
  assert.equal(manager.boardState().development.length, 0);
});

test("Projects migrate the demo, keep separate data and preserve the selection across restart", async t => {
  const { Projects } = await import("../examples/codex-kanban/app/models/projects.ts");
  const { mkdir, stat } = await import("node:fs/promises");
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-projects-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const legacyRoot = join(root, "data");
  const legacy = await Manager.open(legacyRoot);
  await legacy.dispatch("skill", { stage: "Dev", skill: "Original demo skill" });
  await writeFile(join(legacyRoot, "task-list/main.jsx"), "// Existing demo source");
  await writeFile(join(legacyRoot, "chat.jsonl"), JSON.stringify({ role: "user", text: "Existing demo chat" }) + "\n");

  const projectsRoot = join(root, "projects");
  await mkdir(projectsRoot);
  const projects = await Projects.open(projectsRoot, root);
  assert.equal(projects.state().selectedId, "demo-tasks");
  await assert.rejects(stat(legacyRoot), { code: "ENOENT" });
  const demo = await projects.manager();
  const suffix = join("demo-tasks", "task-list/main.jsx");
  assert.equal(await readFile(join(projectsRoot, suffix), "utf8"), "// Existing demo source");
  assert.equal(demo.boardState().skills.Dev, "Original demo skill");
  assert.deepEqual(demo.chatState().messages.map(message => message.text), ["Existing demo chat"]);

  const created = await projects.create("My calendar");
  assert.equal(created.selectedId, "my-calendar");
  const calendar = await projects.manager();
  assert.equal(calendar.project.sourceDirectory, "app");
  assert.deepEqual(calendar.boardState().issues, []);
  assert.deepEqual(calendar.chatState().messages, []);
  assert.equal((await stat(join(projectsRoot, "my-calendar/app"))).isDirectory(), true);
  await calendar.dispatch("issue", {
    title: "Create a calendar app", details: "", stage: "Backlog",
  });
  assert.equal(calendar.boardState().issues[0].id, "KB-1");
  assert.equal(demo.boardState().issues[0].title, "Mark tasks complete");

  const reopened = await Projects.open(projectsRoot, root);
  assert.equal(reopened.state().selectedId, "my-calendar");
  assert.equal((await reopened.manager()).boardState().issues[0].title, "Create a calendar app");
  await reopened.select("demo-tasks");
  assert.equal((await reopened.manager()).chatState().messages[0].text, "Existing demo chat");
  await reopened.select("my-calendar");
  await (await reopened.manager()).dispatch("reset", {});
  assert.deepEqual((await reopened.manager()).boardState().issues, []);
  assert.equal(await readFile(join(projectsRoot, suffix), "utf8"), "// Existing demo source");
  await assert.rejects(reopened.select("../demo-tasks"), /Project not found/);
});

test("Project servers persist relative configuration, logs and independent lifecycle", async t => {
  const { openServers, devServerPresets } = await import("../packages/plugins/devserver/src/index.ts");
  const { mkdir, realpath } = await import("node:fs/promises");
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-servers-"));
  const first = join(root, "first");
  const second = join(root, "second");
  await mkdir(join(first, "task-list"), { recursive: true });
  await mkdir(join(second, "app"), { recursive: true });
  const preset = devServerPresets.find(preset => preset.id === "vite");
  const configFor = (directory, port) => ({ id: "web", name: "App", directory, command: preset.command, args: preset.args, port });
  const listener = await listenOnPort();
  const port = listener.address().port;
  await closeListener(listener);
  const servers = await openServers(first, { defaults: [configFor("task-list", port)] });
  const other = await openServers(second, { defaults: [configFor("app", 5174)] });
  t.after(async () => {
    await servers.stopAll();
    await other.stopAll();
    await rm(root, { recursive: true, force: true });
  });
  assert.equal(other.references()[0].url, "http://127.0.0.1:5174/");
  assert.equal(servers.link("web", "/history?view=all"), `http://127.0.0.1:${port}/history?view=all`);
  assert.throws(() => servers.link("web", "//example.com"), /relative URL/);
  const config = { id: "web", name: "Test", directory: "task-list", port, command: process.execPath,
    args: ["-e", "console.log(process.cwd(), process.argv[1], process.env.PORT); setInterval(() => {}, 1000);", "{port}"] };
  await assert.rejects(servers.save({ ...config, directory: "../second" }), /workspace-relative/);
  await servers.save(config);
  await servers.control("start", "web");
  assert.equal(servers.state()[0].status, "Running");
  const cwd = await realpath(join(first, "task-list"));
  const directoryLine = `Working directory: ${cwd}\n`;
  assert.ok(servers.state()[0].output.includes(directoryLine));
  const deadline = Date.now() + 5000;
  while (!servers.state()[0].output.includes(`${cwd} ${port} ${port}`) && Date.now() < deadline) await delay(20);
  assert.ok(servers.state()[0].output.includes(`${cwd} ${port} ${port}`));
  assert.equal(other.state()[0].status, "Stopped");
  await servers.control("restart", "web");
  assert.equal(servers.state()[0].status, "Running");
  await servers.control("stop", "web");
  assert.equal(servers.state()[0].status, "Stopped");
  const log = await readFile(join(first, "logs", "servers", "web.log"), "utf8");
  assert.match(log, /Server exited/);
  assert.equal(log.split(directoryLine).length - 1, 2);
  const reopened = await openServers(first);
  assert.equal(reopened.state()[0].command, process.execPath);
  assert.match(reopened.state()[0].output, /Server exited/);
});

test("Automatic project servers use distinct available ports, live links and managed process cleanup", async t => {
  const { openServers } = await import("../packages/plugins/devserver/src/index.ts");
  const { mkdir } = await import("node:fs/promises");
  const root = await mkdtemp(join(tmpdir(), "deskmvc-auto-ports-"));
  const roots = [join(root, "first"), join(root, "second")];
  const blocker = await listenOnPort();
  const occupied = blocker.address().port;
  const httpScript = 'require("node:http").createServer((req,res)=>res.end(process.env.PORT)).listen(Number(process.env.PORT), "127.0.0.1", () => console.log("Ready", process.env.PORT))';
  const processTree = `require("node:child_process").spawn(process.execPath,["-e",${JSON.stringify(httpScript)}],{stdio:"inherit"}); setInterval(()=>{},1000)`;
  const config = { id: "web", name: "App", directory: "app", command: process.execPath,
    args: ["-e", processTree], port: occupied };
  const managers = [];
  t.after(async () => {
    await Promise.all(managers.map(manager => manager.stopAll()));
    if (blocker.listening) await closeListener(blocker);
    await rm(root, { recursive: true, force: true });
  });
  for (const directory of roots) {
    await mkdir(join(directory, "app"), { recursive: true });
    await writeFile(join(directory, "servers.json"), JSON.stringify([config]));
    managers.push(await openServers(directory, { defaultPortMode: "auto" }));
  }
  for (const [index, manager] of managers.entries()) {
    assert.equal(manager.state()[0].portMode, "auto");
    assert.equal(manager.references()[0].url, null);
    assert.equal(JSON.parse(await readFile(join(roots[index], "servers.json"), "utf8"))[0].portMode, "auto");
    assert.throws(() => manager.link("web", "/"), /Start the server/);
  }
  await Promise.all(managers.map(manager => manager.control("start", "web")));
  const ports = managers.map(manager => manager.state()[0].activePort);
  assert.equal(new Set([...ports, occupied]).size, 3);
  for (const [index, manager] of managers.entries()) {
    const port = ports[index];
    assert.equal(manager.references()[0].port, port);
    const url = manager.link("web", "/history");
    assert.equal(url, `http://127.0.0.1:${port}/history`);
    const deadline = Date.now() + 5000;
    while (!manager.state()[0].output.includes(`Ready ${port}`) && Date.now() < deadline) await delay(20);
    assert.equal(await (await fetch(url)).text(), String(port));
  }
  await Promise.all(managers.map(manager => manager.stopAll()));
  for (const [index, manager] of managers.entries()) {
    assert.equal(manager.state()[0].activePort, null);
    assert.equal(manager.references()[0].url, null);
    const released = await listenOnPort(ports[index]);
    await closeListener(released);
  }
  await managers[0].save({ ...config, portMode: "fixed" });
  await assert.rejects(managers[0].control("start", "web"), /already in use/);
  assert.equal(blocker.listening, true);
  assert.equal(managers[0].state()[0].status, "Stopped");
  await closeListener(blocker);
  await managers[0].control("start", "web");
  assert.equal(managers[0].state()[0].activePort, occupied);
});

test("Host termination cleans up its managed server process group", { skip: process.platform === "win32" }, async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-server-shutdown-"));
  const plugin = new URL("../packages/plugins/devserver/src/index.ts", import.meta.url).href;
  const httpScript = 'require("node:http").createServer((req,res)=>res.end("ready")).listen(Number(process.env.PORT), "127.0.0.1", () => console.log("Ready"))';
  const supervisor = spawn(process.execPath, ["--input-type=module", "-e", `
    import { openServers } from ${JSON.stringify(plugin)};
    const manager = await openServers(${JSON.stringify(root)}, { defaults: [{ id: "web", name: "App", directory: ".",
      command: process.execPath, args: ["-e", ${JSON.stringify(httpScript)}] }] });
    await manager.control("start", "web");
    while (!manager.state()[0].output.includes("Ready")) await new Promise(resolve => setTimeout(resolve, 20));
    console.log(manager.state()[0].activePort);
  `], { stdio: ["ignore", "pipe", "pipe"] });
  const exited = once(supervisor, "exit");
  t.after(async () => {
    if (supervisor.exitCode === null && supervisor.signalCode === null) {
      supervisor.kill("SIGTERM");
      await exited;
    }
    await rm(root, { recursive: true, force: true });
  });
  let output = "";
  supervisor.stdout.setEncoding("utf8").on("data", data => { output += data; });
  const deadline = Date.now() + 5000;
  while (!output.trim() && supervisor.exitCode === null && Date.now() < deadline) await delay(20);
  const port = Number(output.trim());
  assert.ok(port > 0, "Expected the running server to report its port");
  assert.equal(await (await fetch(`http://127.0.0.1:${port}/`)).text(), "ready");
  supervisor.kill("SIGTERM");
  assert.deepEqual(await exited, [null, "SIGTERM"]);
  const released = await listenOnPort(port);
  await closeListener(released);
});

test("Testing agent captures rendered page evidence, uses text in QA, and persists it with the issue and chat", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-server-check-"));
  await installCodex(t, root, `#!/usr/bin/env node
    let prompt = "";
    for await (const chunk of process.stdin) prompt += chunk;
    if (!prompt.includes('"command"') || !prompt.includes('"directory":"task-list"')) process.exit(1);
    const link = { serverId: "web", path: "/history" };
    const observed = prompt.includes("Server observations from the app:") && prompt.includes('"status":200');
    if (observed && (!prompt.includes("Rendered history view") || !prompt.includes("<h1>Rendered history view</h1>"))) process.exit(1);
    console.log(JSON.stringify({
      serverChecks: observed ? [] : [link, { serverId: "web", path: "//example.com" }],
      screenshots: observed ? [] : [
        { ...link, caption: "History view" },
        { serverId: "web", path: "/missing", caption: "Unavailable view" },
        { serverId: "web", path: "//example.com", caption: "External page" },
      ],
      steps: [
        { action: observed ? "Open verified history route" : "Draft", expected: "History loads", link },
        { action: "Check the task", expected: "Task is displayed", link: null }
      ]
    }));
  `);
  const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=", "base64");
  const captures = [];
  t.mock.module(new URL("../packages/plugins/browser/src/index.ts", import.meta.url), { exports: {
    async capturePage(url, options) {
      captures.push({ url, sameOrigin: options.sameOrigin });
      if (url.endsWith("/missing")) throw new Error("Page not available");
      return { screenshot: png, text: "Rendered history view", html: "<h1>Rendered history view</h1>", url };
    },
  } });
  const manager = await Manager.open(root);
  const requests = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    requests.push({ url, redirect: options.redirect });
    return new Response("ready", { status: 200, headers: { "content-type": "text/html" } });
  });
  await manager.servers.save({
    ...manager.servers.state()[0], command: process.execPath,
    args: ["-e", "setInterval(() => {}, 1000)"],
  });
  try {
    await manager.dispatch("issue", { ...manager.boardState().issues[0], stage: "Testing" });
    const deadline = Date.now() + 5000;
    while (manager.boardState().testing.length && Date.now() < deadline) await delay(20);
    const port = manager.servers.state()[0].activePort;
    assert.ok(port > 0);
    const historyUrl = `http://127.0.0.1:${port}/history`;
    const missingUrl = `http://127.0.0.1:${port}/missing`;
    assert.deepEqual(requests, [historyUrl, historyUrl, missingUrl].map(url => ({ url, redirect: "manual" })));
    assert.deepEqual(captures, [historyUrl, missingUrl].map(url => ({ url, sameOrigin: true })));
    assert.equal(manager.servers.state()[0].status, "Running");
    const issue = manager.boardState().issues[0];
    assert.equal(issue.testScript[0].action, "Open verified history route");
    assert.deepEqual(issue.testScript[0].link, { serverId: "web", path: "/history" });
    assert.equal(issue.screenshots.length, 1);
    const screenshot = issue.screenshots[0];
    assert.equal(screenshot.caption, "History view");
    assert.equal(screenshot.url, historyUrl);
    assert.deepEqual(await readFile(join(root, "screenshots", screenshot.id, "page.png")), png);
    assert.equal(await readFile(join(root, "screenshots", screenshot.id, "page.txt"), "utf8"), "Rendered history view");
    assert.equal(await readFile(join(root, "screenshots", screenshot.id, "page.html"), "utf8"), "<h1>Rendered history view</h1>");
    const evidence = { image: `data:image/png;base64,${png.toString("base64")}`, text: "Rendered history view", html: "<h1>Rendered history view</h1>" };
    assert.deepEqual(await manager.readScreenshot(issue.id, screenshot.id), evidence);
    assert.ok(manager.issueThread(issue.id).messages.some(message => message.screenshots?.[0].id === screenshot.id));
    assert.ok(manager.issueThread(issue.id).messages.some(message => message.text.includes("Page not available")));
    await assert.rejects(manager.readScreenshot("KB-2", screenshot.id), /Screenshot not found/);
    const reopened = await Manager.open(root);
    assert.deepEqual(await reopened.readScreenshot(issue.id, screenshot.id), evidence);
    await manager.dispatch("testing-result", { id: issue.id, feedback: "Adjust the visual spacing." });
    assert.equal(manager.boardState().issues[0].screenshots, undefined);
    assert.deepEqual(await manager.readScreenshot(issue.id, screenshot.id), evidence);
    await manager.dispatch("reset", {});
    await assert.rejects(manager.readScreenshot(issue.id, screenshot.id), /Screenshot not found/);
    await assert.rejects(readFile(join(root, "screenshots", screenshot.id, "page.png")), { code: "ENOENT" });
  } finally {
    await manager.servers.stopAll();
  }
});

test("Project reset restores source, settings, board, chat and screenshots if writing defaults fails", async t => {
  const { ProjectWorkspace } = await import("../examples/codex-kanban/app/models/project-workspace.ts");
  const root = await mkdtemp(join(tmpdir(), "deskmvc-kanban-reset-rollback-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = await ProjectWorkspace.open(root);
  const files = {
    "task-list/main.jsx": "// user source",
    "board.json": "{\"issues\":[]}",
    "settings.json": "{\"view\":\"testing\"}",
    "chat.jsonl": "{\"text\":\"saved conversation\"}\n",
    "screenshots/example.txt": "saved evidence",
  };
  await workspace.files.mkdir("screenshots", { recursive: true });
  for (const [path, contents] of Object.entries(files)) await workspace.files.writeFile(path, contents);

  await assert.rejects(workspace.reset(["board.json", "settings.json", "chat.jsonl", "screenshots"], async () => {
    await workspace.saveJson("settings.json", { view: "workflow" });
    throw new Error("Simulated save failure");
  }), /Simulated save failure/);

  for (const [path, contents] of Object.entries(files)) assert.equal(await workspace.files.readText(path), contents);
});
