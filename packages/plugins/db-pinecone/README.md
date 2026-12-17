# Pinecone

Pinecone manages vector indexes for similarity search. Applications send numeric embeddings, often with metadata to identify the original documents. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop search app can retrieve related records from a shared index without hosting the vector database itself. The embedding model and index dimensions must agree.

## Install

```sh
npm install @deskmvc/db-pinecone
```

## Usage

Provide a Pinecone API key allowed to read the account's indexes. The example lists the existing indexes.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Pinecone } from "@deskmvc/db-pinecone";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("pinecone-api-key");

  const client = new Pinecone({ apiKey });
  console.log(await client.listIndexes());
}
```

The response describes indexes available to the configured account.
