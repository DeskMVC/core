# One-Time Passwords

Time-based one-time passwords are short codes derived from a shared secret and the current time. Authenticator apps and servers can independently generate the expected code. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Use TOTP for an enrollment or verification flow that already manages account authentication. A verifier needs a synchronized clock and a protected secret associated with the account.

## Install

```sh
npm install @deskmvc/totp
```

## Usage

Store the enrolled Base32 seed in DeskMVC’s secrets manager. Call this example from a controller action. The same instance generates and verifies the code to show the expected result.

```ts
import { Secret, TOTP } from "@deskmvc/totp";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function checkEnrolledCode() {
  const secret = Secret.fromBase32(await getSecret("inventory-totp-seed"));
  const totp = new TOTP({ issuer: "Inventory", label: "demo", secret });
  return totp.validate({ token: totp.generate() });
}
```

Use an enrolled Secret. The result is 0 when the code matches the current time step. Keep secret seeds in the system keychain.
