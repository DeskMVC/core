# Mistral AI

Mistral provides hosted language models accessed through a JavaScript SDK. A chat request contains input messages and names the model that should answer. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop report editor can request alternative titles or short summaries and let the author choose whether to use the result. Requests travel to the hosted service.

## Install

```sh
npm install @deskmvc/mistral
```

## Usage

Provide a main-process `apiKey` and a model available in the account. The sample sends one short prompt.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Mistral } from "@deskmvc/mistral";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("mistral-api-key");

  const client = new Mistral({ apiKey });
  const response = await client.chat.complete({
    model,
    messages: [{ role: "user", content: "Suggest a report title." }],
  });
  console.log(response.choices?.[0]?.message?.content);
}
```

Pass a Mistral API key and model name available in your account. The output is the first reply.
