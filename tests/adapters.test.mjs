import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import test from "node:test";

async function loadAdapter(t, name, modules) {
  const source = new URL(`../packages/plugins/${name}/src/index.ts`, import.meta.url);
  for (const [specifier, exports] of Object.entries(modules)) {
    t.mock.module(import.meta.resolve(specifier, source.href), { exports });
  }
  return import(source.href);
}

for (const { name, driver, buildExports, acquire, release, close, closeArgs = [] } of [
  {
    name: "db-postgres", driver: "pg", acquire: "connect", release: "release", close: "end",
    buildExports: factory => ({ default: { Pool: factory } }),
  },
  {
    name: "db-mariadb", driver: "mariadb", acquire: "getConnection", release: "release", close: "end",
    buildExports: factory => ({ default: { createPool: factory } }),
  },
  {
    name: "db-mysql", driver: "mysql2/promise", acquire: "getConnection", release: "release", close: "end",
    buildExports: factory => ({ createPool: factory }),
  },
  {
    name: "db-oracle", driver: "oracledb", acquire: "getConnection", release: "close", close: "close",
    closeArgs: [0], buildExports: factory => ({ default: { createPool: factory } }),
  },
]) {
  test(`${name} verifies a pool connection, releases it, and closes the pool on failure`, async (t) => {
    const failure = new Error("Could not acquire a connection");
    const releaseConnection = t.mock.fn();
    const closePool = t.mock.fn(async () => { throw new Error("Cleanup failed"); });
    const pool = { [acquire]: async () => ({ [release]: releaseConnection }),
      [close]: closePool };
    const factory = t.mock.fn(function () { return pool; });
    const { connect } = await loadAdapter(t, name, { [driver]: buildExports(factory) });

    const config = { user: "tester" };
    assert.equal(await connect(config), pool);
    assert.deepEqual(factory.mock.calls[0].arguments, [config]);
    assert.equal(releaseConnection.mock.callCount(), 1);
    assert.equal(closePool.mock.callCount(), 0);

    if (name !== "db-oracle") {
      const uri = "test://example.invalid";
      assert.equal(await connect(uri), pool);
      assert.deepEqual(factory.mock.calls[1].arguments, [name === "db-postgres" ? { connectionString: uri } : uri]);
    }
    pool[acquire] = async () => { throw failure; };
    await assert.rejects(connect(config), error => error === failure);
    assert.equal(closePool.mock.callCount(), 1);
    assert.deepEqual(closePool.mock.calls[0].arguments, closeArgs);
  });
}

for (const { name, driver, buildExports, close, args } of [
  {
    name: "db-mongodb", driver: "mongodb", close: "close",
    buildExports: Client => ({ MongoClient: Client }), args: ["test://example.invalid", { appName: "unit" }],
  },
  {
    name: "db-sqlserver", driver: "mssql", close: "close",
    buildExports: Client => ({ default: { ConnectionPool: Client } }), args: [{ server: "example.invalid" }],
  },
]) {
  test(`${name} connects with the supplied configuration and cleans up after rejection`, async (t) => {
    const failure = new Error("Connection failed");
    const client = {
      connect: t.mock.fn(async () => client),
      [close]: t.mock.fn(async () => { throw new Error("Cleanup failed"); }),
    };
    const Client = t.mock.fn(function () { return client; });
    const { connect } = await loadAdapter(t, name, { [driver]: buildExports(Client) });
    assert.equal(await connect(...args), client);
    assert.deepEqual(Client.mock.calls[0].arguments, args);
    assert.equal(client.connect.mock.callCount(), 1);
    assert.equal(client[close].mock.callCount(), 0);

    client.connect = async () => { throw failure; };
    await assert.rejects(connect(...args), error => error === failure);
    assert.equal(client[close].mock.callCount(), 1);
  });
}

for (const [name, driver, exportName] of [
  ["db-redis", "ioredis", "Redis"],
  ["db-valkey", "iovalkey", "Valkey"],
]) {
  test(`${name} connects lazily and removes temporary error handlers`, async (t) => {
    const startupError = new Error("Startup failed");
    let failureMode;
    const client = Object.assign(new EventEmitter(), {
      async connect() {
        if (failureMode === "event") this.emit("error", startupError);
        if (failureMode) throw new Error("Connect rejected");
      },
      disconnect: t.mock.fn(),
    });
    const Client = t.mock.fn(function () { return client; });
    const { connect } = await loadAdapter(t, name, { [driver]: { [exportName]: Client } });
    assert.equal(await connect({ host: "example.invalid", lazyConnect: false }), client);
    assert.deepEqual(Client.mock.calls[0].arguments, [{ host: "example.invalid", lazyConnect: true }]);
    assert.equal(client.listenerCount("error"), 0);
    assert.equal(client.disconnect.mock.callCount(), 0);

    failureMode = "event";
    await assert.rejects(connect("redis://example.invalid"), error => error === startupError);
    assert.deepEqual(Client.mock.calls[1].arguments, ["redis://example.invalid", { lazyConnect: true }]);
    assert.equal(client.listenerCount("error"), 0);
    failureMode = "rejection";
    await assert.rejects(connect("redis://example.invalid"), /Connect rejected/);
    assert.equal(client.listenerCount("error"), 0);
    assert.equal(client.disconnect.mock.callCount(), 2);
  });
}

test("DuckDB selects in-memory or cached instances and returns the connection", async (t) => {
  const connection = {};
  const instance = { connect: t.mock.fn(async () => connection) };
  const create = t.mock.fn(async () => instance);
  const fromCache = t.mock.fn(async () => instance);
  const { connect } = await loadAdapter(t, "db-duckdb", {
    "@duckdb/node-api": { DuckDBInstance: { create, fromCache } },
  });
  assert.equal(await connect(), connection);
  assert.equal(await connect("data.db", { threads: "2" }), connection);
  assert.deepEqual(create.mock.calls[0].arguments, [":memory:", undefined]);
  assert.deepEqual(fromCache.mock.calls[0].arguments, ["data.db", { threads: "2" }]);
  assert.equal(instance.connect.mock.callCount(), 2);
  instance.connect.mock.mockImplementation(async () => { throw new Error("DuckDB failed"); });
  await assert.rejects(connect(), /DuckDB failed/);
});

for (const [name, sdk] of [["firebase-admin", "firebase-admin"], ["firebase-web", "firebase"]]) {
  test(`${name} lazily resolves services for its own app and closes it`, async (t) => {
    const initializeApp = t.mock.fn((_options, name) => ({ name }));
    const deleteApp = t.mock.fn(async () => {});
    const getAuth = t.mock.fn(() => ({ type: "auth" }));
    const getDatabase = t.mock.fn(() => ({ type: "realtime" }));
    const getFirestore = t.mock.fn(() => ({ type: "firestore" }));
    const applicationDefault = () => {};
    const cert = () => {};
    const adapter = await loadAdapter(t, name, {
      [`${sdk}/app`]: { initializeApp, deleteApp, applicationDefault, cert },
      [`${sdk}/auth`]: { getAuth },
      [`${sdk}/database`]: { getDatabase },
      [`${sdk}/firestore`]: { getFirestore },
    });
    const options = { projectId: "test-project" };
    const first = adapter.connect(options);
    const second = adapter.connect(options);
    assert.equal(initializeApp.mock.calls[0].arguments[0], options);
    assert.match(first.app.name, /^deskmvc-/);
    assert.notEqual(first.app.name, second.app.name);

    for (const [service, getter, type] of [
      ["auth", getAuth, "auth"],
      ["realtimeDatabase", getDatabase, "realtime"],
      ["firestore", getFirestore, "firestore"],
    ]) {
      assert.equal(getter.mock.callCount(), 0);
      assert.deepEqual(first[service], { type });
      assert.deepEqual(getter.mock.calls[0].arguments, [first.app]);
    }
    await first.close();
    assert.deepEqual(deleteApp.mock.calls[0].arguments, [first.app]);
    if (sdk === "firebase-admin") {
      assert.equal(adapter.applicationDefault, applicationDefault);
      assert.equal(adapter.cert, cert);
    } else {
      assert.equal(adapter.auth.getAuth, getAuth);
      assert.equal(adapter.realtimeDatabase.getDatabase, getDatabase);
      assert.equal(adapter.firestore.getFirestore, getFirestore);
    }
  });
}
