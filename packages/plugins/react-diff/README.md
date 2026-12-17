# React Diff Viewer

React Diff View displays unified diffs, a format that groups added and removed lines into hunks. Its parser extracts the affected files and their hunks. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A review screen can show what an edit or Git change would alter before the user accepts it. Use the parsed paths to group changes by file.

## Install

```sh
npm install @deskmvc/react-diff
```

## Usage

Set `patchText` to a unified diff, such as the output of `git diff`. The sample prints its destination filenames.

```ts
import { parseDiff } from "@deskmvc/react-diff";

const changes = parseDiff(patchText);
console.log(changes.map((file) => file.newPath));
```

Pass text in Git unified diff format. The example prints paths ready for rendering with Diff and Hunk.
