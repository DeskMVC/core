# OpenTelemetry

OpenTelemetry records application behavior as traces, metrics, and related context. A span describes the duration and outcome of one operation inside a trace. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop diagnostics tool can instrument report generation so slow steps can be identified. Your app decides what is exported and which data is safe to include.

## Install

```sh
npm install @deskmvc/telemetry
```

## Usage

The example creates a short span and shuts down the SDK. Configure an exporter if you want to examine trace data outside the process.

```ts
import { NodeSDK, trace } from "@deskmvc/telemetry";

const sdk = new NodeSDK();
sdk.start();
const span = trace.getTracer("inventory").startSpan("load-report");
span.end();
await sdk.shutdown();
```

Configure an exporter for your environment if you want to collect the generated spans outside the app.
