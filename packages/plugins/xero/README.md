# Xero

Xero exposes accounting records through a hosted API. An app uses OAuth consent to obtain access to the organizations and operations a user authorizes. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop workflow can ask the account owner to connect Xero before it reads invoices or contacts. A consent URL is the first step; the callback and token storage belong to the app.

## Install

```sh
npm install @deskmvc/xero
```

## Usage

Use the registered app's client ID and secret, with a `redirectUri` that matches the app registration.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { XeroClient } from "@deskmvc/xero";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function showConsentUrl() {
  const clientSecret = await getSecret("xero-client-secret");

  const client = new XeroClient({
    clientId,
    clientSecret,
    redirectUris: [redirectUri],
    scopes: ["offline_access", "accounting.contacts.read"],
  });
  await client.initialize();
  console.log(await client.buildConsentUrl());
}
```

Use credentials and a registered redirect URI. The resulting URL starts the Xero consent flow.
