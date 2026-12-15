import sql, { type config as PoolConfig } from "mssql";

/** Open a dedicated SQL Server pool and wait for its initial connection. */
export async function connect(config: string | PoolConfig) {
  const pool = new sql.ConnectionPool(config);
  try {
    return await pool.connect();
  } catch (error) {
    await pool.close().catch(() => undefined);
    throw error;
  }
}
