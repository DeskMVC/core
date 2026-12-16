# MariaDB

MariaDB is an open-source relational database server in the MySQL family. It stores data in tables and supports SQL queries and transactions, making it useful when several clients share application data. This plugin returns a MariaDB connection pool for use in the DeskMVC main process.

[MariaDB Server documentation](https://mariadb.com/docs/server)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-mariadb
```

## Use

Call `getSecret` from a desktop controller action or its model. On first use, enter a MariaDB connection URI in the masked prompt, including credentials if required. DeskMVC saves it in the system keychain.

```ts
import { connect } from "@deskmvc/db-mariadb";
import { getSecret } from "@deskmvc/mvc/secrets";

const pool = await connect(await getSecret("mariadb-url"));
try {
  const rows = await pool.query("SELECT 1 AS ok");
  console.log(rows);
} finally {
  await pool.end();
}
```

For repeated requests, reuse the pool and close it when the app shuts down. Use driver parameters for values supplied by users.
