# Slack

Slack's Web API gives authorized apps access to workspace resources such as channels and messages. The available operations depend on the token's scopes. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop workflow can look up the workspace a user is connected to before showing channel selection or message actions. Use the token scope that matches each operation.

## Install

```sh
npm install @deskmvc/slack
```

## Usage

Pass a Slack token from the main process. The example checks which workspace it belongs to.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { WebClient } from "@deskmvc/slack";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const token = await getSecret("slack-api-token");

  const client = new WebClient(token);
  console.log((await client.auth.test()).team);
}
```

A Slack token supplied by the main process determines which workspace and operations are available.
