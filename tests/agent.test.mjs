import assert from "node:assert/strict";
import { test } from "node:test";
import teamIndex from "../packages/agent/team.json" with { type: "json" };
import { createAgentHarness, getAgent, teamAgents } from "../packages/agent/src/index.ts";

test("routes each team agent to its own packaged skill and preserves input boundaries", async () => {
  const ids = ["lovelace", "torvalds", "hopper", "knuth", "turing", "dijkstra", "engelbart"];
  assert.deepEqual(teamAgents.map(agent => agent.id), ids);
  assert.deepEqual(teamAgents, teamIndex);

  const harness = createAgentHarness(invocation => invocation);
  const results = await Promise.all(ids.map(id => harness.run(id, `Task for ${id}`, {
    context: `Caller context for ${id}`,
  })));

  for (const [index, id] of ids.entries()) {
    const agent = getAgent(id);
    const result = results[index];
    assert.equal(result.agent, agent);
    assert.equal(agent.skill, `skills/team/${id}/SKILL.md`);
    assert.ok(result.instructions.includes(`\nname: ${id}\n`));
    assert.ok(result.instructions.includes(agent.role));
    assert.equal(result.task, `Task for ${id}`);
    assert.equal(result.context, `Caller context for ${id}`);
    assert.ok(!result.instructions.includes(result.context));
    assert.ok(!result.instructions.includes(result.task));
  }
  assert.equal(new Set(results.map(result => result.instructions)).size, ids.length);
});

test("rejects unknown agents, empty tasks, and cancelled calls before invoking the runner", async () => {
  const harness = createAgentHarness(() => assert.fail("Unexpected runner call"));

  assert.equal(getAgent("../lovelace"), undefined);
  await assert.rejects(harness.run("../lovelace", "Review the runtime"), RangeError);
  await assert.rejects(harness.run("lovelace", "  "), TypeError);
  await assert.rejects(
    harness.run("lovelace", "Review the runtime", { signal: AbortSignal.abort() }),
    { name: "AbortError" },
  );
});

test("forwards cancellation to the runner and returns the runner's result", async () => {
  const { signal } = new AbortController();
  const harness = createAgentHarness(async invocation => {
    assert.equal(invocation.signal, signal);
    return { agent: invocation.agent.id, reviewed: true };
  });

  assert.deepEqual(await harness.run("turing", "Review IPC isolation", { signal }), {
    agent: "turing",
    reviewed: true,
  });
});
