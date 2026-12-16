# SQL Server

SQL Server is Microsoft’s relational database server. It uses Transact-SQL (T-SQL) for queries and stored procedures. This plugin returns a SQL Server connection pool for use in the DeskMVC main process.

[Microsoft SQL Server documentation](https://learn.microsoft.com/en-us/sql/sql-server/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-sqlserver
```

## Use

Call `getSecret` from a desktop controller action or its model. On first use, enter a SQL Server connection string in the masked prompt, including credentials if required. DeskMVC saves it in the system keychain.

```ts
import { connect } from "@deskmvc/db-sqlserver";
import { getSecret } from "@deskmvc/mvc/secrets";

const pool = await connect(await getSecret("sqlserver-connection-string"));
try {
  const result = await pool.request().query("SELECT 1 AS ok");
  console.log(result.recordset);
} finally {
  await pool.close();
}
```

For repeated requests, reuse the pool and close it when the app shuts down. Use driver parameters for values supplied by users.
