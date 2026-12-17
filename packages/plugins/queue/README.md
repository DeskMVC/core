# Task Queue

P-Queue controls how many asynchronous tasks run at once. The package also exposes P-Retry for operations that can safely be attempted again. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop importer can queue file processing to control resource use and keep the interface responsive. Repeated attempts are useful for temporary failures when the operation can be retried safely.

## Install

```sh
npm install @deskmvc/queue
```

## Usage

The example queues two jobs and allows one at a time. Persist jobs separately if they must survive a restart.

```ts
import { Queue } from "@deskmvc/queue";

const queue = new Queue({ concurrency: 1 });
await Promise.all(["first", "second"].map((name) => queue.add(async () => console.log(name))));
```

The callbacks print first and second in that order. Queue state lives in memory.
