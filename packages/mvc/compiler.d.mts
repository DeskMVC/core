export interface CompilerLocation {
  version: string;
  cli: string;
  native?: string;
}

export function resolveCompiler(root?: string): CompilerLocation;
