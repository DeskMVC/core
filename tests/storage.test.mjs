import assert from "node:assert/strict";
import { link, mkdir, readFile, rename, stat, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { openDatabase, openProjectDatabase } from "../packages/plugins/db-sqlite/src/index.ts";
import { createWorkspace } from "../packages/plugins/workspace/src/index.ts";
import { resolveProjectPath, resolveWorkspaceRoot } from "../packages/plugins/workspace/src/settings.ts";
import { temporaryDirectory } from "./fixtures.mjs";

test("project paths resolve workspace defaults, absolute overrides, and project-relative paths", async (t) => {
  const project = await temporaryDirectory(t);
  const external = await temporaryDirectory(t);
  assert.equal(resolveWorkspaceRoot(project), join(project, "workspace"));
  assert.equal(resolveWorkspaceRoot(project, { rootPath: ":project/data/notes" }), join(project, "data", "notes"));
  assert.equal(resolveWorkspaceRoot(project, { rootPath: external }), external);
  assert.equal(resolveProjectPath(project, ":project/"), project);
  assert.throws(() => resolveProjectPath(project, "relative"), /Expected an absolute path/);
  assert.throws(() => resolveProjectPath(project, ":project/../outside"), /must stay inside/);
});

test("workspace methods manage files and return sorted directory and glob results", async (t) => {
  const project = await temporaryDirectory(t);
  const workspace = await createWorkspace(join(project, "workspace"));
  await workspace.mkdir("notes/archive", { recursive: true });
  await workspace.writeFile("notes/z.md", "hello");
  await workspace.appendFile("./notes//z.md", " world");
  await workspace.copyFile("notes/z.md", "notes/a.md");
  await workspace.rename("notes/a.md", "notes/archive/a.md");
  await workspace.writeFile("notes/bytes.bin", new Uint8Array([0, 255]));

  assert.equal(await workspace.readText("notes/z.md"), "hello world");
  assert.equal(await workspace.readText("notes/archive/a.md"), "hello world");
  assert.deepEqual(await workspace.readFile("notes/bytes.bin"), Buffer.from([0, 255]));
  assert.deepEqual(await workspace.readdir(), ["notes"]);
  assert.deepEqual(await workspace.readdir("notes"), ["archive", "bytes.bin", "z.md"]);
  assert.deepEqual(await workspace.glob("**/*.md"), ["notes/archive/a.md", "notes/z.md"]);
  assert.ok((await workspace.stat()).isDirectory());
  assert.equal((await workspace.stat("notes/z.md")).size, 11);
  assert.ok((await workspace.resolveFilePath("notes/new.md")).endsWith(join("notes", "new.md")));
  await assert.rejects(workspace.resolveFilePath("notes"), /Expected a regular workspace file/);

  await workspace.unlink("notes/bytes.bin");
  await assert.rejects(workspace.readFile("notes/bytes.bin"), { code: "ENOENT" });
  await workspace.rm("notes", { recursive: true });
  await workspace.rm("missing", { force: true });
  assert.deepEqual(await workspace.readdir(), []);
});

test("workspace rejects invalid paths and detects a replaced root", async (t) => {
  const project = await temporaryDirectory(t);
  const root = join(project, "workspace");
  const workspace = await createWorkspace(root);
  await assert.rejects(createWorkspace(""), /Expected a workspace directory/);
  const file = join(project, "file");
  await writeFile(file, "");
  await assert.rejects(createWorkspace(file), { code: "EEXIST" });
  for (const path of ["", file, "../file", "nested/../file", "a\\b", "a:b", "a\0b"]) {
    await assert.rejects(workspace.readFile(path), /workspace-relative path/);
  }
  await assert.rejects(workspace.rm("."), /Expected a path inside/);
  await rename(root, join(project, "original"));
  await mkdir(root);
  await assert.rejects(workspace.readdir(), /Workspace root changed/);
});

test("workspace hides linked entries and refuses direct access", async (t) => {
  const project = await temporaryDirectory(t);
  const root = join(project, "workspace");
  const workspace = await createWorkspace(root);
  const external = join(project, "external.md");
  await writeFile(external, "outside");
  await link(external, join(root, "hard.md"));
  await symlink(project, join(root, "linked-directory"), process.platform === "win32" ? "junction" : "dir");
  await workspace.writeFile("visible.md", "inside");

  assert.deepEqual(await workspace.readdir(), ["visible.md"]);
  assert.deepEqual(await workspace.glob("**/*.md"), ["visible.md"]);
  await assert.rejects(workspace.readText("hard.md"), /without links/);
  await assert.rejects(workspace.readText("linked-directory/external.md"), /without links/);
  await assert.rejects(workspace.copyFile("visible.md", "hard.md"), /without links/);
  assert.equal(await readFile(external, "utf8"), "outside");
});

test("SQLite handles defaults, quoted identifiers, bound values, and filtered CRUD", async (t) => {
  const db = await openProjectDatabase(await temporaryDirectory(t));
  t.after(() => db.close());
  db.schema.exec(`
    CREATE TABLE "task list" (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      "quoted""title" TEXT NOT NULL DEFAULT 'untitled',
      completed INTEGER DEFAULT NULL
    );
    CREATE TABLE audit (id INTEGER);
    CREATE VIEW task_view AS SELECT * FROM "task list";
  `);
  assert.deepEqual(db.schema.tables(), ["audit", "task list"]);
  assert.deepEqual(db.schema.columns("task list").map(column => column.name),
    ["id", 'quoted"title', "completed"]);
  assert.deepEqual(db.schema.columns("missing"), []);

  const table = "task list";
  const title = 'quoted"title';
  const label = "It's a task";
  assert.equal(db.insert(table, {}).changes, 1);
  assert.equal(db.insert(table, { [title]: label, completed: 0 }).lastInsertRowid, 2);
  assert.equal(db.select(table).length, 2);
  assert.deepEqual(db.select(table, { completed: null }).map(row => ({ ...row })),
    [{ id: 1, [title]: "untitled", completed: null }]);
  assert.equal(db.update(table, { completed: 1 }, { [title]: label, completed: 0 }).changes, 1);
  assert.equal(db.update(table, { completed: 0 }, { id: 99 }).changes, 0);
  assert.equal(db.select(table, { id: 2 })[0].completed, 1);
  assert.throws(() => db.update(table, {}, { id: 2 }), /Expected columns/);
  assert.throws(() => db.update(table, { completed: 0 }, {}), /require a filter/);
  assert.throws(() => db.delete(table, {}), /require a filter/);
  assert.throws(() => db.select(""), /Expected a SQLite identifier/);
  assert.equal(db.delete(table, { id: 2 }).changes, 1);
  assert.deepEqual(db.select(table).map(row => row.id), [1]);
});

test("SQLite resolves both project and workspace database paths and persists on reopen", async (t) => {
  const project = await temporaryDirectory(t);
  for (const [settings, path] of [
    [undefined, ["workspace", "db.sqlite"]],
    [{ filePath: "nested/custom.db" }, ["workspace", "nested", "custom.db"]],
    [{ filePath: ":project/data/custom.db" }, ["data", "custom.db"]],
  ]) {
    const db = await openProjectDatabase(project, settings);
    try {
      db.schema.exec("CREATE TABLE items (name TEXT)");
      db.insert("items", { name: "saved" });
    } finally {
      db.close();
    }
    assert.ok((await stat(join(project, ...path))).isFile());
    const reopened = await openProjectDatabase(project, settings);
    try {
      assert.deepEqual(reopened.select("items").map(row => row.name), ["saved"]);
    } finally {
      reopened.close();
    }
  }
  await assert.rejects(openProjectDatabase(project, { filePath: ":project/../outside.db" }), /inside the project/);
});

test("SQLite rejects linked sidecars and attached databases", async (t) => {
  const project = await temporaryDirectory(t);
  const root = join(project, "workspace");
  const workspace = await createWorkspace(root);
  const external = join(project, "external");
  await writeFile(external, "");
  await link(external, join(root, "db.sqlite-wal"));
  await assert.rejects(openDatabase(workspace), /without links/);
  const db = await openDatabase(workspace, "other.sqlite");
  t.after(() => db.close());
  assert.throws(() => db.schema.exec("ATTACH DATABASE ':memory:' AS other"), /not authorized/);
});

test("workspace propagates file traversal errors and checks Windows path segments", async (t) => {
  const workspace = await createWorkspace(await temporaryDirectory(t));
  await workspace.writeFile("regular", "text");
  await assert.rejects(workspace.readFile("regular/child"), { code: "ENOTDIR" });

  const platform = Object.getOwnPropertyDescriptor(process, "platform");
  Object.defineProperty(process, "platform", { ...platform, value: "win32" });
  try {
    for (const path of ["CON", "settings/NUL.txt", "folder.", "folder ", "LPT1/log"]) {
      await assert.rejects(workspace.resolveFilePath(path), /Expected a workspace-relative path/);
    }
    assert.match(await workspace.resolveFilePath("./normal.txt"), /normal\.txt$/);
  } finally {
    Object.defineProperty(process, "platform", platform);
  }
});

test("managed project-relative database and workspace settings use the writable data directory", async t => {
  const root = await temporaryDirectory(t);
  const original = process.env.DESKMVC_WORKSPACE_ROOT;
  t.after(() => { if (original === undefined) delete process.env.DESKMVC_WORKSPACE_ROOT; else process.env.DESKMVC_WORKSPACE_ROOT = original; });
  const source = join(root, "source"), data = join(root, "data");
  await mkdir(source);
  await mkdir(data);
  process.env.DESKMVC_WORKSPACE_ROOT = data;
  assert.equal(resolveWorkspaceRoot(source), data);
  assert.equal(resolveWorkspaceRoot(source, { rootPath: ":project/notes" }), join(data, "notes"));
  const db = await openProjectDatabase(source, { filePath: ":project/database/test.sqlite" });
  db.schema.exec("CREATE TABLE test (message TEXT)");
  db.insert("test", { message: "managed" });
  db.close();
  assert.equal((await stat(join(data, "database", "test.sqlite"))).isFile(), true);
  await assert.rejects(stat(join(source, "database")), { code: "ENOENT" });
});
