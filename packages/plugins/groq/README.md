# Groq

Groq provides hosted inference for supported models. The SDK lists models and sends inference requests to the service. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can populate a model picker from the account's current catalog before submitting text for inference. Keeping discovery separate makes it easier to handle unavailable model IDs.

## Install

```sh
npm install @deskmvc/groq
```

## Usage

Set `apiKey` to a Groq account key in the main process. The example requests the catalog without a text prompt.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Groq } from "@deskmvc/groq";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("groq-api-key");

  const client = new Groq({ apiKey });
  console.log((await client.models.list()).data.map((model) => model.id));
}
```

The result lists inference models available to the configured account.
