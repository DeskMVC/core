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

## Failure handling

Inspect `error.code` for `cancelled`, `timeout`, `interrupted`, `authentication`, `transport`, `missing-executable`, `process-failure`, `output-limit` or `invalid-output`. Authentication and transport detection use common CLI diagnostic patterns. Streamed event history is consumed as it arrives rather than accumulated in the child-process output buffer. Cancellation stops the CLI and, on Unix platforms, its process group. When a system interruption occurs, the caller should check whether the task already produced its final result, then retry unfinished work with a fresh run if appropriate. Preserve completed results in the orchestrator and choose a timeout that fits the task.

The event stream bounds individual event lines to one MiB and skips oversized events. Structured final output has a separate one MiB limit. Historical streamed output can exceed those limits in aggregate without accumulating in memory.
