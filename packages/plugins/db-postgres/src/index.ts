import pg, { type PoolConfig } from "pg";

/** Open a PostgreSQL pool and verify that it can acquire a connection. */
export async function connect(config: string | PoolConfig) {
  const pool = new pg.Pool(typeof config === "string" ? { connectionString: config } : config);
  try {
    const client = await pool.connect();
    client.release();
    return pool;
  } catch (error) {
    await pool.end().catch(() => undefined);
    throw error;
  }
}
