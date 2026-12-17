# WebDAV

WebDAV extends HTTP with ways to list and manage remote files and folders. A client sends authenticated requests to the service URL. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can browse a shared document folder hosted by an organization and fetch a selected file when needed. The server account controls which folders are visible.

## Install

```sh
npm install @deskmvc/webdav
```

## Usage

Set `endpoint` to the WebDAV root and supply an account allowed to access it.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { createClient } from "@deskmvc/webdav";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const password = await getSecret("webdav-password");

  const client = createClient(endpoint, { username, password });
  console.log(await client.getDirectoryContents("/"));
}
```

The example reads the root directory of a configured WebDAV service.
