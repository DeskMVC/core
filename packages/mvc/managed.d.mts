import type { ChildProcessWithoutNullStreams } from "node:child_process";
import type { IsolationOptions, IsolatedCommand } from "./isolation.mjs";

export interface ManagedApplicationOptions {
  executable: string;
  sourceRoot: string;
  workspaceRoot: string;
  identity: string;
  title?: string;
  readRoots?: string[];
  executables?: string[];
  network?: boolean;
  startupTimeout?: number;
  shutdownTimeout?: number;
  onOutput?: (stream: "stdout" | "stderr", chunk: string) => void;
  isolate?: (options: IsolationOptions) => IsolatedCommand | Promise<IsolatedCommand>;
}

export interface ManagedApplicationExit {
  code: number | null;
  signal: NodeJS.Signals | null;
}

export interface ManagedApplication {
  child: ChildProcessWithoutNullStreams;
  exited: Promise<ManagedApplicationExit>;
  close(): Promise<ManagedApplicationExit>;
  readonly diagnostics: string;
}

export function launchManagedApp(options: ManagedApplicationOptions): Promise<ManagedApplication>;
