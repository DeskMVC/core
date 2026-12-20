# Terminal

A pseudo-terminal gives a child process the terminal interface it expects for prompts, colors, and interactive input. This package connects the native session to xterm-compatible renderer tools. Keep the native session in the main process and the terminal view in the renderer.

## Why use it

A DeskMVC developer tool can show an interactive shell for an explicitly selected project folder. The main process owns the shell and the renderer receives terminal data through the app's IPC interface.

## Install

```sh
npm install @deskmvc/terminal
```

## Usage

Set `shellPath` to an approved system shell. To render its output, use the Terminal export from `@deskmvc/terminal/renderer`, import `@deskmvc/terminal/styles.css` in the renderer, and forward user input through your controller. For read-only output such as server logs, set the renderer's `disableStdin` option to `true`. The renderer also exports `FitAddon` to size the terminal to its container.

```ts
import { spawn } from "@deskmvc/terminal";

const session = spawn(shellPath, [], { cols: 80, rows: 24 });
session.onData((data) => console.log(data));
```

Pass an approved shell executable. Forward onData to an xterm view through the app's narrow IPC interface, and call session.kill() when the terminal closes.
