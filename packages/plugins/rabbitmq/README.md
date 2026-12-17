# RabbitMQ

RabbitMQ accepts messages into queues so producers and consumers can work independently. Durable queues can remain available after a broker restart, subject to broker and message settings. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop import workflow can queue work for a backend process and let the app remain responsive. Keep queue names and durability settings consistent with the workers that use them.

## Install

```sh
npm install @deskmvc/rabbitmq
```

## Usage

Set `brokerUrl` to an authorized RabbitMQ broker. The sample asserts that a durable `inventory` queue exists.

```ts
import { amqp } from "@deskmvc/rabbitmq";

const connection = await amqp.connect(brokerUrl);
try {
  const channel = await connection.createChannel();
  console.log(await channel.assertQueue("inventory", { durable: true }));
  await channel.close();
} finally {
  await connection.close();
}
```

The example checks or creates the inventory queue on the broker using the specified options.
