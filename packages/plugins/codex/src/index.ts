import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

export type CodexEvent = Record<string, unknown> & { type: string };

export type CodexOptions = {
  schema: object;
  executable?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
  workspace?: string;
  confineWorkspace?: boolean;
  onEvent?: (event: CodexEvent) => void;
};

/** Run a Codex CLI task and return its parsed JSON result. */
export async function runCodex(prompt: string, {
  schema,
  executable = "codex",
  signal,
  timeoutMs = 120_000,
  workspace,
  confineWorkspace,
  onEvent,
}: CodexOptions): Promise<unknown> {
  signal?.throwIfAborted();
  const directory = await mkdtemp(join(tmpdir(), "deskmvc-codex-"));
  try {
    await writeFile(join(directory, "output.schema.json"), JSON.stringify(schema));
    const finalMessage = join(directory, "final.json");
    const output = await new Promise<string>((resolve, reject) => {
      const child = execFile(executable, [
        "--ask-for-approval", "never", "exec", "--sandbox", workspace ? "workspace-write" : "read-only",
        "--ignore-user-config", "--ephemeral", "--skip-git-repo-check",
        "--output-schema", join(directory, "output.schema.json"),
        ...(workspace && confineWorkspace ? [
          "--config", "sandbox_workspace_write.exclude_tmpdir_env_var=true",
          "--config", "sandbox_workspace_write.exclude_slash_tmp=true",
        ] : []),
        ...(onEvent ? ["--json", "--output-last-message", finalMessage] : []),
        "-",
      ], {
        cwd: workspace ?? directory,
        signal,
        timeout: timeoutMs,
        maxBuffer: (onEvent ? 16 : 1) * 1024 * 1024,
        killSignal: "SIGKILL",
      }, (error, stdout) => {
        if (!error) return resolve(stdout);
        if (error.name === "AbortError") return reject(error);
        if (error.code === "ENOENT") return reject(new Error("Codex CLI executable was not found."));
        if (error.code === "ERR_CHILD_PROCESS_STDIO_MAXBUFFER") {
          return reject(new Error("Codex returned too much data."));
        }
        if (error.killed) return reject(new Error("Codex timed out."));
        reject(new Error("Codex run failed. Check `codex login status` and try again."));
      });
      if (onEvent && child.stdout) {
        const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
        lines.on("line", line => {
          let event: CodexEvent;
          try {
            event = JSON.parse(line);
          } catch {
            return;
          }
          if (typeof event?.type !== "string") return;
          try {
            onEvent(event);
          } catch (failure) {
            child.kill("SIGKILL");
            reject(failure);
          }
        });
      }
      child.stdin?.on("error", () => {}); // An early CLI exit is reported in the callback.
      child.stdin?.end(prompt);
    });
    return JSON.parse(onEvent ? await readFile(finalMessage, "utf8") : output);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
