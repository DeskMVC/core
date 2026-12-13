import { fileURLToPath } from "node:url";
import { openProjectDatabase } from "@deskmvc/db-sqlite";
import config from "../../app.ts";

type TodoRow = { id: number; title: string; completed: number };
export type Todo = { id: number; title: string; completed: boolean };

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
let connection: ReturnType<typeof openProjectDatabase> | undefined;

async function initialize() {
  const database = await openProjectDatabase(projectRoot, config.settings["db-sqlite"]);
  try {
    database.schema.exec(`
      CREATE TABLE IF NOT EXISTS todos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL CHECK (length(trim(title)) > 0),
        completed INTEGER NOT NULL DEFAULT 0 CHECK (completed IN (0, 1))
      ) STRICT
    `);
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}

async function getDatabase() {
  connection ??= initialize().catch(error => {
    connection = undefined;
    throw error;
  });
  return connection;
}

function readTodos(database: Awaited<ReturnType<typeof openProjectDatabase>>): Todo[] {
  return database.select<TodoRow>("todos")
    .sort((a, b) => a.id - b.id)
    .map(todo => ({ ...todo, completed: todo.completed === 1 }));
}

export async function listTodos() {
  return readTodos(await getDatabase());
}

export async function addTodo(title: string) {
  const cleanTitle = title.trim();
  if (!cleanTitle) throw new Error("Enter a task.");
  const database = await getDatabase();
  database.insert("todos", { title: cleanTitle });
  return readTodos(database);
}

export async function completeTodo(id: number, completed: boolean) {
  const database = await getDatabase();
  database.update("todos", { completed: completed ? 1 : 0 }, { id });
  return readTodos(database);
}

export async function deleteTodo(id: number) {
  const database = await getDatabase();
  database.delete("todos", { id });
  return readTodos(database);
}
