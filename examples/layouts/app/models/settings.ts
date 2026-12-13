import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveWorkspaceRoot } from "@deskmvc/workspace/settings";

export type Settings = {
  workspaceName: string;
  showActivityPanel: boolean;
};

const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
const file = "settings.json";
const defaults: Settings = { workspaceName: "Administration", showActivityPanel: true };

function parseSettings(value: unknown): Settings {
  if (!value || typeof value !== "object" || !("workspaceName" in value) || !("showActivityPanel" in value) ||
      typeof value.workspaceName !== "string" || typeof value.showActivityPanel !== "boolean") {
    throw new Error("Expected a workspace name and activity panel preference.");
  }
  const workspaceName = value.workspaceName.trim();
  if (!workspaceName || workspaceName.length > 80) throw new Error("Enter a workspace name of 1–80 characters.");
  return { workspaceName, showActivityPanel: value.showActivityPanel };
}

function openWorkspace() {
  return createWorkspace(resolveWorkspaceRoot(projectRoot));
}

export async function readSettings(): Promise<Settings> {
  const workspace = await openWorkspace();
  try {
    return parseSettings(JSON.parse(await workspace.readText(file)));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return defaults;
    throw error;
  }
}

export async function saveSettings(value: unknown) {
  const settings = parseSettings(value);
  const workspace = await openWorkspace();
  const temporary = `.settings-${randomUUID()}.tmp`;
  try {
    await workspace.writeFile(temporary, JSON.stringify(settings, null, 2) + "\n");
    await workspace.rename(temporary, file);
  } finally {
    await workspace.rm(temporary, { force: true });
  }
  return settings;
}
