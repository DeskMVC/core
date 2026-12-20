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
