# Model Context Protocol

The Model Context Protocol lets a client discover capabilities such as tools exposed by a server. This package includes both a client transport and a server class. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop integration can discover actions offered by an approved service without hardcoding a list. Keep tool selection and calls under your app's control so users can see what actions are available.

## Install

```sh
npm install @deskmvc/mcp
```

## Usage

Set `endpoint` to a trusted server that supports Streamable HTTP. The example connects, lists tool names, and closes the session.

```ts
import { Client, StreamableHTTPClientTransport } from "@deskmvc/mcp";

const client = new Client({ name: "inventory", version: "1.0.0" });
await client.connect(new StreamableHTTPClientTransport(new URL(endpoint)));
try {
  console.log((await client.listTools()).tools.map((tool) => tool.name));
} finally {
  await client.close();
}
```

Use a trusted MCP endpoint. The example lists server-advertised tool names, keeping selection and invocation under your application's control.
