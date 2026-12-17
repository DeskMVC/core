# ClickHouse

ClickHouse stores data by column to run analytical queries over large tables. The client can return rows as JSON objects or stream results in other formats. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A report viewer can aggregate many events by date or region while leaving the source records in the database. Keep large result sets bounded or stream them instead of loading them all at once.

## Install

```sh
npm install @deskmvc/db-clickhouse
```

## Usage

Set `endpoint`, `username`, and `password` for your database. The sample checks the connection with a query that needs no table.

Call this example from a DeskMVC controller action or a main-process model it calls. DeskMVC prompts for the credential on first use and stores it in the system keychain.

```ts
import { createClient } from "@deskmvc/db-clickhouse";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function checkClickHouseConnection() {
  const password = await getSecret("clickhouse-password");

  const client = createClient({ url: endpoint, username, password });
  try {
    const rows = await client.query({ query: "SELECT 1 AS ok", format: "JSONEachRow" });
    console.log(await rows.json());
  } finally {
    await client.close();
  }
}
```

Pass the ClickHouse server URL and credentials. The query returns one row with an ok value of 1.
