import { MongoClient, type MongoClientOptions } from "mongodb";

/** Open a MongoDB client and wait for its initial connection. */
export async function connect(uri: string, options?: MongoClientOptions) {
  const client = new MongoClient(uri, options);
  try {
    return await client.connect();
  } catch (error) {
    await client.close().catch(() => undefined);
    throw error;
  }
}
