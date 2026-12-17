# Global Shortcuts

Global shortcuts are key combinations registered with the operating system. They can trigger an application command when its window is unfocused. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop reference tool can let a user open a search or quick-entry view from another app. Another program or the operating system may already reserve the chosen keys.

## Install

```sh
npm install @deskmvc/shortcuts
```

## Usage

Register after Electron is ready. The example uses a platform-aware modifier and reports registration failure so the user can choose a different combination.

```ts
import { globalShortcut } from "@deskmvc/shortcuts";

const shortcut = "CommandOrControl+Shift+I";
if (!globalShortcut.register(shortcut, () => console.log("Open inventory")))
  throw new Error("Shortcut unavailable");
```

Register after Electron is ready. Unregister the shortcut on app shutdown or when the user disables it.
