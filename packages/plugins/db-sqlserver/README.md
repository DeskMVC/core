# SQL Server

SQL Server is Microsoft’s relational database server. It uses Transact-SQL (T-SQL) for queries and stored procedures. This plugin returns a SQL Server connection pool for use in the DeskMVC main process.

## Why use it

A desktop dashboard can query a SQL Server database that already contains the organization's operational records. SQL Server can also run shared stored procedures that centralize business rules.

[Microsoft SQL Server documentation](https://learn.microsoft.com/en-us/sql/sql-server/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-sqlserver
```

## Usage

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

The query returns a recordset with one row whose `ok` column is 1. Replace the query with one against your app's tables once the connection succeeds.

For repeated requests, reuse the pool and close it when the app shuts down. Use driver parameters for values supplied by users.
