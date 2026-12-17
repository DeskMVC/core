# FTP

FTP transfers files through a server. Explicit FTPS adds TLS to that connection. Basic FTP supports listing directories and moving files with either protocol. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Some equipment and older services deliver reports to FTP servers. A desktop import tool can list incoming files and let the user choose what to download.

## Install

```sh
npm install @deskmvc/ftp
```

## Usage

Set `host`, `username`, and `password` for a server that supports explicit FTPS. The sample lists the initial directory.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Client } from "@deskmvc/ftp";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function listRemoteFiles() {
  const password = await getSecret("ftps-password");

  const client = new Client();
  try {
    await client.access({ host, user: username, password, secure: true });
    console.log((await client.list()).map((entry) => entry.name));
  } finally {
    client.close();
  }
}
```

Use a server that accepts explicit FTPS and credentials from the main process. The result lists names in the initial directory.
