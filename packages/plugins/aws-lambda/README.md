# AWS Lambda

AWS Lambda runs functions in the cloud when invoked. The client can discover functions and invoke an authorized function with application data. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop tool can use a small backend operation without packaging its server dependencies into the app. Listing functions is a useful read-only way to verify which region and account the app is using.

## Install

```sh
npm install @deskmvc/aws-lambda
```

## Usage

Configure the AWS region and a credential provider allowed to list functions.

```ts
import { LambdaClient, ListFunctionsCommand } from "@deskmvc/aws-lambda";

const client = new LambdaClient({ region });
try {
  console.log(
    (await client.send(new ListFunctionsCommand({ MaxItems: 5 }))).Functions?.map(
      (fn) => fn.FunctionName,
    ),
  );
} finally {
  client.destroy();
}
```

Use AWS credentials with permission to list Lambda functions in the selected region.
