# QuickBooks

QuickBooks Online stores a company's accounting data, including customers. An OAuth token authorizes requests, and the realm ID identifies the connected company. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop integration can load customer records from the accounting system instead of asking staff to enter duplicates. Start in the sandbox when developing or trying an import.

## Install

```sh
npm install @deskmvc/quickbooks
```

## Usage

Set the sandbox app credentials, current OAuth access and refresh tokens, and `realmId` for the authorized company.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { QuickBooks } from "@deskmvc/quickbooks";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function findCustomers() {
  const clientSecret = await getSecret("quickbooks-sandbox-client-secret");
  const accessToken = await getSecret("quickbooks-sandbox-access-token");
  const refreshToken = await getSecret("quickbooks-sandbox-refresh-token");

  const client = new QuickBooks(
    clientId,
    clientSecret,
    accessToken,
    false,
    realmId,
    true,
    false,
    null,
    "2.0",
    refreshToken,
  );
  client.findCustomers({ limit: 5 }, (error, response) => {
    if (error) console.error(error);
    else console.log(response);
  });
}
```

Use authorized QuickBooks sandbox credentials and a realm ID. The callback receives matching customer data or an API error.
