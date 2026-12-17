# Salesforce

Salesforce stores business data in objects such as Account and Contact. SOQL queries select fields and filter records from those objects. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop CRM companion can display account names without copying every Salesforce property into a local database. The returned IDs can link the view back to the source records.

## Install

```sh
npm install @deskmvc/salesforce
```

## Usage

Provide an authorized `instanceUrl` and `accessToken` with permission to query accounts.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Connection } from "@deskmvc/salesforce";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const accessToken = await getSecret("salesforce-access-token");

  const connection = new Connection({ instanceUrl, accessToken });
  console.log((await connection.query("SELECT Id, Name FROM Account LIMIT 5")).records);
}
```

Use an authorized Salesforce instance and token. The example returns up to five account names and IDs.
