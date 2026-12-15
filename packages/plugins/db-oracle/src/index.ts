import oracle, { type PoolAttributes } from "oracledb";

/** Open an Oracle Database pool and verify that it can acquire a connection. */
export async function connect(config: PoolAttributes) {
  const pool = await oracle.createPool(config);
  try {
    const connection = await pool.getConnection();
    await connection.close();
    return pool;
  } catch (error) {
    await pool.close(0).catch(() => undefined);
    throw error;
  }
}
