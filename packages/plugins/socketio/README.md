# Socket.IO

Socket.IO is an application protocol for sending named events between clients and servers. Its client works with a Socket.IO server. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop progress view can listen for events from a long-running backend job and update as the job advances. Named events let one connection carry multiple kinds of updates.

## Install

```sh
npm install @deskmvc/socketio
```

## Usage

Set `endpoint` to a Socket.IO server that emits a `status` event.

```ts
import { io } from "@deskmvc/socketio";

const socket = io(endpoint);
socket.on("status", (status) => console.log(status));
```

Pass a Socket.IO server URL that sends status events. Call socket.disconnect() when the listener is no longer needed.
