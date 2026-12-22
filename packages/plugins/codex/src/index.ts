import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export type CodexEvent = Record<string, unknown> & { type: string };

export type CodexErrorCode = "cancelled" | "timeout" | "missing-executable" | "process-failure" | "invalid-output" | "output-limit" | "authentication" | "transport" | "interrupted";
export class CodexError extends Error {
  readonly code: CodexErrorCode;
  constructor(code: CodexErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = code === "cancelled" ? "AbortError" : "CodexError";
  }
}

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
  if (signal?.aborted) throw new CodexError("cancelled", "Codex was cancelled.");
  const directory = await mkdtemp(join(tmpdir(), "deskmvc-codex-"));
  try {
    await writeFile(join(directory, "output.schema.json"), JSON.stringify(schema));
    const finalMessage = join(directory, "final.json");
    const output = await new Promise<string>((resolve, reject) => {
      const child = spawn(executable, [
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
        stdio: ["pipe", "pipe", "pipe"],
        detached: process.platform !== "win32",
      });
      let stdout = "";
      let failure: unknown;
      let diagnostics = "";
      function stop(error: unknown) {
        failure ??= error;
        if (process.platform !== "win32" && child.pid) {
          try { process.kill(-child.pid, "SIGKILL"); } catch { child.kill("SIGKILL"); }
        } else child.kill("SIGKILL");
      }
      const cancel = () => stop(new CodexError("cancelled", "Codex was cancelled."));
      const timer = setTimeout(() => stop(new CodexError("timeout", "Codex timed out.")), timeoutMs);
      signal?.addEventListener("abort", cancel, { once: true });
      if (signal?.aborted) cancel();
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", chunk => { diagnostics = (diagnostics + chunk).slice(-16384); });
      if (!onEvent) child.stdout.on("data", chunk => {
        stdout += chunk;
        if (Buffer.byteLength(stdout) > 1024 * 1024) stop(new CodexError("output-limit", "Codex returned too much data."));
      });
      child.on("error", error => {
        failure ??= new CodexError((error as NodeJS.ErrnoException).code === "ENOENT" ? "missing-executable" : "process-failure",
          (error as NodeJS.ErrnoException).code === "ENOENT" ? "Codex CLI executable was not found." : "Codex run failed.");
      });
      child.once("close", (code, exitSignal) => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", cancel);
        if (failure) reject(failure);
        else if (code !== 0) {
          const category = exitSignal ? "interrupted" : /(?:unauthorized|authentication failed|login required|401 unauthorized)/i.test(diagnostics)
            ? "authentication" : /(?:connection reset|network error|transport error|stream disconnected|connection refused)/i.test(diagnostics)
              ? "transport" : "process-failure";
          reject(new CodexError(category, "Codex run failed. Check `codex login status` and try again."));
        }
        else resolve(stdout);
      });
      if (onEvent) {
        let pending = "";
        let oversized = false;
        function deliver(line: string) {
          let event: CodexEvent;
          try { event = JSON.parse(line); } catch { return; }
          if (typeof event?.type !== "string") return;
          if (event.type === "error" || event.type === "turn.failed") diagnostics = (diagnostics + line).slice(-16384);
          if (failure) return;
          try { onEvent!(event); } catch (error) { stop(error); }
        }
        child.stdout.setEncoding("utf8");
        child.stdout.on("data", (chunk: string) => {
          const lines = chunk.split("\n");
          for (const [index, line] of lines.entries()) {
            if (pending.length + line.length > 1024 * 1024) oversized = true;
            if (!oversized) pending += line;
            if (index < lines.length - 1) {
              if (!oversized) deliver(pending);
              pending = "";
              oversized = false;
            }
          }
        });
        child.stdout.on("end", () => { if (!oversized && pending) deliver(pending); });
      }
      child.stdin?.on("error", () => {}); // An early CLI exit is reported in the callback.
      child.stdin?.end(prompt);
    });
    try {
      if (onEvent && (await stat(finalMessage)).size > 1024 * 1024) throw new CodexError("output-limit", "Codex returned too much data.");
      return JSON.parse(onEvent ? await readFile(finalMessage, "utf8") : output);
    }
    catch (error) {
      if (error instanceof CodexError) throw error;
      if (error instanceof SyntaxError) throw Object.assign(error, { code: "invalid-output" });
      throw new CodexError("invalid-output", "Codex did not produce a final JSON result.");
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
