# Amazon Bedrock

Amazon Bedrock provides hosted foundation models through an AWS-managed API. The runtime client sends model-specific requests or uses the common conversation interface. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop report editor can offer a generation feature using an organization's AWS configuration. Available models and permissions depend on that environment.

## Install

```sh
npm install @deskmvc/bedrock
```

## Usage

Set `region` and `modelId` for a model supporting Converse. Configure a credential provider allowed to invoke that model.

```ts
import { BedrockRuntimeClient, ConverseCommand } from "@deskmvc/bedrock";

const client = new BedrockRuntimeClient({ region });
try {
  const response = await client.send(
    new ConverseCommand({
      modelId,
      messages: [{ role: "user", content: [{ text: "Suggest a concise report heading." }] }],
    }),
  );
  console.log(response.output?.message?.content);
} finally {
  client.destroy();
}
```

Configure AWS credentials and a model ID available in the chosen region. The result contains the model's reply.
