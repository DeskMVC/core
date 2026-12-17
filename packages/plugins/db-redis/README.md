# Redis

Redis is an in-memory data store with types such as hashes, sets, and streams. It is commonly used for caches, counters, and messaging. This plugin returns a connected Redis client for use in the DeskMVC main process.

## Why use it

An app can cache a recent report result for a short period and return it quickly on the next request. Keep authoritative data in the system that owns it, and decide when cached values should expire or be refreshed.

[Redis documentation](https://redis.io/docs/latest/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-redis
```

## Usage

Call `getSecret` from a desktop controller action or its model. On first use, enter a Redis connection URI in the masked prompt, including credentials if required. DeskMVC saves it in the system keychain. For a local server with default settings, use `redis://127.0.0.1:6379`.

```ts
import { connect } from "@deskmvc/db-redis";
import { getSecret } from "@deskmvc/mvc/secrets";

const client = await connect(await getSecret("redis-url"));
try {
  console.log(await client.ping());
} finally {
  await client.quit();
}
```

A reachable server returns `PONG`. In a desktop app, you might reuse the connection to cache a report result for a short period.

Reuse the client across operations and call `quit()` when the app shuts down.
