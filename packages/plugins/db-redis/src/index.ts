import { Redis, type RedisOptions } from "ioredis";

/** Connect to Redis and wait for the server to be ready. */
export async function connect(config: string | RedisOptions) {
  const client = typeof config === "string"
    ? new Redis(config, { lazyConnect: true })
    : new Redis({ ...config, lazyConnect: true });
  let startupError: Error | undefined;
  const captureError = (error: Error) => { startupError = error; };
  client.once("error", captureError);
  try {
    await client.connect();
    return client;
  } catch (error) {
    client.disconnect();
    throw startupError ?? error;
  } finally {
    client.off("error", captureError);
  }
}
