# OpenAI

OpenAI's hosted models can summarize text and produce embeddings, which are numeric representations used to compare text by similarity. A DeskMVC app could summarize a long note for a preview and index its contents for related-note search. Call the plugin from a main-process model so credentials stay out of the renderer.

## Why use it

A note app can produce a short summary for a preview and store an embedding for related-note search. The summary can be shown as a draft for review. Requests send the selected content to the configured hosted service.

## Install

```sh
npm install @deskmvc/openai
```

## Usage

Call these functions from a controller action. The DeskMVC secrets manager retrieves `openai-api-key` from the system keychain or prompts for it on first use. Keep the client and credentials in the main process.

```ts
// app/models/ai.ts
import { connect } from "@deskmvc/openai";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function summarize(text: string) {
  const model = process.env.OPENAI_TEXT_MODEL;
  if (!model) throw new Error("Set OPENAI_TEXT_MODEL to a model available in your project.");

  const client = await connect({ apiKey: await getSecret("openai-api-key"), timeout: 20_000, maxRetries: 1 });
  const response = await client.responses.create({
    model,
    instructions: "Summarize the supplied text in one sentence.",
    input: text,
    store: false,
  });
  return response.output_text;
}

export async function embed(text: string) {
  const client = await connect({ apiKey: await getSecret("openai-api-key") });
  const response = await client.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
    encoding_format: "float",
  });
  return response.data[0]?.embedding ?? [];
}
```

Given an article or note as input, `summarize` returns generated text for a preview. `embed` returns a numeric vector that your app can store for similarity search.

A controller action can pass validated input to the model and return the generated text to the renderer:

```ts
// app/controllers/index/index.controller.ts
import type { Request, Response } from "@deskmvc/mvc";
import { SecretCancelledError } from "@deskmvc/mvc/secrets";
import { summarize } from "../../models/ai.ts";

export default class IndexController {
  async summarizeAction(req: Request, res: Response) {
    const body = req.body as { text?: unknown } | null | undefined;
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 8_000) {
      res.json({ error: "Enter between 1 and 8,000 characters." });
      return;
    }

    try {
      res.json({ summary: await summarize(text) });
    } catch (error) {
      res.json({ error: error instanceof SecretCancelledError
        ? "API key entry was cancelled."
        : "Could not generate a summary." });
    }
  }
}
```

The React view can call `requestJson("/index/summarize", { text })`. Pass SDK request options such as `{ signal, timeout: 10_000 }` as the second argument to `responses.create` or `embeddings.create`. The client exposes the SDK's native response, error, streaming, and request types.

## Credentials in distributed apps

The keychain flow is for a developer's or user's own API key. For a shared application credential, call a backend you control and have that backend call OpenAI. Keep API keys out of renderer code, view props, IPC responses, logs, and packaged configuration. Use the public operations your app needs and set input limits in the controller. When possible, return selected results and generic error messages to views.

See [OpenAI authentication guidance](https://developers.openai.com/api/reference/overview/#authentication) and the [SDK reference](https://developers.openai.com/api/reference/typescript) for configuration and request options.

For a runnable MVC application with persistent conversations, see the [OpenAI Chat example](../../../examples/openai-chat/README.md).
