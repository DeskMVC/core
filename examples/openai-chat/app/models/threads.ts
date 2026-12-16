import { fileURLToPath } from "node:url";
import { openProjectDatabase } from "@deskmvc/db-sqlite";
import config from "../../app.ts";

export type Message = { role: "user" | "assistant"; content: string };
export type ThreadSummary = { id: number; title: string };
export type Thread = ThreadSummary & { messages: Message[] };

type ThreadRow = ThreadSummary & { revision: number; updated_at: number };
type MessageRow = Message & { id: number; thread_id: number };

export class ThreadChangedError extends Error {}

export async function openChatStore(projectRoot: string) {
  const db = await openProjectDatabase(projectRoot, config.settings["db-sqlite"]);
  try {
    db.schema.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE IF NOT EXISTS threads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        revision INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        thread_id INTEGER NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL
      ) STRICT;
      CREATE INDEX IF NOT EXISTS messages_by_thread ON messages(thread_id);
    `);
  } catch (error) {
    db.close();
    throw error;
  }

  function listThreads(): ThreadSummary[] {
    return db.select<ThreadRow>("threads")
      .sort((a, b) => b.updated_at - a.updated_at || b.id - a.id)
      .map(({ id, title }) => ({ id, title }));
  }

  function readThread(id: number) {
    const [row] = db.select<ThreadRow>("threads", { id });
    if (!row) return undefined;
    const messages = db.select<MessageRow>("messages", { thread_id: id })
      .sort((a, b) => a.id - b.id)
      .map(({ role, content }) => ({ role, content }));
    const thread: Thread = { id, title: row.title, messages };
    return { thread, revision: row.revision };
  }

  function saveExchange(previous: { id: number; revision: number } | undefined, prompt: string, reply: string) {
    db.schema.exec("BEGIN IMMEDIATE");
    try {
      const now = Date.now();
      let id: number;
      if (previous) {
        id = previous.id;
        const result = db.update("threads", { revision: previous.revision + 1, updated_at: now },
          { id, revision: previous.revision });
        if (result.changes !== 1) throw new ThreadChangedError();
      } else {
        const characters = Array.from(prompt.replace(/\s+/g, " "));
        const title = characters.length > 54 ? characters.slice(0, 53).join("") + "…" : characters.join("");
        id = Number(db.insert("threads", { title, updated_at: now, revision: 1 }).lastInsertRowid);
      }
      db.insert("messages", { thread_id: id, role: "user", content: prompt });
      db.insert("messages", { thread_id: id, role: "assistant", content: reply });
      db.schema.exec("COMMIT");
      return id;
    } catch (error) {
      db.schema.exec("ROLLBACK");
      throw error;
    }
  }

  function deleteThread(id: number) {
    db.delete("threads", { id });
  }

  return { listThreads, readThread, saveExchange, deleteThread, close: db.close };
}

const root = fileURLToPath(new URL("../../", import.meta.url));
let store: ReturnType<typeof openChatStore> | undefined;

export function chatStore() {
  store ??= openChatStore(root).catch(error => {
    store = undefined;
    throw error;
  });
  return store;
}
