# PostgreSQL

PostgreSQL is an open-source relational database server with support for transactions, complex SQL queries, and JSONB alongside ordinary table columns. Use this plugin to connect a DeskMVC main-process model to PostgreSQL through a connection pool.

[PostgreSQL documentation](https://www.postgresql.org/docs/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-postgres
```

## Use

Set `DATABASE_URL` to your database connection string in the environment that launches the app.

```ts
import { connect } from "@deskmvc/db-postgres";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Set DATABASE_URL.");

const pool = await connect(connectionString);
try {
  const { rows } = await pool.query("SELECT 1 AS ok");
  console.log(rows);
} finally {
  await pool.end();
}
```

For repeated requests, reuse the pool and close it when the app shuts down. Use driver parameters for values supplied by users.
