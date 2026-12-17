# SendGrid

SendGrid accepts email through a service API and returns response metadata for accepted requests. Its API key grants the ability to send on behalf of configured senders. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop reporting app can send a link or notification after a user approves it. Have the application show which address will receive the message and capture the service result for troubleshooting.

## Install

```sh
npm install @deskmvc/sendgrid
```

## Usage

Supply an authorized `apiKey`, your verified sender, and an intended recipient. Use your own test address for the first send.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { mail } from "@deskmvc/sendgrid";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function sendInventoryEmail() {
  const apiKey = await getSecret("sendgrid-api-key");

  mail.setApiKey(apiKey);
  const [response] = await mail.send({
    to: recipient,
    from: verifiedSender,
    subject: "Inventory ready",
    text: "The new report is available.",
  });
  console.log(response.statusCode);
}
```

Use a verified sender address and a recipient you intend to contact. A 202 response means SendGrid accepted the message.
