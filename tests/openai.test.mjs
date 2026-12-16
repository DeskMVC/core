import assert from "node:assert/strict";
import test from "node:test";

test("OpenAI main-process client uses the configured credential and native typed endpoints", async t => {
  const before = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  t.after(() => {
    if (before === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = before;
  });

  const source = new URL("../packages/plugins/openai/src/index.ts", import.meta.url);
  const getSecret = t.mock.fn(async () => "test-keychain-key");
  t.mock.module(import.meta.resolve("@deskmvc/mvc/secrets", source.href), { exports: { getSecret } });
  const { connect } = await import(source.href);

  const fetch = t.mock.fn(async (input, init) => {
    const request = new Request(input, init);
    const params = await request.json();
    const path = new URL(request.url).pathname;
    if (path === "/v1/responses") {
      assert.equal(request.headers.get("authorization"), "Bearer test-explicit-key");
      assert.equal(request.headers.get("x-example"), "summary");
      assert.deepEqual(params, { model: "test-text-model", input: "Sample", store: false });
      return Response.json({ object: "response", output: [{ type: "message", content: [{ type: "output_text", text: "A summary." }] }] });
    }
    assert.equal(path, "/v1/embeddings");
    assert.equal(request.headers.get("authorization"), "Bearer test-env-key");
    assert.deepEqual(params, { model: "test-embedding-model", input: "Sample", encoding_format: "float" });
    return Response.json({ data: [{ embedding: [0.25, 0.75], index: 0 }] });
  });
  const options = { fetch, baseURL: "https://openai.invalid/v1", maxRetries: 0 };

  process.env.OPENAI_API_KEY = "test-env-key";
  const explicit = await connect({ ...options, apiKey: "test-explicit-key" });
  const response = await explicit.responses.create(
    { model: "test-text-model", input: "Sample", store: false },
    { headers: { "x-example": "summary" } },
  );
  assert.equal(response.output_text, "A summary.");
  const fromEnv = await connect(options);
  const embedding = await fromEnv.embeddings.create({
    model: "test-embedding-model", input: "Sample", encoding_format: "float",
  });
  assert.deepEqual(embedding.data[0].embedding, [0.25, 0.75]);
  assert.equal(getSecret.mock.callCount(), 0);

  delete process.env.OPENAI_API_KEY;
  const fromKeychain = await connect(options);
  assert.equal(fromKeychain.apiKey, "test-keychain-key");
  assert.deepEqual(getSecret.mock.calls.map(call => call.arguments), [["openai-api-key"]]);

  globalThis.window = {};
  try {
    await assert.rejects(connect({ ...options, dangerouslyAllowBrowser: true }), /main process/);
    assert.equal(getSecret.mock.callCount(), 1);
  } finally {
    delete globalThis.window;
  }
  assert.equal(fetch.mock.callCount(), 2);
});
