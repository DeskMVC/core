# Workspace SQLite

`@deskmvc/db-sqlite` uses Node’s built-in SQLite driver in Electron’s main process. Pass an open workspace to create or reopen `db.sqlite` in its root. A workspace-relative filename can override the default.

```ts
const db = await openDatabase(await createWorkspace(directory));
try {
  db.schema.exec("CREATE TABLE IF NOT EXISTS todos (id INTEGER PRIMARY KEY, title TEXT)");
  db.insert("todos", { title: "Example" });
  const todos = db.select("todos", { title: "Example" });
} finally {
  db.close();
}
```

Use `update(table, values, filter)` and `delete(table, filter)` with at least one filter column. Filters match all supplied values, including `null`. Use `schema.tables()` and `schema.columns(table)` to inspect the database. Pass application-owned SQL to `schema.exec()` and keep it in the main process.

Use `openProjectDatabase(projectRoot, settings)` with the SQLite settings from the app config. A relative `filePath` resolves inside the default workspace. A `:project/` prefix resolves from the project folder, as in `:project/data/todo-db.sqlite`.
