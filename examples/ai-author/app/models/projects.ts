import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveWorkspaceRoot } from "@deskmvc/workspace/settings";
import config from "../../app.ts";

export const fields = ["title", "rules", "instructions", "skills", "brief", "outline", "draft"] as const;
export type ProjectFields = Record<typeof fields[number], string>;
export type Message = { role: "user" | "assistant"; content: string };
export type Project = ProjectFields & { id: string; revision: number; messages: Message[] };

const idPattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

export async function openProjectStore(root: string) {
  const workspace = await createWorkspace(root);
  await workspace.mkdir("projects", { recursive: true });
  await workspace.mkdir("published", { recursive: true });

  let pending: Promise<unknown> = Promise.resolve();
  function serialize<T>(operation: () => Promise<T>): Promise<T> {
    const result = pending.then(operation);
    pending = result.catch(() => {});
    return result;
  }

  async function write(path: string, content: string) {
    const temporary = path + "." + randomUUID() + ".tmp";
    try {
      await workspace.writeFile(temporary, content);
      await workspace.rename(temporary, path);
    } finally {
      await workspace.rm(temporary, { force: true });
    }
  }

  async function read(id: unknown): Promise<Project> {
    if (typeof id !== "string" || !idPattern.test(id)) throw new Error("Select a valid project.");
    return JSON.parse(await workspace.readText(`projects/${id}.json`));
  }

  async function list() {
    const projects = await Promise.all((await workspace.readdir("projects"))
      .filter(file => file.endsWith(".json") && idPattern.test(file.slice(0, -5)))
      .map(file => read(file.slice(0, -5))));
    return projects.sort((a, b) => a.title.localeCompare(b.title));
  }

  async function create(title: unknown) {
    if (typeof title !== "string" || !title.trim() || title.length > 200) {
      throw new Error("Enter a project title of up to 200 characters.");
    }
    const project: Project = {
      id: randomUUID(), revision: 0, title: title.trim(), rules: "", instructions: "",
      skills: "", brief: "", outline: "", draft: "", messages: [],
    };
    await write(`projects/${project.id}.json`, JSON.stringify(project, null, 2));
    return project;
  }

  async function current(id: unknown, revision: unknown) {
    const project = await read(id);
    if (project.revision !== revision) throw new Error("The project changed. Reopen the app to load the latest version.");
    return project;
  }

  function update(id: unknown, revision: unknown, changes: Partial<ProjectFields> & { messages?: Message[] }) {
    return serialize(async () => {
      const project = await current(id, revision);
      const updated = { ...project, ...changes, revision: project.revision + 1 };
      await write(`projects/${project.id}.json`, JSON.stringify(updated, null, 2));
      return updated;
    });
  }

  function publish(id: unknown, revision: unknown) {
    return serialize(async () => {
      const project = await current(id, revision);
      if (!project.draft.trim()) throw new Error("Write or generate a draft before publishing.");
      const path = `published/${project.id}.md`;
      await write(path, project.draft);
      return workspace.resolveFilePath(path);
    });
  }

  return { list, create, current, update, publish };
}

let store: ReturnType<typeof openProjectStore> | undefined;
export function projectStore() {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  store ??= openProjectStore(resolveWorkspaceRoot(root, config.settings.workspace)).catch(error => {
    store = undefined;
    throw error;
  });
  return store;
}
