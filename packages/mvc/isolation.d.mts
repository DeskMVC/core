export interface IsolationOptions {
  executable: string;
  args?: string[];
  writableRoots: string[];
  readRoots?: string[];
  readonlyRoots?: string[];
  executables?: string[];
  network?: boolean;
}

export interface IsolatedCommand {
  executable: string;
  args: string[];
}

export function isolatedCommand(options: IsolationOptions): IsolatedCommand;
