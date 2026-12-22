# @deskmvc/state

A small, typed React state layer used by the [DeskMVC](https://deskmvc.com) renderer. It provides a shared platform state and the data returned by the current controller action through React context. Each mounted scope owns its own state.

## Installation

```sh
npm install @deskmvc/state react@19 react-dom@19
```

The package ships TypeScript source and requires a React-compatible toolchain that transpiles it. DeskMVC MVC already uses this package internally.

See the [state package reference](https://deskmvc.com/docs/state) and [MVC core concepts](https://deskmvc.com/docs/core-concepts).

## Quick start

Create a typed state factory and mount a scope in your React renderer. This example also works in a standalone React application.

```tsx
import { createRoot } from "react-dom/client";
import { createState } from "@deskmvc/state";

type PlatformState = { count: number };
type ActionData = { title: string };

const state = createState<PlatformState>();
const root = createRoot(document.getElementById("root")!);

const scope = state.createScope({ count: 0 }, render);
scope.setAction({ title: "Counter" });

function Counter() {
  const { count } = state.usePlatform();
  const { title } = state.useAction<ActionData>();

  return (
    <button
      onClick={() =>
        scope.platform.update(previous => ({
          ...previous,
          count: previous.count + 1,
        }))
      }
    >
      {title}: {count}
    </button>
  );
}

function render() {
  root.render(scope.provide(<Counter />));
}

render();

// Call on application teardown:
// scope.dispose();
// root.unmount();
```

The scope's platform update callback triggers a render. The React hooks consume the latest values supplied by `scope.provide()`.

## State lifetimes

- **Platform state** is shared by components within the scope and survives changes to the active action. Use it for application-level renderer data.
- **Action data** represents the active controller response. The host replaces or clears it when the current action changes.
- **Local component state** can still use React's `useState` for temporary UI interactions. See [Interactive Views](https://deskmvc.com/docs/interactive-views).

State values are typed as deeply readonly. Return updated objects instead of mutating existing values. State is held in memory, so persistence and synchronization with external data sources are handled by the host application.

## API

| API | Description |
| --- | --- |
| `createState<State>()` | Creates a state factory with scoped React contexts and typed hooks. |
| `state.createScope(initialPlatform, onPlatformChange)` | Creates an independent scope with initial platform data and an update callback. |
| `state.usePlatform()` | Reads the current platform state inside a mounted scope. |
| `state.useAction<Props>()` | Reads active action data. Throws when no action data is available. |
| `scope.platform.get()` | Reads platform data outside a React component. |
| `scope.platform.update(updater)` | Replaces platform data using an updater and invokes the change callback. |
| `scope.setAction(data)` | Sets action data, or clears it with `undefined`. The host is responsible for rendering afterward. |
| `scope.provide(children)` | Wraps a React tree in the scope's providers. |
| `scope.dispose()` | Clears action data and disables subsequent platform updates. |

The package also exports `ReadonlyData<T>`, `Platform`, and `PlatformAccess<State>` for typing application state and scope access.

## Integration with DeskMVC

The MVC runtime creates a state scope for each mounted renderer and manages action data as navigation and controller responses arrive. Standard scaffolded applications receive action data through React view props. A custom renderer can supply its own `createState` factory to `mountApp` when it needs application-wide platform state and access to these hooks.

See [Rendering Views](https://deskmvc.com/docs/views) and [Streaming Responses](https://deskmvc.com/docs/streaming-responses).

## License

MIT · [DeskMVC documentation](https://deskmvc.com/docs) · [Source code](https://github.com/DeskMVC/core)
