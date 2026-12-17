# Amazon S3

S3 is an object store. Buckets contain objects identified by keys, often arranged under prefixes that look like paths. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop reporting app can list exports stored remotely and let users download a selected report. The SDK also supports large uploads through its upload helper.

## Install

```sh
npm install @deskmvc/s3
```

## Usage

Set `region` and `bucket`, and configure an AWS credential provider with list access. For S3-compatible services, configure the appropriate endpoint and credentials.

```ts
import { S3Client, ListObjectsV2Command } from "@deskmvc/s3";

const client = new S3Client({ region });
try {
  console.log(
    (await client.send(new ListObjectsV2Command({ Bucket: bucket, MaxKeys: 5 }))).Contents,
  );
} finally {
  client.destroy();
}
```

Configure AWS credentials with list access. The response contains up to five objects if the bucket has any.
