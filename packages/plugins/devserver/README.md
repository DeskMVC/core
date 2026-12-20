# Dev Server

Dev Server manages local development commands in the Electron main process. A server definition combines an executable, arguments, automatic or fixed port assignment, and a directory relative to the project's workspace. It supports multiple independent processes and saves their definitions and logs in JSON and text files.

## Why use it

A desktop developer tool can run a frontend, API, and supporting services from the same project. Presets cover Vite, Angular, Next.js, Nuxt, Astro, npm, pnpm, Node.js, Django, Flask, FastAPI, Rails, Laravel, PHP, ASP.NET Core, Go, Spring Boot, and static files. The custom preset supports other installed commands. Each project needs its own runtime and dependencies. Presets are editable starting points for a project's actual command and entry point.

## Install

```sh
npm install @deskmvc/devserver
```

## Usage

In a main-process model, open the project directory and seed it with a Vite server for an existing frontend in `app/`. Install that project's dependencies before starting the server.

```ts
import { devServerPresets, openServers } from "@deskmvc/devserver";

const vite = devServerPresets.find(preset => preset.id === "vite")!;
const servers = await openServers("/path/to/project", {
  defaults: [{
    id: "web", name: "Frontend", directory: "app",
    command: vite.command, args: [...vite.args], portMode: "auto",
  }],
});

await servers.control("start", "web");
console.log(servers.state());
console.log(servers.link("web", "/"));
await servers.control("stop", "web");
```

The status, assigned `activePort`, URL, and latest output appear in `state()`. Automatic servers receive a free localhost port on each start, so their URL is empty while stopped. Use `references()` and `link(id, path)` to resolve links from the current assignment. Running indicates the process has spawned. Use `control("restart", id)` to restart a server and `stopAll()` when closing a project. The plugin stops managed process groups on Node shutdown and interruption, and `terminateAllServers()` is available for application shutdown hooks such as Electron's `will-quit` event. Use `save(config)` to create or edit a definition, passing an existing ID to edit it.

Definitions live in `servers.json` and logs in `logs/servers/<id>.log`. Each start records the resolved absolute working directory and assigned port. Set `portMode: "fixed"` with a specific `port` when an integration requires a stable address. Fixed ports are checked before launch and report a conflict if already occupied. Existing configurations that specify a port without a mode retain fixed-port behavior, unless the host selects `defaultPortMode: "auto"` when opening the manager. Omit the port for automatic assignment. Arguments support `{port}` and `{host}` and commands also receive PORT and HOST environment variables. An automatic server command must honor the assigned port through its flags or environment. The plugin searches project-local executable directories and the inherited PATH.

The browser-safe `@deskmvc/devserver/config` export provides presets, types, and the localhost URL helper. Pair it with [Dev Server UI](../devserver-ui) to control servers from React.
