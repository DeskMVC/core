# Sentry

Sentry collects errors and diagnostic context. The Electron SDK can connect main-process diagnostics to a configured Sentry project. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A support team can group repeated crashes and find the component that failed. Error reporting can transmit application details, so configure what the app is allowed to collect and when reporting is enabled.

## Install

```sh
npm install @deskmvc/sentry
```

## Usage

Set `dsn` to the configured project DSN. The example initializes the client and adds a component tag without deliberately throwing an error.

```ts
import { init, setTag } from "@deskmvc/sentry";

init({ dsn });
setTag("component", "reporting");
```

Initialize in the main process using the project's DSN. Review configuration and preferences before enabling remote error reports.
