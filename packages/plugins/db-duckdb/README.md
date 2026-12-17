# DuckDB

DuckDB is a database built for asking questions about data with SQL. It runs inside your desktop app, so you can query data without setting up a separate database server. For example, an app that opens a sales CSV can use DuckDB to total sales by region and show the results in a report.

## Why use it

A reporting screen can answer questions about files users already have, such as which region led monthly sales, without first importing those files into a separate server. Use an in-memory connection for a one-off query and a database file when the app needs to reopen saved tables.

DuckDB can query CSV and Parquet files directly, so the app can leave the original files in place. [DuckDB documentation](https://duckdb.org/docs/stable/)

## Install

Run this from your DeskMVC app directory.

```sh
npm install @deskmvc/db-duckdb
```

## Summarize a CSV file

Run the query in a DeskMVC main-process model. The example uses a file called `sales.csv` with a `region` column and a numeric `amount` column. In an app, pass the absolute path selected in the file picker.

```csv
region,amount
West,120
East,80
West,40
```

```ts
import { connect } from "@deskmvc/db-duckdb";

const connection = await connect();
try {
  const result = await connection.runAndReadAll(
    `SELECT region, SUM(amount) AS total
     FROM read_csv_auto($1)
     GROUP BY region
     ORDER BY total DESC`,
    ["sales.csv"],
  );
  console.log(result.getRowObjects());
} finally {
  connection.closeSync();
}
```

The query returns one row per region, with West at 160 and East at 80. It reads the CSV in place and leaves the original file intact.

## Keep tables between runs

Call `connect("/path/to/analytics.duckdb")` to open or create a database file in an existing directory your app can write to. Queries against CSV files still read them directly. To keep a copy of the data in DuckDB, run `CREATE TABLE sales AS SELECT * FROM read_csv_auto($1)` with the CSV path on the file-backed connection. Your app can query that table on later runs. Close the connection when your app finishes using it.
