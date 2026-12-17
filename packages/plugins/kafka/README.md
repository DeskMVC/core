# Apache Kafka

Kafka stores event streams in named topics. Producers append events, and consumers read them at their own pace. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop dashboard can follow inventory changes recorded by other systems or look up available reporting topics. The cluster controls which topics each client can see.

## Install

```sh
npm install @deskmvc/kafka
```

## Usage

Set `brokers` to Kafka host and port strings and configure authentication as required by the cluster.

```ts
import { Kafka } from "@deskmvc/kafka";

const admin = new Kafka({ clientId: "inventory", brokers }).admin();
await admin.connect();
try {
  console.log(await admin.listTopics());
} finally {
  await admin.disconnect();
}
```

Pass a broker list and configure authentication for your cluster as needed. The result lists available topic names.
