import { Valkey, type RedisOptions as ValkeyOptions } from "iovalkey";

/** Connect to Valkey and wait for the server to be ready. */
export async function connect(config: string | ValkeyOptions) {
  const client = typeof config === "string"
    ? new Valkey(config, { lazyConnect: true })
    : new Valkey({ ...config, lazyConnect: true });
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
