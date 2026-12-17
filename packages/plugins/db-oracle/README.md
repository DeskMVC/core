# Oracle Database

Oracle Database is a relational database server that supports SQL and PL/SQL. Use this plugin when your DeskMVC app needs to query an Oracle database or call stored procedures. It returns a connection pool for use in the main process.

## Why use it

A desktop reporting tool can use the same Oracle tables or stored procedures the organization already maintains. A pool gives multiple actions access without requiring the renderer to manage credentials or individual connections.

[Oracle Database documentation](https://docs.oracle.com/en/database/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-oracle
```

## Usage

Call `getSecret` from a desktop controller action or its model. Configure the database user and service name in your app. On first use, enter the Oracle password in the masked prompt to save it in the system keychain.

```ts
import { connect } from "@deskmvc/db-oracle";
import { getSecret } from "@deskmvc/mvc/secrets";

const pool = await connect({
  user: "app_user",
  connectString: "db.example.com:1521/myservice",
  password: await getSecret("oracle-password"),
});
try {
  const connection = await pool.getConnection();
  try {
    const result = await connection.execute("SELECT 1 AS ok FROM dual");
    console.log(result.rows);
  } finally {
    await connection.close();
  }
} finally {
  await pool.close(0);
}
```

The query returns a single row containing 1. The `dual` table is Oracle's built-in source for evaluating expressions without reading application data.

For repeated requests, keep the pool open, return each borrowed connection with `connection.close()`, and close the pool at shutdown. Use bind variables for values supplied by users.
