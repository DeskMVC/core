# Stripe

Stripe exposes payment, billing, and customer records through its API. Account credentials determine whether the SDK works with test or live data. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A trusted desktop support app can look up customer records while the organization's backend manages payments. Test-mode data is suitable for developing and demonstrating the screen.

## Install

```sh
npm install @deskmvc/stripe
```

## Usage

Set `apiKey` to a test-mode key allowed to list customers. Add sample customers in test mode to see results.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Stripe } from "@deskmvc/stripe";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("stripe-test-api-key");

  const stripe = new Stripe(apiKey);
  console.log((await stripe.customers.list({ limit: 3 })).data.map((customer) => customer.id));
}
```

Use a test-mode key from the main process. The example reads up to three customer IDs.
