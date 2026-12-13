import * as fs from "node:fs/promises";
import { isAbsolute, join, matchesGlob, resolve } from "node:path";

function relativeSegments(path: string) {
  const segments = path.split("/");
  if (
    !path || isAbsolute(path) || /[\\:\0]/.test(path) ||
    segments.includes("..") ||
    (process.platform === "win32" && segments.some((segment) =>
      segment !== "." && (/[. ]$/.test(segment) ||
        /^(con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(segment))
    ))
  ) {
    throw new Error("Expected a workspace-relative path using forward slashes.");
  }
  return segments.filter((segment) => segment && segment !== ".");
}

async function statIfPresent(path: string) {
  try {
    return await fs.lstat(path);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return;
    throw error;
  }
}

function isWorkspaceFile(stats: Awaited<ReturnType<typeof fs.lstat>>) {
  return stats.isFile() && stats.nlink === 1;
}

export async function createWorkspace(directory: string) {
  if (!directory) throw new Error("Expected a workspace directory.");
  const requestedRoot = resolve(directory);
  await fs.mkdir(requestedRoot, { recursive: true });
  if (!(await fs.lstat(requestedRoot)).isDirectory()) {
    throw new Error("Workspace root must be a directory.");
  }

  const root = await fs.realpath(requestedRoot);
  const original = await fs.lstat(root, { bigint: true });

  async function checkRoot() {
    const current = await fs.lstat(root, { bigint: true });
    if (!current.isDirectory() || current.dev !== original.dev || current.ino !== original.ino) {
      throw new Error("Workspace root changed. Open the workspace again.");
    }
  }

  async function checkedPath(path: string, allowRoot = false) {
    const segments = relativeSegments(path);
    if (!allowRoot && segments.length === 0) {
      throw new Error("Expected a path inside the workspace.");
    }

    await checkRoot();
    let target = root;
    for (const segment of segments) {
      target = join(target, segment);
      const stats = await statIfPresent(target);
      if (stats && !stats.isDirectory() && !isWorkspaceFile(stats)) {
        throw new Error("Workspace paths must use directories and regular files without links.");
      }
    }
    return target;
  }

  async function entries(directory: string) {
    const visible: { name: string; directory: boolean }[] = [];
    for (const name of await fs.readdir(directory)) {
      const stats = await statIfPresent(join(directory, name));
      if (stats && (stats.isDirectory() || isWorkspaceFile(stats))) {
        visible.push({ name, directory: stats.isDirectory() });
      }
    }
    return visible;
  }

  return {
    async resolveFilePath(path: string) {
      const target = await checkedPath(path);
      const stats = await statIfPresent(target);
      if (stats && !isWorkspaceFile(stats)) throw new Error("Expected a regular workspace file.");
      return target;
    },
    async readFile(path: string) {
      return fs.readFile(await checkedPath(path));
    },
    async readText(path: string) {
      return fs.readFile(await checkedPath(path), "utf8");
    },
    async writeFile(path: string, data: string | Uint8Array) {
      return fs.writeFile(await checkedPath(path), data);
    },
    async appendFile(path: string, data: string | Uint8Array) {
      return fs.appendFile(await checkedPath(path), data);
    },
    async copyFile(source: string, destination: string) {
      return fs.copyFile(await checkedPath(source), await checkedPath(destination));
    },
    async rename(source: string, destination: string) {
      return fs.rename(await checkedPath(source), await checkedPath(destination));
    },
    async unlink(path: string) {
      return fs.unlink(await checkedPath(path));
    },
    async rm(path: string, options?: { recursive?: boolean; force?: boolean }) {
      return fs.rm(await checkedPath(path), options);
    },
    async stat(path = ".") {
      return fs.lstat(await checkedPath(path, true));
    },
    async mkdir(path: string, options?: { recursive?: boolean }) {
      await fs.mkdir(await checkedPath(path, true), options);
    },
    async readdir(path = ".") {
      const directory = await checkedPath(path, true);
      return (await entries(directory)).map(({ name }) => name).sort();
    },
    async glob(pattern: string) {
      relativeSegments(pattern);
      await checkRoot();
      const matches: string[] = [];

      async function search(directory: string, prefix: string) {
        for (const entry of await entries(directory)) {
          const path = prefix + entry.name;
          if (entry.directory) {
            await search(join(directory, entry.name), path + "/");
          } else if (matchesGlob(path, pattern)) {
            matches.push(path);
          }
        }
      }

      await search(root, "");
      return matches.sort();
    },
  };
}
