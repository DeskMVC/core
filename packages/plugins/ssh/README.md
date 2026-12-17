# SSH and SFTP

SSH makes an authenticated encrypted connection to another computer. The same connection can carry a shell or provide secure file transfer using SFTP. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop tool can access an authorized lab machine or copy reports to a known host. Matching the server’s fingerprint before authenticating helps ensure the app reached the intended host.

## Install

```sh
npm install @deskmvc/ssh
```

## Usage

Set the authorized host, username, private key, and expected SHA-256 fingerprint in the format expected by ssh2. The example connects and then disconnects.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { ssh } from "@deskmvc/ssh";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function connectToHost() {
  const privateKey = (await getSecret("ssh-private-key")).replaceAll("\\n", "\n");

  const client = new ssh.Client();
  client.on("ready", () => {
    console.log("Connected");
    client.end();
  });
  client.on("error", (error) => console.error(error));
  client.connect({
    host,
    username,
    privateKey,
    hostHash: "sha256",
    hostVerifier: (fingerprint: string) => fingerprint === knownFingerprint,
  });
}
```

Pass a trusted host fingerprint and credentials from the main process. The ready callback runs after authentication and closes the connection.
