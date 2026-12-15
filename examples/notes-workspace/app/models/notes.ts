import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveWorkspaceRoot } from "@deskmvc/workspace/settings";
import config from "../../app.ts";

const noteId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const frontMatter = /^---\r?\ndate: "(\d{4}-\d{2}-\d{2}T[\d:.]+Z)"\r?\n---\r?\n\r?\n/;

export type Note = { id: string; date: string; markdown: string };

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));

let defaultWorkspace: ReturnType<typeof initialize> | undefined;

async function initialize() {
  const workspace = await createWorkspace(resolveWorkspaceRoot(projectRoot, config.settings.workspace));
  await workspace.mkdir("notes", { recursive: true });
  return workspace;
}

function getDefaultWorkspace() {
  defaultWorkspace ??= initialize().catch(error => {
    defaultWorkspace = undefined;
    throw error;
  });
  return defaultWorkspace;
}

export async function listNotes() {
  const workspace = await getDefaultWorkspace();
  const notes = [];
  for (const file of await workspace.readdir("notes")) {
    const id = file.slice(0, -3);
    if (file.endsWith(".md") && noteId.test(id) && (await workspace.stat(`notes/${file}`)).isFile()) {
      notes.push(await readNote(id));
    }
  }
  return notes.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

async function readNote(id: string): Promise<Note> {
  const workspace = await getDefaultWorkspace();
  const text = await workspace.readText(`notes/${id}.md`);
  const header = frontMatter.exec(text);
  if (!header) throw new Error(`Invalid note front matter in ${id}.md`);
  return { id, date: header[1], markdown: text.slice(header[0].length) };
}

export async function saveNote(id: unknown, markdown: unknown) {
  if (typeof markdown !== "string" || !markdown.trim()) throw new Error("Enter a note.");
  if (id !== undefined && (typeof id !== "string" || !noteId.test(id))) {
    throw new Error("Invalid note ID.");
  }

  const workspace = await getDefaultWorkspace();
  const note = id === undefined
    ? { id: randomUUID(), date: new Date().toISOString(), markdown }
    : { ...await readNote(id), markdown };
  const temporary = `notes/.${randomUUID()}.tmp`;
  try {
    await workspace.writeFile(temporary, `---\ndate: "${note.date}"\n---\n\n${markdown}`);
    await workspace.rename(temporary, `notes/${note.id}.md`);
  } finally {
    await workspace.rm(temporary, { force: true });
  }
  return note;
}
