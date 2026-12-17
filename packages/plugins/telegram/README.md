# Telegram

Telegram's Bot API lets an application receive or send messages as a registered bot. The grammY client exposes these operations and can handle update routing. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop tool can check which account it is connected to before enabling notifications or commands. A profile lookup verifies the bot identity without sending a chat message.

## Install

```sh
npm install @deskmvc/telegram
```

## Usage

Set `token` to a bot token retrieved from your app's secret storage.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Bot } from "@deskmvc/telegram";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function readBotProfile() {
  const token = await getSecret("telegram-bot-token");

  const bot = new Bot(token);
  console.log((await bot.api.getMe()).username);
}
```

Use a bot token from the main process. The output is its Telegram username.
