# Anthropic

Anthropic's API provides hosted Claude models. The SDK exposes model discovery and requests for responses, including text-generation use cases. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A DeskMVC app can use Claude to summarize reviewer notes or draft text. Before showing a model selector, check which models the configured account can access.

## Install

```sh
npm install @deskmvc/anthropic
```

## Usage

Set `apiKey` from a main-process secret. The example reads model IDs without making a generation request.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Anthropic } from "@deskmvc/anthropic";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("anthropic-api-key");

  const client = new Anthropic({ apiKey });
  console.log((await client.models.list()).data.map((model) => model.id));
}
```

The result lists model IDs available to the configured Claude account.
