# Google Cloud Storage

Google Cloud Storage holds named objects in buckets. You can list files, read their bytes, or upload replacements using an authorized client. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A team app can open reports kept in shared cloud storage while keeping its local workspace small. The user's service identity determines which objects are available.

## Install

```sh
npm install @deskmvc/google-cloud-storage
```

## Usage

Set `bucketName` and configure Application Default Credentials with permission to list that bucket.

```ts
import { Storage } from "@deskmvc/google-cloud-storage";

const storage = new Storage();
const [files] = await storage.bucket(bucketName).getFiles({ maxResults: 5, autoPaginate: false });
console.log(files.map((file) => file.name));
```

Configure Google Application Default Credentials with bucket access. The response lists up to five object names.
