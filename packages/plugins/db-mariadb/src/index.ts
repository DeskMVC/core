import mariadb, { type PoolConfig } from "mariadb";

/** Open a MariaDB pool and verify that it can acquire a connection. */
export async function connect(config: string | PoolConfig) {
  const pool = typeof config === "string" ? mariadb.createPool(config) : mariadb.createPool(config);
  try {
    const connection = await pool.getConnection();
    await connection.release();
    return pool;
  } catch (error) {
    await pool.end().catch(() => undefined);
    throw error;
  }
}
