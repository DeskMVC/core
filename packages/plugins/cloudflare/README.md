# Cloudflare

Cloudflare provides network and security services for websites. A zone represents a domain configured in an account. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop operations dashboard can show which domains are managed through the connected account before offering actions for a selected domain. The token limits which zones are visible.

## Install

```sh
npm install @deskmvc/cloudflare
```

## Usage

Provide a Cloudflare API token with permission to list the intended zones. The client can iterate through pages.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Cloudflare } from "@deskmvc/cloudflare";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiToken = await getSecret("cloudflare-api-token");

  const cloudflare = new Cloudflare({ apiToken });
  for await (const zone of cloudflare.zones.list()) console.log(zone.name);
}
```

The loop lists only zones visible to the provided Cloudflare API token.
