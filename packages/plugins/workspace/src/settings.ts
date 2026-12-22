import { isAbsolute, relative, resolve, sep } from "node:path";

export type WorkspaceSettings = {
  rootPath: string;
};

export const settings: WorkspaceSettings = {
  rootPath: ":project/workspace",
};

export function resolveWorkspaceRoot(
  projectRoot: string,
  { rootPath = settings.rootPath }: Partial<WorkspaceSettings> = {},
) {
  const managedRoot = process.env.DESKMVC_WORKSPACE_ROOT;
  if (managedRoot) {
    if (rootPath === settings.rootPath) return resolve(managedRoot);
    if (rootPath.startsWith(":project/")) return resolveProjectPath(managedRoot, rootPath);
  }
  return resolveProjectPath(projectRoot, rootPath);
}

export function resolveProjectPath(projectRoot: string, path: string) {
  if (isAbsolute(path)) return path;
  if (!path.startsWith(":project/")) {
    throw new Error("Expected an absolute path or a path starting with :project/.");
  }

  const suffix = path.slice(":project/".length);
  const directory = resolve(projectRoot, suffix);
  const relativePath = relative(projectRoot, directory);
  if (isAbsolute(suffix) || isAbsolute(relativePath) ||
      relativePath === ".." || relativePath.startsWith(`..${sep}`)) {
    throw new Error("The path must stay inside the project.");
  }

  return directory;
}
