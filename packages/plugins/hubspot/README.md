# HubSpot

HubSpot organizes customer data into CRM objects such as contacts, companies, and deals. API results are paginated so a client can request a manageable batch. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop support tool can load the first page of records for a quick lookup and request additional pages when needed. Using record IDs keeps links to HubSpot stable.

## Install

```sh
npm install @deskmvc/hubspot
```

## Usage

Set `accessToken` to a token allowed to read contacts. The sample requests five records.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Client } from "@deskmvc/hubspot";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const accessToken = await getSecret("hubspot-access-token");

  const client = new Client({ accessToken });
  console.log((await client.crm.contacts.basicApi.getPage(5)).results.map((contact) => contact.id));
}
```

Use a token with contact read access. The response gives up to five contact IDs.
