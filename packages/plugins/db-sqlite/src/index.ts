import { posix, relative, sep } from "node:path";
import { constants, DatabaseSync, type SQLInputValue, type SQLOutputValue } from "node:sqlite";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveProjectPath, resolveWorkspaceRoot } from "@deskmvc/workspace/settings";
import { settings, type SqliteSettings } from "./settings.ts";

type Workspace = Awaited<ReturnType<typeof createWorkspace>>;
type Values = Readonly<Record<string, SQLInputValue>>;
type Row = Record<string, SQLOutputValue>;

function identifier(name: string) {
  if (!name || name.includes("\0")) throw new Error("Expected a SQLite identifier.");
  return `"${name.replaceAll('"', '""')}"`;
}

function whereClause(filter: Values, required = false) {
  const entries = Object.entries(filter);
  if (!entries.length) {
    if (required) throw new Error("Updates and deletes require a filter.");
    return { sql: "", values: [] };
  }
  return {
    sql: ` WHERE ${entries.map(([column]) => `${identifier(column)} IS ?`).join(" AND ")}`,
    values: entries.map(([, value]) => value),
  };
}

export async function openProjectDatabase(
  projectRoot: string,
  { filePath = settings.filePath }: Partial<SqliteSettings> = {},
) {
  const projectRelative = filePath.startsWith(":project/");
  const dataRoot = process.env.DESKMVC_WORKSPACE_ROOT ?? projectRoot;
  const file = projectRelative
    ? relative(dataRoot, resolveProjectPath(dataRoot, filePath)).split(sep).join("/")
    : filePath;
  const root = projectRelative ? dataRoot : resolveWorkspaceRoot(projectRoot);
  const workspace = await createWorkspace(root);
  await workspace.resolveFilePath(file);
  await workspace.mkdir(posix.dirname(file), { recursive: true });
  return openDatabase(workspace, file);
}

export async function openDatabase(workspace: Workspace, file = settings.filePath) {
  const path = await workspace.resolveFilePath(file);
  const relative = posix.normalize(file).replace(/\/$/, "");
  for (const suffix of ["-journal", "-wal", "-shm"]) {
    await workspace.resolveFilePath(relative + suffix);
  }

  const db = new DatabaseSync(path, { timeout: 1000 });
  db.setAuthorizer(code => code === constants.SQLITE_ATTACH ? constants.SQLITE_DENY : constants.SQLITE_OK);

  return {
    schema: {
      exec(sql: string) {
        db.exec(sql);
      },
      tables() {
        return db.prepare(
          "SELECT name FROM main.sqlite_schema WHERE type = 'table' AND name NOT GLOB 'sqlite_*' ORDER BY name",
        ).all().map(row => String(row.name));
      },
      columns(table: string) {
        return db.prepare("SELECT * FROM pragma_table_xinfo(?, 'main') ORDER BY cid").all(table);
      },
    },

    insert(table: string, values: Values) {
      const entries = Object.entries(values);
      if (!entries.length) return db.prepare(`INSERT INTO main.${identifier(table)} DEFAULT VALUES`).run();
      const columns = entries.map(([column]) => identifier(column)).join(", ");
      const placeholders = entries.map(() => "?").join(", ");
      return db.prepare(`INSERT INTO main.${identifier(table)} (${columns}) VALUES (${placeholders})`)
        .run(...entries.map(([, value]) => value));
    },

    select<T extends Row = Row>(table: string, filter: Values = {}) {
      const where = whereClause(filter);
      return db.prepare(`SELECT * FROM main.${identifier(table)}${where.sql}`).all(...where.values) as T[];
    },

    update(table: string, values: Values, filter: Values) {
      const entries = Object.entries(values);
      if (!entries.length) throw new Error("Expected columns to update.");
      const assignments = entries.map(([column]) => `${identifier(column)} = ?`).join(", ");
      const where = whereClause(filter, true);
      return db.prepare(`UPDATE main.${identifier(table)} SET ${assignments}${where.sql}`)
        .run(...entries.map(([, value]) => value), ...where.values);
    },

    delete(table: string, filter: Values) {
      const where = whereClause(filter, true);
      return db.prepare(`DELETE FROM main.${identifier(table)}${where.sql}`).run(...where.values);
    },

    close() {
      db.close();
    },
  };
}
