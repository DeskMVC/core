# Dev Server UI

Dev Server UI is a React panel for configuring local development commands and showing their current status and output. It presents the presets from Dev Server and sends user actions to the application's backend through callbacks.

## Why use it

Desktop project managers can share one server interface for adding Vite, Angular, Python, and other development services. Users can customize commands and ports, start and stop processes, restart them, open their local URLs, and inspect recent logs. The application controls project selection, polling, and the connection to its main-process server manager.

## Install

```sh
npm install @deskmvc/devserver-ui @deskmvc/devserver
```

## Usage

Use the Dev Server main-process plugin in a controller. Have the renderer fetch its state through a DeskMVC JSON action and periodically refresh it.

```tsx
import { ServerManager } from "@deskmvc/devserver-ui";
import "@deskmvc/devserver-ui/styles.css";
import { requestJson } from "@deskmvc/mvc";
import type { ServersState } from "@deskmvc/devserver";

function Servers({ servers, refresh }: {
  servers: ServersState;
  refresh: () => Promise<void>;
}) {
  return <ServerManager
    servers={servers}
    defaultDirectory="app"
    onSave={async config => {
      await requestJson("/servers/save", config);
      await refresh();
    }}
    onControl={async (id, action) => {
      await requestJson("/servers/control", { id, action });
      await refresh();
    }}
    onOpen={(serverId, path) => requestJson("/servers/open", { serverId, path })}
  />;
}
```

Implement the controller actions using the project's server manager methods and open the validated URL in the default browser. The panel displays the latest state from its props and reports rejected action promises. Set `showTitle={false}` when the surrounding screen layout already supplies the Servers heading. Select a server type when creating a definition, adjust the command and directory, then start it from the list. Automatic port assignment is selected by default. Choose Fixed to enter a stable port when needed. Once started, the server card displays its assigned localhost URL. Expand Logs to see the working directory, assigned port, and live output in the read-only Terminal plugin renderer, with ANSI colors and terminal formatting.
