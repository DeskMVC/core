# Codex

Codex is OpenAI's coding agent. The DeskMVC Codex plugin runs a local Codex CLI from Electron's main process and reads its structured JSON response.

## When to use it

Use this plugin for bounded tasks such as triaging a board or extracting structured notes. By default each run starts in a fresh temporary directory with a read-only sandbox and uses your existing Codex CLI sign-in. Pass an explicit local `workspace` path to let Codex edit that project with the workspace-write sandbox. Set `confineWorkspace: true` when parallel runs use separate workspaces. This excludes system temporary directories from the writable roots. [Codex sandbox settings](https://learn.chatgpt.com/docs/config-file/config-sample#sandbox-settings-tables) Prompts go to Codex, so pass only the data needed for the task. The caller should validate the returned data before applying changes.

## Run a structured task

Install the Codex CLI and sign in with `codex login`. Then install the plugin with `pnpm add @deskmvc/codex`. Call `runCodex` in a main-process model. This example provides an issue title and asks for a short triage summary.

```ts
import { runCodex } from "@deskmvc/codex";

const result = await runCodex("Summarize this issue: Save Task List entries across reloads.", {
  schema: {
    type: "object",
    properties: { summary: { type: "string" } },
    required: ["summary"],
    additionalProperties: false,
  },
});

console.log(result);
```

The expected result is an object with a `summary` string. Pass `executable` to use an absolute CLI path, `signal` to cancel a run, or `timeoutMs` to change the default two-minute timeout. Pass `onEvent(event)` to receive Codex CLI JSON events during the run. The final structured result still resolves from `runCodex`. Temporary files are cleaned up after each run.

[Codex non-interactive mode](https://developers.openai.com/codex/noninteractive)
