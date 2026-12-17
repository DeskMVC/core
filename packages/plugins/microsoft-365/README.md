# Microsoft 365

Microsoft Graph provides a common API for resources in Microsoft 365. MSAL helps obtain and refresh the tokens used for authorized Graph requests. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app that integrates with a work account can show the active profile before listing files or mail. The first call verifies that the sign-in context matches the intended account.

## Install

```sh
npm install @deskmvc/microsoft-365
```

## Usage

Configure an `authProvider` that supplies a delegated token with `User.Read` access for the signed-in user.

```ts
import { GraphClient } from "@deskmvc/microsoft-365";

const client = GraphClient.initWithMiddleware({ authProvider });
console.log(await client.api("/me").get());
```

Pass a Graph authentication provider with delegated User.Read access. The result is the signed-in user's profile.
