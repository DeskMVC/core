export interface PluginCatalogEntry {
  slug: string;
  name: string;
  package: string;
  version: string;
  description: string;
  category: string;
  status: string;
  documentation: string;
  peers: Record<string, string>;
  engines: Record<string, string>;
  platforms: string[] | null;
  capabilities: Record<string, unknown> | null;
}

export interface PluginCatalog {
  schemaVersion: 1;
  framework: Record<string, { version: string; peers: Record<string, string> }>;
  toolchain: { typescriptMajors: number[]; node: string; typescript: string; electron: string; vite: string };
  plugins: PluginCatalogEntry[];
}

export function pluginCatalog(): Promise<PluginCatalog>;
