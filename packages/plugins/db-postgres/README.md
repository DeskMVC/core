# PostgreSQL

PostgreSQL is an open-source relational database server with support for transactions, complex SQL queries, and JSONB alongside ordinary table columns. Use this plugin to connect a DeskMVC main-process model to PostgreSQL through a connection pool.

## Why use it

A shared app can put order or task records in PostgreSQL so multiple authorized clients work from the same data. A connection pool reuses connections across requests instead of opening a new one each time.

[PostgreSQL documentation](https://www.postgresql.org/docs/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-postgres
```

## Usage

Call `getSecret` from a desktop controller action or its model. On first use, enter a PostgreSQL connection URI in the masked prompt, including credentials if required. DeskMVC saves it in the system keychain.

```ts
import { connect } from "@deskmvc/db-postgres";
import { getSecret } from "@deskmvc/mvc/secrets";

const pool = await connect(await getSecret("postgres-url"));
try {
  const { rows } = await pool.query("SELECT 1 AS ok");
  console.log(rows);
} finally {
  await pool.end();
}
```

The query returns `[{ ok: 1 }]`. In an app that tracks orders, you can replace it with a parameterized query for the current customer's orders.

For repeated requests, reuse the pool and close it when the app shuts down. Use driver parameters for values supplied by users.
