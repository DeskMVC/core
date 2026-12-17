# OPC UA

OPC UA exposes industrial data through named nodes. A client opens a session to read values, browse the server, or subscribe to changes. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop monitor can read a controller's current value without talking to the underlying fieldbus directly. Server trust and credential settings decide which data the session may read.

## Install

```sh
npm install @deskmvc/opcua
```

## Usage

Set `endpoint` and `nodeId` to an authorized OPC UA server and node. Use the server's required security and authentication settings when creating a client and a session.

```ts
import { OPCUAClient, AttributeIds } from "@deskmvc/opcua";

const client = OPCUAClient.create({});
await client.connect(endpoint);
try {
  const session = await client.createSession();
  try {
    console.log((await session.read({ nodeId, attributeId: AttributeIds.Value })).value.value);
  } finally {
    await session.close();
  }
} finally {
  await client.disconnect();
}
```

Configure endpoint trust and authentication for your server. The example reads the value of an authorized node.
