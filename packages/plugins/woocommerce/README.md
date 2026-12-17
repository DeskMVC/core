# WooCommerce

WooCommerce adds product, order, and customer resources to a WordPress site. Its API gives an authorized client access to store data. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop reporting tool can read products into a review list before producing a local export. A read-scoped key is sufficient for listing products.

## Install

```sh
npm install @deskmvc/woocommerce
```

## Usage

Set `endpoint` to the store's URL with a consumer key and secret permitted to read products.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { WooCommerce } from "@deskmvc/woocommerce";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const consumerKey = await getSecret("woocommerce-consumer-key");
  const consumerSecret = await getSecret("woocommerce-consumer-secret");

  const client = new WooCommerce({ url: endpoint, consumerKey, consumerSecret, version: "wc/v3" });
  console.log((await client.get("products", { per_page: 5 })).data);
}
```

Use an authorized WooCommerce key and store URL. The example returns up to five products.
