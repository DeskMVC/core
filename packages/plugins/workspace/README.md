# Workspace

A DeskMVC workspace is a directory for app data such as Markdown notes, JSON files, and attachments. This plugin gives main-process models a workspace-relative API for reading, writing, and listing files. It uses Node.js filesystem operations under the hood.

## Why use it

A notes or project app can keep its files together in a user-selected workspace and refer to them by paths relative to that directory. This keeps app data easy to browse without scattering it across unrelated folders.

[DeskMVC package settings](../../../README.md#package-settings) · [Node.js filesystem documentation](https://nodejs.org/api/fs.html)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/workspace
```

## Usage

Open a workspace by passing a directory to `createWorkspace`. To use the project default, resolve it from the app directory with `resolveWorkspaceRoot`.

```ts
// app/models/notes.ts
import { fileURLToPath } from "node:url";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveWorkspaceRoot } from "@deskmvc/workspace/settings";

export async function saveWelcomeNote() {
  const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
  const workspace = await createWorkspace(resolveWorkspaceRoot(projectRoot));
  await workspace.mkdir("notes", { recursive: true });
  await workspace.writeFile("notes/welcome.md", "# Welcome\n");
  return workspace.readText("notes/welcome.md");
}
```

The example creates `notes/welcome.md` inside the workspace and reads back the string `# Welcome` followed by a newline.

The default root is `:project/workspace`. To change it, set `settings.workspace.rootPath` in `app.ts` and pass `config.settings.workspace` as the second argument to `resolveWorkspaceRoot`. Use workspace-relative paths with forward slashes for file operations.

Managed DeskMVC applications use the trusted host's `DESKMVC_WORKSPACE_ROOT` for the default workspace. Project-relative workspace overrides resolve from the managed data root. Absolute overrides are restricted by the host's OS-level write boundary. The workspace API validates individual paths; arbitrary application code and native subprocesses require the host isolation policy.
