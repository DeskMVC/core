# MySQL

MySQL is a relational database server for storing and querying structured data. Tables, indexes, and transactions make it a common choice for shared application records. This plugin returns a MySQL connection pool for use in the DeskMVC main process.

## Why use it

Use a shared MySQL server when your desktop app needs the records already used by other applications. For example, a support dashboard can look up the current order status without keeping a second local copy.

[MySQL documentation](https://dev.mysql.com/doc/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-mysql
```

## Usage

Call `getSecret` from a desktop controller action or its model. On first use, enter a MySQL connection URI in the masked prompt, including credentials if required. DeskMVC saves it in the system keychain.

```ts
import { connect } from "@deskmvc/db-mysql";
import { getSecret } from "@deskmvc/mvc/secrets";

const pool = await connect(await getSecret("mysql-url"));
try {
  const [rows] = await pool.query("SELECT 1 AS ok");
  console.log(rows);
} finally {
  await pool.end();
}
```

The query returns one row with an `ok` column equal to 1. It checks that the app can reach the server before you add a parameterized application query.

For repeated requests, reuse the pool and close it when the app shuts down. Use driver parameters for values supplied by users.
