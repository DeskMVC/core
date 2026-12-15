import { createPool, type PoolOptions } from "mysql2/promise";

/** Open a MySQL or MariaDB pool and verify that it can acquire a connection. */
export async function connect(config: string | PoolOptions) {
  const pool = typeof config === "string" ? createPool(config) : createPool(config);
  try {
    const connection = await pool.getConnection();
    connection.release();
    return pool;
  } catch (error) {
    await pool.end().catch(() => undefined);
    throw error;
  }
}
