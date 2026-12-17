# Elasticsearch

Elasticsearch stores documents in indexes and searches text by analyzing words. A search result contains hits and their metadata. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A notes app can rank matches across many records using a search cluster with a shared index. The search behaves according to the index's field mappings and analyzers.

## Install

```sh
npm install @deskmvc/db-elasticsearch
```

## Usage

Use an Elasticsearch version supported by the installed client and an API key with read access. Create a `notes` index with a searchable `body` field before running the query.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Client } from "@deskmvc/db-elasticsearch";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function searchNotes() {
  const apiKey = await getSecret("elasticsearch-api-key");

  const client = new Client({ node: endpoint, auth: { apiKey } });
  try {
    console.log(
      (await client.search({ index: "notes", query: { match: { body: "inventory" } } })).hits.hits,
    );
  } finally {
    await client.close();
  }
}
```

Use a matching Elasticsearch server, a searchable notes index and credentials from the main process. The result is the matching document hits.
