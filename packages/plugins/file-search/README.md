# File Search

Fast Glob finds paths using glob patterns such as `*.md`. A double asterisk can match through multiple levels of directories. The DeskMVC package makes these tools available to a main-process model.

## Why use it

In a notes app, matching filenames lets you populate a file picker or build a search index without parsing every file in a workspace. Narrow patterns keep unrelated files out of the result.

## Install

```sh
npm install @deskmvc/file-search
```

## Usage

Set `workspacePath` to the selected workspace directory and place Markdown files under `notes/`. The returned paths are relative to that directory.

```ts
import { findFiles } from "@deskmvc/file-search";

const paths = await findFiles("notes/**/*.md", { cwd: workspacePath, onlyFiles: true });
```

Pass your workspace path and get paths relative to it. The pattern matches Markdown files in notes and its subdirectories.
