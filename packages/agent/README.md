# @deskmvc/agent

Route a [DeskMVC](https://deskmvc.com) task to a specialist using a provider-independent agent harness. The package’s [team index](https://github.com/DeskMVC/core/blob/main/packages/agent/team.json) defines each agent’s metadata. Each agent has a packaged Markdown skill that defines how it approaches work. The harness loads the selected skill and passes it, the task, and any supplied context to your model runner.

| Agent ID | Role | Typical task |
| --- | --- | --- |
| `lovelace` | Core Engineering | Trace a routing change through the runtime and check public API compatibility. |
| `torvalds` | Plugin Engineering | Plan an integration around the existing plugin API and catalog. |
| `hopper` | Quality Engineering | Investigate a failing test and identify a regression check. |
| `knuth` | Documentation | Turn implementation details into a guide with a verified example. |
| `turing` | Security Engineering | Review IPC boundaries, secrets handling, or dependency risks. |
| `dijkstra` | Contribution Review | Check a feature proposal for overlap and recommend an implementation path. |
| `engelbart` | User Support | Help a user build an app, troubleshoot a plugin, or draft a contribution. |

Engelbart is the user-facing support agent in the DeskMVC website chat. Meet the specialists on the [DeskMVC team page](https://deskmvc.com/team).

## Install

```sh
npm install @deskmvc/agent
```

Read the metadata directly from `@deskmvc/agent/team.json` in applications that just need to display the team. The index includes IDs, roles, biographies, responsibilities, and paths to skills and avatars.

Use the harness in a Node.js backend or an Electron main-process model. DeskMVC packages ship TypeScript source.

See [Developing with AI](https://deskmvc.com/docs/developing-with-ai) for the framework's agent-assisted development workflow.

## Run an agent

The harness accepts any model runner that can process the assembled instructions. For example, you can supply your own provider adapter and return the type needed by your application.

```ts
import { createAgentHarness, teamAgents } from "@deskmvc/agent";

const team = createAgentHarness(({ agent, instructions, task }) => ({
  role: agent.role,
  prompt: instructions,
  task,
}));

const prepared = await team.run("hopper", "Investigate this failing test.");
console.log(prepared.role);
console.log(teamAgents.map(agent => agent.id));
```

This example prepares the runner input. Connect a model provider in the runner to produce an agent response.

## Connect a model provider

Pass a function to `createAgentHarness`. The runner receives `agent`, `instructions`, `task`, `context`, and an optional `AbortSignal`. Its result is returned by `run`. Use `teamAgents` to populate a selector and `getAgent(id)` to look up an agent.

This example uses the [DeskMVC OpenAI plugin](https://deskmvc.com/plugins/openai). Install `@deskmvc/openai` and `@deskmvc/mvc`, set `model` to a model available to your project, and call the function below from a DeskMVC desktop controller action so the secrets manager can retrieve the API key.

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

See [Electron credentials](https://deskmvc.com/docs/electron-credentials) for keychain setup and the [OpenAI Responses API](https://developers.openai.com/api/reference/typescript/resources/responses/methods/create) for the provider call used in this example.

## API

| Export | Description |
| --- | --- |
| `createAgentHarness<Result>(runner)` | Creates a harness that delegates execution to the supplied runner. |
| `harness.run(id, task, options?)` | Loads the selected agent's skill and calls the runner. Returns a promise for the runner's result. |
| `teamAgents` | Lists the built-in specialist definitions. |
| `getAgent(id)` | Looks up a specialist by ID, returning `undefined` for an unknown ID. |
| `AgentId`, `AgentDefinition`, `AgentInvocation`, `AgentRunner`, `AgentRunOptions` | TypeScript types for integrating the team. |

The optional run options accept string context and an `AbortSignal`. The harness rejects unknown agent IDs and empty tasks. It checks cancellation while loading the skill and forwards the signal to your runner, which is responsible for observing it during execution.

## License

MIT · [DeskMVC documentation](https://deskmvc.com/docs) · [Source code](https://github.com/DeskMVC/core)
