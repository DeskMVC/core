# Azure Storage

Azure Blob Storage organizes objects called blobs inside containers. The client exposes operations such as listing, reading, and uploading blobs. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop tool can browse archived exports or show available attachments from cloud storage. Treat the connection string as sensitive because it grants access according to its credentials.

## Install

```sh
npm install @deskmvc/azure-storage
```

## Usage

Set `containerName` to an existing container and retrieve its authorized `connectionString` in the main process.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { BlobServiceClient } from "@deskmvc/azure-storage";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function runExample() {
  const connectionString = await getSecret("azure-storage-connection-string");

  const service = BlobServiceClient.fromConnectionString(connectionString);
  const container = service.getContainerClient(containerName);
  for await (const blob of container.listBlobsFlat()) console.log(blob.name);
}
```

Use a connection string stored in the main process and an existing container. The loop prints blob names.
