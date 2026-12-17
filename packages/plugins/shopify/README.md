# Shopify

Shopify's Admin API exposes store data through GraphQL. A session represents an app's authorized access to a particular shop. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop inventory tool can show which shop is active before reading products. The shop identity, token, and API version need to belong to the same integration.

## Install

```sh
npm install @deskmvc/shopify
```

## Usage

Set the registered app's API key, secret, and host name, and pass an authorized `session`. The example asks only for the shop's name.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { shopifyApi, ApiVersion } from "@deskmvc/shopify";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("shopify-api-key");
  const apiSecretKey = await getSecret("shopify-api-secret");

  const api = shopifyApi({
    apiKey,
    apiSecretKey,
    scopes: ["read_products"],
    hostName,
    apiVersion: ApiVersion.July26,
    isEmbeddedApp: false,
  });
  const client = new api.clients.Graphql({ session });
  console.log(await client.request("{ shop { name } }"));
}
```

Use credentials for a configured app and an authorized shop session. The response contains the shop name.
