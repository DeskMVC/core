import assert from "node:assert/strict";
import test, { mock } from "node:test";
import { createSecretScope, SecretCancelledError } from "../packages/mvc/src/secrets.ts";
import { connect, GitHubError } from "../packages/plugins/github/src/index.ts";

const secrets = new URL("../packages/mvc/src/secrets.ts", import.meta.url);
mock.module(import.meta.resolve("@napi-rs/keyring", secrets.href), {
  exports: {
    AsyncEntry: class {
      async getPassword() {
        return null;
      }
    },
  },
});

function withTestSecret(prompt, action) {
  const withSecrets = createSecretScope(() => "plugin-test");
  return withSecrets(key => prompt(key), action);
}

test("GitHub lists commits, pull requests, and issues using their respective endpoints", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async url => {
    switch (url.pathname.split("/").at(-1)) {
      case "commits":
        return Response.json([{ sha: "abc" }]);
      case "pulls":
        return Response.json([{ number: 7 }]);
      case "issues":
        return Response.json(url.searchParams.get("page") === "1"
          ? [{ number: 7, pull_request: {} }]
          : [{ number: 8 }], {
          headers: url.searchParams.get("page") === "1"
            ? { link: '<https://api.github.com/repositories/123/issues?page=2>; rel="next"' }
            : {},
        });
    }
    assert.fail("Unexpected endpoint");
  });
  const getSecret = t.mock.fn(async () => "example");
  const github = connect({ owner: "octocat", repo: "Hello-World" });
  assert.equal(getSecret.mock.callCount(), 0);
  const signal = new AbortController().signal;
  await withTestSecret(getSecret, async () => {
    assert.deepEqual((await github.listCommits({ sha: "feature/demo", perPage: 10, signal })).items, [{ sha: "abc" }]);
    assert.deepEqual((await github.listPullRequests({ state: "all" })).items, [{ number: 7 }]);
    const first = await github.listIssues();
    assert.deepEqual(first, { items: [], nextPage: 2 });
    assert.deepEqual(await github.listIssues({ page: first.nextPage }), {
      items: [{ number: 8 }],
      nextPage: undefined,
    });
  });
  assert.deepEqual(getSecret.mock.calls.map(call => call.arguments), Array(4).fill(["github-token"]));
  const [[commitUrl, request], [pullUrl], [issueUrl]] = fetch.mock.calls.map(call => call.arguments);
  assert.equal(commitUrl.origin, "https://api.github.com");
  assert.equal(commitUrl.pathname, "/repos/octocat/Hello-World/commits");
  assert.equal(commitUrl.searchParams.get("sha"), "feature/demo");
  assert.equal(commitUrl.searchParams.get("per_page"), "10");
  assert.equal(pullUrl.searchParams.get("state"), "all");
  assert.equal(issueUrl.searchParams.get("state"), "open");
  assert.equal(request.headers.get("authorization"), "Bearer example");
  assert.equal(request.signal, signal);
});

test("GitHub reports rate limits and rejects invalid pagination before contacting GitHub", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async (_url, { headers }) => {
    assert.equal(headers.get("authorization"), null);
    return Response.json({ message: "Rate limit exceeded" }, {
      status: 403,
      headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "1800000000", "retry-after": "60" },
    });
  });
  const github = connect({ owner: "octocat", repo: "Hello-World", anonymous: true });
  assert.throws(() => connect({ owner: "octocat", repo: ".." }), TypeError);
  await assert.rejects(github.listIssues({ perPage: 101 }), RangeError);
  await assert.rejects(github.listCommits(), error =>
    error instanceof GitHubError && error.status === 403 &&
    error.rateLimitRemaining === "0" && error.rateLimitReset === "1800000000" &&
    error.retryAfter === "60"
  );
  assert.equal(fetch.mock.callCount(), 1);
});

test("GitHub does not send a request after the keychain prompt is cancelled", async t => {
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json([]));
  const repository = { owner: "octocat", repo: "Hello-World" };
  const github = connect(repository);
  const cancel = async () => { throw new SecretCancelledError(); };
  await assert.rejects(withTestSecret(cancel, () => github.listCommits()), SecretCancelledError);
  assert.equal(fetch.mock.callCount(), 0);

  await connect({ ...repository, token: "supplied" }).listCommits();
  assert.equal(fetch.mock.calls[0].arguments[1].headers.get("authorization"), "Bearer supplied");
});
