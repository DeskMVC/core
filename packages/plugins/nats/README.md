# NATS

NATS routes messages by subject. JetStream extends it with stored streams and consumers that can read messages later. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop monitor can send small status events while another process subscribes. Use JetStream when messages need to remain available beyond the current connection.

## Install

```sh
npm install @deskmvc/nats
```

## Usage

Set `endpoint` to an authorized NATS server and ensure its permissions allow publishing to `inventory.status`.

```ts
import { connect } from "@deskmvc/nats";

const connection = await connect({ servers: endpoint });
connection.publish("inventory.status", new TextEncoder().encode("ready"));
await connection.drain();
```

Use a configured NATS endpoint and a subject your process can publish to. Draining completes pending work before disconnecting.
