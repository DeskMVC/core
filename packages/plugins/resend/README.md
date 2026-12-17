# Resend

Resend provides an API for sending and tracking transactional email. Its client can read outbound email activity and start new send requests. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop order or reporting tool can show the activity for messages sent by its backend. Keeping an outbox view separate from the send action helps support investigate what happened.

## Install

```sh
npm install @deskmvc/resend
```

## Usage

Set `apiKey` to a credential allowed to read email activity. The example lists email records without sending a message.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Resend } from "@deskmvc/resend";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("resend-api-key");

  const client = new Resend(apiKey);
  const { data, error } = await client.emails.list();
  if (error) throw new Error(error.message);
  console.log(data);
}
```

Use a Resend API key authorized to list email activity. The result contains recent outbound messages.
