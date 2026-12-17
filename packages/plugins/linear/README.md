# Linear

Linear tracks issues, projects, and teams. The JavaScript SDK reads those resources with credentials associated with an account or integration. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop project dashboard can give users a quick view of tracked work without duplicating issue records. Use the service's issue IDs if you later link the rows back to Linear.

## Install

```sh
npm install @deskmvc/linear
```

## Usage

Set `apiKey` to a key authorized to read issues in the target workspace.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { LinearClient } from "@deskmvc/linear";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const apiKey = await getSecret("linear-api-key");

  const client = new LinearClient({ apiKey });
  console.log((await client.issues({ first: 5 })).nodes.map((issue) => issue.title));
}
```

A Linear key with issue access returns up to five titles.
