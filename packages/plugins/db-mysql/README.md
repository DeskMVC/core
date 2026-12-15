# MySQL

MySQL is a relational database server for storing and querying structured data. Tables, indexes, and transactions make it a common choice for shared application records. This plugin returns a MySQL connection pool for use in the DeskMVC main process.

[MySQL documentation](https://dev.mysql.com/doc/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-mysql
```

## Use

Set `MYSQL_URL` to your database connection string in the environment that launches the app.

```ts
import { connect } from "@deskmvc/db-mysql";

const connectionString = process.env.MYSQL_URL;
if (!connectionString) throw new Error("Set MYSQL_URL.");

const pool = await connect(connectionString);
try {
  const [rows] = await pool.query("SELECT 1 AS ok");
  console.log(rows);
} finally {
  await pool.end();
}
```

For repeated requests, reuse the pool and close it when the app shuts down. Use driver parameters for values supplied by users.
