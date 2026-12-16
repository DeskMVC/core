# PostgreSQL

PostgreSQL is an open-source relational database server with support for transactions, complex SQL queries, and JSONB alongside ordinary table columns. Use this plugin to connect a DeskMVC main-process model to PostgreSQL through a connection pool.

[PostgreSQL documentation](https://www.postgresql.org/docs/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-postgres
```

## Use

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

For repeated requests, reuse the pool and close it when the app shuts down. Use driver parameters for values supplied by users.
