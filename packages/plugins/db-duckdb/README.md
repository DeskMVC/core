# DuckDB

DuckDB is an embedded SQL database designed for analytics. It can query local formats such as CSV and Parquet, and works well for reports and summaries inside a desktop app. This plugin opens an in-memory or file-backed database from a DeskMVC main-process model.

[DuckDB documentation](https://duckdb.org/docs/stable/)

## Install

From your DeskMVC app directory, run:

```sh
npm install @deskmvc/db-duckdb
```

## Use

Call `connect()` for an in-memory database, or pass a file path such as `/path/to/data.duckdb` for persistent storage.

```ts
import { connect } from "@deskmvc/db-duckdb";

const connection = await connect();
try {
  const result = await connection.runAndReadAll("SELECT 1 AS ok");
  console.log(result.getRowObjects());
} finally {
  connection.closeSync();
}
```
