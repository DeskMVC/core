# Logging

Pino writes structured logs with named fields alongside each message. The optional rotation transport can split a long-running log into multiple files. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An inventory app can log import counts and errors so support can filter entries by event or severity during troubleshooting. Include relevant IDs and numbers and keep credentials out of log fields.

## Install

```sh
npm install @deskmvc/logging
```

## Usage

The example creates an inventory logger and records the number of items loaded.

```ts
import { createLogger } from "@deskmvc/logging";

const logger = createLogger({ name: "inventory" });
logger.info({ count: 4 }, "Inventory loaded");
```

The logger writes a JSON message with the event and count. Configure the pino-roll transport for file rotation where needed.
