# OpenSearch

OpenSearch is a server for indexing documents and searching or aggregating their fields. The JavaScript client sends calls to the cluster and returns the response body. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A monitoring app can query a shared search index for recent logs and let users drill into matching entries. A reusable connection keeps cluster settings in one place.

## Install

```sh
npm install @deskmvc/db-opensearch
```

## Usage

Configure an OpenSearch URL, credentials, and a trusted TLS certificate. The example assumes a `notes` index your account can read.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Client } from "@deskmvc/db-opensearch";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function searchNotes() {
  const password = await getSecret("opensearch-password");

  const client = new Client({ node: endpoint, auth: { username, password } });
  try {
    console.log(
      (await client.search({ index: "notes", body: { query: { match_all: {} } } })).body.hits.hits,
    );
  } finally {
    await client.close();
  }
}
```

Configure a trusted OpenSearch endpoint and credentials. The example returns hits from the notes index.
