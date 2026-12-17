# Replicate

Replicate hosts machine-learning models that can be queried by their owner and name. A prediction is an execution of a model on a given input. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop app can show the model metadata before offering a generation action. This lets the app distinguish discovery from running a model that may use service credits.

## Install

```sh
npm install @deskmvc/replicate
```

## Usage

Set `token` to a Replicate API token. The example fetches metadata for one public model.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { Replicate } from "@deskmvc/replicate";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const token = await getSecret("replicate-api-token");

  const client = new Replicate({ auth: token });
  console.log((await client.models.get("black-forest-labs", "flux-schnell")).name);
}
```

Use a Replicate token from the main process. The example reads model metadata without starting an inference job.
