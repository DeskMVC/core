# WebSocket

WebSocket keeps a connection open so either side can send messages without starting a new request. The `ws` library provides Node-compatible client and server classes. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop dashboard can receive ongoing progress or status updates from a service. Close or reconnect the socket as the view and the connection state change.

## Install

```sh
npm install @deskmvc/websocket
```

## Usage

Set `socketUrl` to a server that sends messages. Use `wss://` for an encrypted remote connection.

```ts
import { WebSocket } from "@deskmvc/websocket";

const socket = new WebSocket(socketUrl);
socket.on("message", (message) => console.log(message.toString()));
```

Use a WebSocket server URL you control. Incoming messages reach the callback until the connection is closed.
