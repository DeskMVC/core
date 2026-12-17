# DeskMVC Agent Team

Use `@deskmvc/agent` to route a DeskMVC task to a specialist. The package’s [team index](team.json) defines each agent’s metadata. Each agent has a packaged Markdown skill that defines how it approaches work. The harness loads the selected skill and passes it, the task, and any supplied context to your model runner.

| Agent ID | Role | Typical task |
| --- | --- | --- |
| `lovelace` | Core Engineering | Trace a routing change through the runtime and check public API compatibility. |
| `torvalds` | Plugin Engineering | Plan an integration around the existing plugin API and catalog. |
| `hopper` | Quality Engineering | Investigate a failing test and identify a regression check. |
| `knuth` | Documentation | Turn implementation details into a guide with a verified example. |
| `turing` | Security Engineering | Review IPC boundaries, secrets handling, or dependency risks. |
| `dijkstra` | Contribution Review | Check a feature proposal for overlap and recommend an implementation path. |
| `engelbart` | User Support | Help a user build an app, troubleshoot a plugin, or draft a contribution. |

Engelbart is the user-facing support agent in the DeskMVC website chat.

## Install

```sh
pnpm add @deskmvc/agent
```

Read the metadata directly from `@deskmvc/agent/team.json` in applications that just need to display the team. The index includes IDs, roles, biographies, responsibilities, and paths to skills and avatars.

Use the harness in a Node.js backend or an Electron main-process model. DeskMVC packages ship TypeScript source.

## Run an agent

Pass a function to `createAgentHarness`. The runner receives `agent`, `instructions`, `task`, `context`, and an optional `AbortSignal`. Its result is returned by `run`. Use `teamAgents` to populate a selector and `getAgent(id)` to look up an agent.

This example uses the DeskMVC OpenAI plugin. Install `@deskmvc/openai`, set `model` to a model available to your project, and call the function below from a DeskMVC desktop controller action so the secrets manager can retrieve the API key.

```ts
import { createAgentHarness, type AgentId } from "@deskmvc/agent";
import { getSecret } from "@deskmvc/mvc/secrets";
import { connect } from "@deskmvc/openai";

export async function askTeam(
  id: AgentId,
  task: string,
  model: string,
  context?: string,
  signal?: AbortSignal,
) {
  const team = createAgentHarness(async ({ instructions, task, context, signal }) => {
    const client = await connect({ apiKey: await getSecret("openai-api-key") });
    const response = await client.responses.create({
      model,
      instructions,
      input: JSON.stringify({ task, context }),
      store: false,
    }, { signal });

    return response.output_text;
  });

  return team.run(id, task, { context, signal });
}
```

For example, call `askTeam("dijkstra", "Check for overlap and recommend next steps.", model, contributionText)` with the proposal and any relevant existing features in `contributionText`. The runner returns a written assessment. Keep agent instructions in the provider's instruction field and supply caller context as input.

The harness reads the packaged skill and delegates execution to the supplied runner. The application decides what repository context and tools the runner can access. Skill and avatar paths in the metadata are relative to the package root. Avatar paths are reserved for artwork supplied by the application.

See the [OpenAI Responses API](https://developers.openai.com/api/reference/typescript/resources/responses/methods/create) for the provider call used in this example.
