export interface InstalledPackage {
  name: string;
  version: string;
  root: string;
  peers: Record<string, string>;
}

export function installedPackages(projectRoot: string, names: readonly string[]): InstalledPackage[];
export function provisionDependencies(projectRoot: string, packages: readonly InstalledPackage[]): Promise<void>;
export function copyElectronRuntime(source: string, destination: string): Promise<void>;
export function exportProjectSource(source: string, destination: string, packages?: readonly InstalledPackage[]): Promise<void>;
export function resolveElectronExecutable(projectRoot: string): string;

export interface ForgeConfigOptions {
  appName: string;
  bundleId: string;
  authors: string;
  projectRoot?: string;
  host?: boolean;
  outDir?: string;
}

export function createForgeConfig(options: ForgeConfigOptions): {
  outDir?: string;
  packagerConfig: { asar: false; appBundleId: string };
  makers: { name: string; platforms: ("darwin" | "win32")[]; config?: { name: string; authors: string } }[];
  hooks?: { packageAfterPrune(config: unknown, buildPath: string): Promise<void> };
};

export function retainHostToolchain<Manifest extends { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }>(manifest: Manifest): Omit<Manifest, "dependencies" | "devDependencies"> & { dependencies: Record<string, string>; devDependencies: Record<string, string> };
