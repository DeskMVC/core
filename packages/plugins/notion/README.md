# Notion

Notion organizes content into pages and databases. Its API exposes content that has been shared with an authorized integration. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can link a project record to planning documents maintained in Notion. Looking up a known page can confirm that the integration can see it before attempting to read its content blocks.

## Install

```sh
npm install @deskmvc/notion
```

## Usage

Provide the integration `token` and `pageId`. Share the page with the integration first.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Client } from "@deskmvc/notion";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const token = await getSecret("notion-integration-token");

  const client = new Client({ auth: token });
  const page = await client.pages.retrieve({ page_id: pageId });
  console.log(page.id);
}
```

The example reads an existing page shared with your Notion integration.
