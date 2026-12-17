# DynamoDB

DynamoDB is a managed AWS database that retrieves items by key. The document client maps ordinary JavaScript objects to DynamoDB's attribute representation. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An inventory app with a known item ID can fetch one product directly. Efficient access depends on choosing the table's key structure around the queries the app needs.

## Install

```sh
npm install @deskmvc/db-dynamodb
```

## Usage

Use an existing `Inventory` table whose partition key is a string called `id`. Configure the AWS region and credentials with permission to read the item.

```ts
import { DynamoDBClient, DynamoDBDocumentClient, GetCommand } from "@deskmvc/db-dynamodb";

const base = new DynamoDBClient({ region });
const client = DynamoDBDocumentClient.from(base);
try {
  const result = await client.send(
    new GetCommand({ TableName: "Inventory", Key: { id: "notebook" } }),
  );
  console.log(result.Item);
} finally {
  base.destroy();
}
```

Use a configured AWS credential provider and an existing table with an id key. The output is the matching item if present.
