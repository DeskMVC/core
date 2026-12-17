# Dropbox

Dropbox exposes a remote filesystem through its API. Folder listings return file and directory metadata visible to the app's account. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An import dialog can browse a shared folder before downloading a selected document. Listing the authorized root is a useful first step when the app only has access to a restricted folder.

## Install

```sh
npm install @deskmvc/dropbox
```

## Usage

Provide an `accessToken` with metadata read access. The empty path in the example means the root accessible to your app.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Dropbox } from "@deskmvc/dropbox";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const accessToken = await getSecret("dropbox-access-token");

  const client = new Dropbox({ accessToken });
  console.log((await client.filesListFolder({ path: "" })).result.entries.map((entry) => entry.name));
}
```

Use a Dropbox token with metadata access. The output lists files and folders at the root visible to the app.
