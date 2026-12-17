# Distributed Queue

BullMQ keeps jobs and their state in Redis. A producer adds jobs to a queue, and one or more workers process them. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop import tool can hand off expensive work to a separate worker and display how many jobs are waiting. Redis and the worker can remain running while the desktop app is closed.

## Install

```sh
npm install @deskmvc/distributed-queue
```

## Usage

Set `host` and `port` for an authorized Redis instance. The sample inspects the queue named `imports`.

```ts
import { Queue } from "@deskmvc/distributed-queue";

const queue = new Queue("imports", { connection: { host, port } });
try {
  console.log(await queue.getWaitingCount());
} finally {
  await queue.close();
}
```

Pass the address of your Redis service. The count includes jobs waiting for a worker.
