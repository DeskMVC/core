# Qdrant

Qdrant stores vectors together with payload fields. A vector is an array of numbers that can represent a document or image for similarity search. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A document browser can show related notes even when their wording is different. Embeddings are generated separately, and the collection must match their dimensions.

## Install

```sh
npm install @deskmvc/db-qdrant
```

## Usage

Set the Qdrant endpoint and API key if required. The example lists collections before making a similarity query.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { QdrantClient } from "@deskmvc/db-qdrant";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("qdrant-api-key");

  const client = new QdrantClient({ url: endpoint, apiKey });
  console.log((await client.getCollections()).collections);
}
```

The response lists collections visible to the configured account.
