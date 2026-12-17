# Twilio

Twilio provides hosted communication APIs for supported messaging and voice operations. An account SID identifies the account used by the client. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop support tool can read account status before offering communication actions. A metadata check is useful while setting up credentials and does not contact a recipient.

## Install

```sh
npm install @deskmvc/twilio
```

## Usage

Use the Twilio `accountSid` and authorized `authToken`. The account must be visible to the credentials.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { createClient } from "@deskmvc/twilio";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const authToken = await getSecret("twilio-auth-token");

  const client = createClient(accountSid, authToken);
  const account = await client.api.v2010.accounts(accountSid).fetch();
  console.log(account.status);
}
```

Use Twilio account credentials from the main process. The example reads account status without sending a message.
