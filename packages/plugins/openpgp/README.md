# OpenPGP

OpenPGP defines portable formats for encrypted messages and signed content. Armored output is text that carries the encrypted binary data. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Use it when reports need to be read by a recipient who already uses PGP tools. For example, encrypt a text export before handing it to another application.

## Install

```sh
npm install @deskmvc/openpgp
```

## Usage

Set `passphrase` from an appropriate secret source. Use a test message and passphrase for the first run.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { createMessage, encrypt } from "@deskmvc/openpgp";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function encryptReport() {
  const passphrase = await getSecret("openpgp-report-passphrase");

  const message = await createMessage({ text: "Inventory report" });
  console.log(await encrypt({ message, passwords: [passphrase] }));
}
```

Use a passphrase obtained at runtime. The output is an armored PGP message that can be decrypted with the same passphrase.
