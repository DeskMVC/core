# Google Gemini

Google Gemini is a family of hosted models for generating and analyzing content. The Google Gen AI client sends a request to the chosen model. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A reporting tool can offer draft headings or summaries that users can review. The service processes the submitted content outside the desktop app.

## Install

```sh
npm install @deskmvc/gemini
```

## Usage

Set `apiKey` and choose a `model` available to your account. The example sends a short prompt so you can inspect the response shape.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { GoogleGenAI } from "@deskmvc/gemini";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("gemini-api-key");

  const client = new GoogleGenAI({ apiKey });
  const result = await client.models.generateContent({
    model,
    contents: "Write a one-line heading for an inventory report.",
  });
  console.log(result.text);
}
```

Choose a Gemini model available to your account. The output is generated heading text.
