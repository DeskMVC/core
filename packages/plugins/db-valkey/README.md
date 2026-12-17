# Valkey

Valkey is an open-source, in-memory data store that supports data types such as lists, hashes, and streams. Use it for workloads such as caches, counters, and message queues. This plugin returns a connected Valkey client for use in the DeskMVC main process.

## Why use it

A desktop frontend backed by Valkey can keep short-lived counters, cached results, or shared messages accessible to multiple processes. Choose whether those values can be recreated before using this store for a new workflow.

[Valkey documentation](https://valkey.io/topics/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-valkey
```

## Usage

Call `getSecret` from a desktop controller action or its model. On first use, enter a Valkey connection URI in the masked prompt, including credentials if required. DeskMVC saves it in the system keychain. For a local server with default settings, use `redis://127.0.0.1:6379`.

```ts
import { connect } from "@deskmvc/db-valkey";
import { getSecret } from "@deskmvc/mvc/secrets";

const client = await connect(await getSecret("valkey-url"));
try {
  console.log(await client.ping());
} finally {
  await client.quit();
}
```

A reachable server returns `PONG`. A desktop app can then use the same client to store temporary results such as a recently fetched inventory count.

Reuse the client across operations and call `quit()` when the app shuts down.
