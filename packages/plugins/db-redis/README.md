# Redis

Redis is an in-memory data store with types such as hashes, sets, and streams. It is commonly used for caches, counters, and messaging. This plugin returns a connected Redis client for use in the DeskMVC main process.

[Redis documentation](https://redis.io/docs/latest/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-redis
```

## Use

Set `REDIS_URL` to your server URL. For a local server with default settings, use `redis://127.0.0.1:6379`.

```ts
import { connect } from "@deskmvc/db-redis";

const url = process.env.REDIS_URL;
if (!url) throw new Error("Set REDIS_URL.");

const client = await connect(url);
try {
  console.log(await client.ping());
} finally {
  await client.quit();
}
```

Reuse the client across operations and call `quit()` when the app shuts down.
