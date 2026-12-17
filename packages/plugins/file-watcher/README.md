# File Watcher

Chokidar listens to filesystem events and reports when files appear, change, or disappear. A watcher remains active until the app closes it. The DeskMVC package makes these tools available to a main-process model.

## Why use it

If notes can be edited in another application, a watcher lets your DeskMVC view refresh when the file changes. This avoids polling the directory on a timer.

## Install

```sh
npm install @deskmvc/file-watcher
```

## Usage

Set `notesPath` to an existing file or directory. After the watcher starts, save a change in another editor.

```ts
import { watch } from "@deskmvc/file-watcher";

const watcher = watch(notesPath, { ignoreInitial: true });
watcher.on("change", (path) => console.log("Reload", path));
```

Pass the notes directory. A subsequent change prints its path. Await watcher.close() when the app stops watching.
