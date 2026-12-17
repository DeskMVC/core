# MQTT

MQTT sends compact messages to a broker. Publishers write to named topics, and subscribers receive matching messages. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A device dashboard can receive sensor or equipment status updates without polling every device. The broker handles message delivery independently of the dashboard.

## Install

```sh
npm install @deskmvc/mqtt
```

## Usage

Set `brokerUrl` to an authorized MQTT broker and confirm the account can publish to `inventory/status`. The example sends a test message with acknowledgment.

```ts
import { connectAsync } from "@deskmvc/mqtt";

const client = await connectAsync(brokerUrl);
try {
  await client.publishAsync("inventory/status", "ready", { qos: 1 });
} finally {
  await client.endAsync();
}
```

Pass a configured MQTT broker URL. The publish completes after the broker acknowledges this message.
