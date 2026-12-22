# @deskmvc/mvc

The desktop MVC runtime for [DeskMVC](https://deskmvc.com). Build Electron applications with TypeScript controllers and models in the main process and React views in the renderer. The framework discovers controllers and views, routes requests, and delivers action responses over Electron IPC.

- File-based controller and view discovery, including nested controllers.
- In-memory navigation and reusable React layouts.
- JSON actions for interactive forms and data requests.
- Streaming view updates through repeated action responses.
- OS keychain integration for application secrets.
- Shared Electron launcher, preload bridge, Vite renderer build, and TypeScript configuration.

## Installation

The recommended way to start a project is the CLI, using Node.js 26.

```sh
npm install --global @deskmvc/cli
deskmvc new my-project
```

For an existing project, install the runtime and its React peers.

```sh
npm install @deskmvc/mvc react@19 react-dom@19
```

DeskMVC ships TypeScript source. The starter configures Electron's main-process TypeScript loader, Vite, and the TypeScript checker for you. Use a compatible toolchain if integrating manually.

See the [quickstart](https://deskmvc.com/docs/quickstart) and [package reference](https://deskmvc.com/docs/mvc).

## Your first controller and view

A DeskMVC project organizes its application code by controller.

```text
app.ts
app/
  controllers/
    index/
      index.controller.ts
      index.tsx
  models/
  Layout.tsx
  styles.css
```

Create `app/controllers/index/index.controller.ts`.

```ts
import type { Request, Response } from "@deskmvc/mvc";

export default class IndexController {
  indexAction(_req: Request, res: Response) {
    res.send({ message: "Hello from DeskMVC" });
  }

  greetAction(req: Request, res: Response) {
    const name = req.params.name ?? "world";
    res.json({ message: `Hello, ${name}!` });
  }
}
```

Create `app/controllers/index/index.tsx`.

```tsx
import { useState } from "react";
import { requestJson } from "@deskmvc/mvc";

export default function Home({ message }: { message: string }) {
  const [greeting, setGreeting] = useState(message);

  async function greet() {
    const result = await requestJson<{ message: string }>(
      "/index/greet?name=Ada",
    );
    setGreeting(result.message);
  }

  return (
    <main>
      <h1>{greeting}</h1>
      <button onClick={greet}>Say hello</button>
    </main>
  );
}
```

Run `npm run dev` inside the generated project. The initial route is `/`, which calls `IndexController.indexAction`.

Put database, filesystem, and other business operations in models called by controllers. Keep transient interaction state in React views. See [Controllers and Actions](https://deskmvc.com/docs/controllers), [Models](https://deskmvc.com/docs/models), and [Views](https://deskmvc.com/docs/views).

## Routing and navigation

| Route | Controller | Action | View |
| --- | --- | --- | --- |
| `/` | `index/index.controller.ts` | `indexAction` | `index/index.tsx` |
| `/posts` | `posts/posts.controller.ts` | `indexAction` | `posts/index.tsx` |
| `/posts/edit?id=42` | `posts/posts.controller.ts` | `editAction` | `posts/edit.tsx` |
| `/screens/settings` | `screens/settings/settings.controller.ts` | `indexAction` | `screens/settings/index.tsx` |

Paths in the table are relative to `app/controllers/`. Exact controller paths take precedence over matching parent actions. Controller classes and views use default exports.

Call `navigate("/posts/edit?id=42")` from the renderer to open a view. Actions receive query values in `req.params` and caller-supplied data in `req.body`. Validate request data before using it in main-process operations.

Explore [Routing and Navigation](https://deskmvc.com/docs/routing-and-navigation).

## Action responses

| API | Purpose |
| --- | --- |
| `res.send(props)` | Sends an object as props to the active React view. May be called repeatedly to stream updates. |
| `res.json(data)` | Returns a single JSON response to a caller. |
| `requestJson<Data>(path, body?)` | Calls a JSON action from the renderer and returns its data. Rejects if the action fails or returns another response kind. |
| `navigate(path)` | Navigates to a view route in the renderer. |

Each dispatched action gets a new controller instance. An action must send a response. A JSON response must be the action's only response. See [Interactive Views](https://deskmvc.com/docs/interactive-views) and [Streaming Responses](https://deskmvc.com/docs/streaming-responses).

## Layouts and application configuration

Default-export a React layout that accepts `children` from `app/Layout.tsx` to wrap application views. A controller can supply its own `Layout.tsx`, and nested controllers inherit the nearest ancestor layout. Layouts remain mounted while navigating between views that share the same layout.

Use `app/styles.css` for application-wide styling. Configuration is the default export of `app.ts`.

```ts
export default {
  window: {
    title: "My App",
    confirmUnsavedChanges: true,
  },
  settings: {},
};
```

The unsaved-changes option enables a confirmation dialog when a view blocks unloading through the browser's `beforeunload` event.

Learn more in [Application Layouts](https://deskmvc.com/docs/application-layouts) and [Application Configuration](https://deskmvc.com/docs/application-configuration).

## Secrets

Retrieve a credential inside a desktop controller action or a model it calls.

```ts
import { getSecret } from "@deskmvc/mvc/secrets";

const apiKey = await getSecret("service-api-key");
```

The runtime retrieves the value from the operating system's credential store and prompts for missing values. Users can save a secret for the current application or globally across DeskMVC apps under the same OS user account. Global secrets take precedence over application-specific values. Cancelling the prompt rejects with `SecretCancelledError`.

Linux requires a running Secret Service provider. Keep credentials in the main process and out of JSON responses, view props, and logs.

See [Electron credentials](https://deskmvc.com/docs/electron-credentials) and [Electron IPC](https://deskmvc.com/docs/electron-ipc).

## Public entry points

| Import | Purpose |
| --- | --- |
| `@deskmvc/mvc` | Renderer navigation, JSON requests, custom renderer mounting, view resolution, and request/response types. |
| `@deskmvc/mvc/desktop` | Controller discovery and IPC dispatch registration for custom main-process integration. |
| `@deskmvc/mvc/preload` | Electron preload bridge. |
| `@deskmvc/mvc/secrets` | Main-process credential access and secret scope utilities. |

For custom renderers, `createViewResolver` resolves views from a map of controller-relative module paths, and `mountApp` mounts the renderer with a supplied state factory, initial platform state, and render callback.

## License

MIT · [DeskMVC documentation](https://deskmvc.com/docs) · [Source code](https://github.com/DeskMVC/core)

## Build and host integration

The standard build uses the application's installed TypeScript CLI (6 or 7), including native TypeScript distributions. `@deskmvc/mvc/compiler` exports `resolveCompiler(projectRoot)`, returning the version, CLI path and native executable path when applicable. The type checker includes the application's files and the framework renderer and returns the compiler's exit status.

Use `node_modules/@deskmvc/mvc/desktop.js` as the Electron main entry, or register `registerDeskMVCLoader(app.getAppPath())` from `@deskmvc/mvc/loader` before importing application TypeScript in a custom entry. The loader handles installed and linked DeskMVC source packages. Vite resolves React and React DOM against the application's peers.

A trusted host can use `launchManagedApp` from `@deskmvc/mvc/managed` with an explicit Electron executable, `sourceRoot`, `workspaceRoot`, stable `identity`, and optional `readRoots`, native `executables`, and `network` permission. The source and dependency paths are read-only in the default managed policy. The host receives a handle after the app has loaded its visible window. Reopening the same workspace returns the existing handle. `handle.close()` requests termination and `handle.exited` resolves with the exit code and signal. Startup failures include recent stderr. Data, Electron user data and temporary files are confined to the workspace in the default macOS policy.

The default native isolation adapter (`@deskmvc/mvc/isolation`) requires macOS Seatbelt. Hosts must establish an equivalent OS-enforced boundary before supplying another platform adapter using the `isolate` option. Windows has no bundled adapter yet. Keep the runtime executable, capabilities and workspace selection under host control. Allow native executables individually. Chromium starts with `--no-sandbox` under the outer host boundary.

`@deskmvc/mvc/toolchain` provides `installedPackages(root, names)` for exact installed versions, `provisionDependencies(root, packages)` for managed dependency links, and `copyElectronRuntime(source, destination)` for preserving framework symlinks. Standalone distributions need the application manifest, source, built renderer, production dependencies and Electron runtime. Use `applicationSettingsDirectory()` from `@deskmvc/mvc/desktop` for writable app-global settings. Package with the target platform's Electron distribution. Native dependencies must be available for its architecture.

Managed secret scopes use the host-provided identity. Standalone development scopes use the project root and packaged scopes use Electron's user-data directory. Plugins share the controller's active secret context, including when linked against another copy of MVC.

## Controller and view testing

Import `dispatchController`, `createTestBridge`, and `createTestWorkspace` from `@deskmvc/mvc/testing` in tests. The controller helper dispatches the normal route and body and returns every response and the final result. The bridge implements the normal renderer dispatch interface. The workspace fixture exposes `root` and an async `dispose()` method.

```ts
import { dispatchController, createTestWorkspace } from "@deskmvc/mvc/testing";
import IndexController from "./app/controllers/index/index.controller.ts";

const workspace = await createTestWorkspace();
try {
  const { found, result } = await dispatchController({ index: IndexController }, "/");
  if (!found || result?.kind !== "view") throw new Error("Missing view response");
} finally {
  await workspace.dispose();
}
```

For Vitest view tests, use `applicationReactAliases(process.cwd())` from the testing export for `resolve.alias`, `resolve.dedupe: ["react", "react-dom"]`, `resolve.conditions: ["browser"]`, and the `jsdom` test environment. Set `window.deskMVC = createTestBridge(controllers)` in view setup. Model tests can use the Node environment and a temporary workspace. Projects needing visual tests can use Playwright screenshot assertions with committed baselines on a pinned browser and OS.

## Desktop configuration

Use the `DesktopConfig` type from `@deskmvc/mvc/desktop` for `app.ts`. Configure `window` title, icon, initial and minimum dimensions, theme, external links and `quitOnClose`; `about` for native About information; and `menu` for Electron menu templates. List renderer command IDs in `commands` and give the corresponding menu items matching IDs. Use `onDesktopCommand(callback)` in a view effect and return its cleanup function. `setDesktopCommandState({ save: true })` updates enabled state for declared commands in the focused window. Main-process lifecycle callbacks include `ready`, `suspend`, `resume` and asynchronous `beforeQuit`.

## Events

Create a named channel with `createEventChannel(name, snapshot)` from `@deskmvc/mvc/desktop`. Update model state before calling `channel.publish(data)`. On the renderer, call `subscribeEvents(name, onEvent, onSnapshot)` from `@deskmvc/mvc`. The returned `ready` promise resolves after the initial snapshot and `unsubscribe()` releases the subscription. Every update has a monotonic cursor. Reconnecting obtains a fresh model snapshot. Keep log history in a bounded model collection and include cursor-bearing log entries in its snapshot. All application renderer windows may subscribe to channels the application registers.

For source-only project creation, run `deskmvc new project-name --template blank --no-install`. The `--no-launch` option installs dependencies without opening Electron. Hosts can call `exportProjectSource(source, destination, installedPackages)` to copy the standard application source and replace local dependency specifiers with installed versions. The exported project can then install its dependencies independently. `copyElectronRuntime` validates that runtime symlinks resolve inside the distribution before copying it.

Use `createLogChannel(name, limit)` when a model needs reusable log delivery. Its `append(message, level)` keeps bounded history and publishes individual entries. In a React view, `useLogEntries(name, limit)` returns `entries` and any subscription `error`. The entries can be passed directly to the UI `LogViewer` component.

The isolation adapter rejects writable roots containing preexisting hard-linked files. Keep source and dependency roots read-only and do not let external processes alter the directory boundary during execution.

For installer generation, install Electron Forge and its DMG, ZIP and Squirrel makers as development dependencies. Export a Forge config from `forge.config.mjs` using `createForgeConfig({ appName, bundleId, authors, host })` from `@deskmvc/mvc/toolchain`. Set `host: true` for a Studio-like tool that needs a nested independent Electron runtime in the packaged app. The Forge hook restores that distribution with relative symlinks preserved. Run the standard application build before `electron-forge make` on the target operating system. Use `resolveElectronExecutable(projectRoot)` to locate the independent runtime from an installed application or managed host.

`viewTestConfig(projectRoot)` from the testing export provides the recommended Vitest browser resolution and jsdom environment as a ready-to-use configuration object.

Pass `{ authorize: sender => ... }` as the third argument of `createEventChannel` to restrict a channel to particular authenticated application windows. Authorization is checked at subscription time and before sending each update. `visualTestConfig()` supplies optional Playwright screenshot defaults, including a platform-specific snapshot path and stable viewport. Use it with Playwright's `defineConfig` and keep the browser version pinned in your project.

When staging a managed host for packaging, use `retainHostToolchain(manifest)` to keep its installed compiler and testing dependencies in the packaged production dependency graph. Electron and the Forge tooling stay in the development dependency list and the host-mode Forge hook restores Electron's runtime after pruning.
