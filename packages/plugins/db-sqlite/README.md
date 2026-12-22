# Workspace SQLite

SQLite is an embedded relational database that stores data in a local file and runs inside the app process. It works well for offline records such as notes and tasks. This plugin uses Node’s built-in SQLite driver in Electron’s main process and opens `db.sqlite` in a workspace by default.

## Why use it

A task list, local catalog, or notes app can read and update durable records while offline. The SQLite file stays with the workspace, so choosing the workspace also chooses which records the app opens.

[SQLite documentation](https://www.sqlite.org/docs.html) · [Node.js SQLite API](https://nodejs.org/api/sqlite.html)

## Install

From your DeskMVC app directory, install the SQLite plugin and the workspace package used by this example:

```sh
npm install @deskmvc/db-sqlite @deskmvc/workspace
```

## Usage

In a main-process model, open a workspace and pass it to the SQLite plugin.

```ts
import { fileURLToPath } from "node:url";
import { openDatabase } from "@deskmvc/db-sqlite";
import { createWorkspace } from "@deskmvc/workspace";

// From app/models/todos.ts
const directory = fileURLToPath(new URL("../../workspace/", import.meta.url));
const db = await openDatabase(await createWorkspace(directory));
try {
  db.schema.exec("CREATE TABLE IF NOT EXISTS todos (id INTEGER PRIMARY KEY, title TEXT)");
  db.insert("todos", { title: "Example" });
  console.log(db.select("todos", { title: "Example" }));
} finally {
  db.close();
}
```

On its first run in a clean workspace, the example returns the newly inserted task. Run it again and both rows remain because the workspace database is stored on disk.

Use `update(table, values, filter)` and `delete(table, filter)` with at least one filter column. Filters match all supplied values, including `null`. Use `schema.tables()` and `schema.columns(table)` to inspect the database. Pass application-owned SQL to `schema.exec()` and keep it in the main process.

Use `openProjectDatabase(projectRoot, settings)` with the SQLite settings from the app config. A relative `filePath` resolves inside the default workspace. A `:project/` prefix resolves from the project folder, as in `:project/data/todo-db.sqlite`.

```ts
// From app/models/todos.ts
import { fileURLToPath } from "node:url";
import { openProjectDatabase } from "@deskmvc/db-sqlite";

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const db = await openProjectDatabase(projectRoot, { filePath: ":project/data/todo-db.sqlite" });
// Run queries on db, then call db.close() when done.
```

In a managed application, project-relative database paths resolve from the host's writable data root. This lets the application keep source and dependencies read-only while SQLite creates its database and journal sidecar files in the workspace. Standalone applications continue to resolve `:project/` from the project directory.
