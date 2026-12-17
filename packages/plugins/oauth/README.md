# OAuth

OAuth lets an app request limited access to a service. OpenID Connect adds a way to identify the user. Discovery retrieves the identity provider's endpoints and capabilities. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can use the provider's sign-in flow so users enter their credentials at the service. Use the provider's documented authorization flow and validate what comes back.

## Install

```sh
npm install @deskmvc/oauth
```

## Usage

Set `issuerUrl` to the provider's issuer and `clientId` to the registered app identifier. The example retrieves metadata before any user signs in.

```ts
import { openid } from "@deskmvc/oauth";

const config = await openid.discovery(new URL(issuerUrl), clientId);
console.log(config.serverMetadata().issuer);
```

The call verifies discovery metadata for the configured issuer. Use PKCE and a registered redirect URI to complete an app sign-in.
