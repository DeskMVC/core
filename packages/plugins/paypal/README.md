# PayPal

PayPal exposes checkout orders as API objects. The server SDK uses authorized client credentials to read or manage those orders. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A trusted desktop support screen can show what a checkout order currently contains before anyone takes a payment action. Sandbox queries are useful for developing the workflow with sample transactions.

## Install

```sh
npm install @deskmvc/paypal
```

## Usage

Use sandbox client credentials and an existing sandbox `orderId`. The example fetches the order without capturing payment.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Client, Environment, OrdersController } from "@deskmvc/paypal";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const clientSecret = await getSecret("paypal-sandbox-client-secret");

  const client = new Client({
    environment: Environment.Sandbox,
    clientCredentialsAuthCredentials: { oAuthClientId: clientId, oAuthClientSecret: clientSecret },
  });
  const orders = new OrdersController(client);
  console.log((await orders.getOrder({ id: orderId })).result);
}
```

Use sandbox credentials and an existing sandbox order ID. The example reads order details.
