# Discord

Discord bots use authenticated connections to access server events, while the REST API handles individual requests. Gateway intents describe the types of events a bot subscribes to. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A moderation or community tool can identify the bot connection before exposing actions within permitted servers. Start with only the intents the app needs.

## Install

```sh
npm install @deskmvc/discord
```

## Usage

Pass a registered Discord bot `token` from the main process. The sample connects with the guilds intent and prints the bot username.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Client, GatewayIntentBits } from "@deskmvc/discord";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function checkDiscordConnection() {
  const token = await getSecret("discord-bot-token");

  const client = new Client({ intents: [GatewayIntentBits.Guilds] });
  try {
    await client.login(token);
    console.log(client.user?.username);
  } finally {
    client.destroy();
  }
}
```

Use a registered bot token. The output is the authenticated bot account name.
