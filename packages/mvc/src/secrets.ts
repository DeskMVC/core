import { AsyncLocalStorage } from "node:async_hooks";

type ReadSecret = (key: string) => Promise<string>;
type Prompt = (key: string, save: (value: string, global: boolean) => Promise<void>) => Promise<string>;
const contextKey = Symbol.for("@deskmvc/mvc/secret-context");
const contexts = globalThis as typeof globalThis & { [contextKey]?: AsyncLocalStorage<ReadSecret> };
const secretContext = contexts[contextKey] ??= new AsyncLocalStorage<ReadSecret>();
const globalService = "DeskMVC/Global";

export class SecretCancelledError extends Error {
  constructor() {
    super("Secret entry was cancelled.");
    this.name = "SecretCancelledError";
  }
}

export async function getSecret(key: string): Promise<string> {
  if (typeof key !== "string" || !key.trim() || key.length > 256 || key.includes("\0")) {
    throw new TypeError("Expected a nonempty secret key of at most 256 characters.");
  }
  const read = secretContext.getStore();
  if (!read) throw new Error("getSecret must be called from a DeskMVC desktop controller action.");
  return read(key);
}

export function createSecretScope(service: () => string) {
  const pending = new Map<string, Promise<string>>();
  let promptQueue: Promise<unknown> = Promise.resolve();

  return function withSecrets<T>(prompt: Prompt, action: () => T): T {
    return secretContext.run(async key => {
      const existing = pending.get(key);
      if (existing) return existing;

      const lookup = (async () => {
        const { AsyncEntry } = await import("@napi-rs/keyring");
        const shared = new AsyncEntry(globalService, key, { linux: { store: "secret-service" } });
        const globalValue = await shared.getPassword();
        if (globalValue !== null) return globalValue;

        const entry = new AsyncEntry(service(), key, { linux: { store: "secret-service" } });
        const stored = await entry.getPassword();
        if (stored !== null) return stored;

        const requested = promptQueue.then(() => prompt(key, (value, global) =>
          (global ? shared : entry).setPassword(value)));
        promptQueue = requested.catch(() => {});
        return requested;
      })();
      pending.set(key, lookup);
      try {
        return await lookup;
      } finally {
        pending.delete(key);
      }
    }, action);
  };
}
