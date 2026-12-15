# Oracle Database

Oracle Database is a relational database server that supports SQL and PL/SQL. Use this plugin when your DeskMVC app needs to query an Oracle database or call stored procedures. It returns a connection pool for use in the main process.

[Oracle Database documentation](https://docs.oracle.com/en/database/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-oracle
```

## Use

Set `ORACLE_USER`, `ORACLE_PASSWORD`, and `ORACLE_CONNECT_STRING` in the environment that launches the app.

```ts
import { connect } from "@deskmvc/db-oracle";

const { ORACLE_USER: user, ORACLE_PASSWORD: password, ORACLE_CONNECT_STRING: connectString } = process.env;
if (!user || !password || !connectString) throw new Error("Set the Oracle connection variables.");

const pool = await connect({ user, password, connectString });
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

For repeated requests, keep the pool open, return each borrowed connection with `connection.close()`, and close the pool at shutdown. Use bind variables for values supplied by users.
