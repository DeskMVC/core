import { DuckDBInstance } from "@duckdb/node-api";

/** Open a DuckDB connection to an in-memory or file-backed database. */
export async function connect(path = ":memory:", options?: Record<string, string>) {
  const instance = path === ":memory:"
    ? await DuckDBInstance.create(path, options)
    : await DuckDBInstance.fromCache(path, options);
  return instance.connect();
}
