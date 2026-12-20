import { randomUUID } from "node:crypto";
import { mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createWorkspace } from "@deskmvc/workspace";

/** The DeskMVC workspace file interface. */
type Workspace = Awaited<ReturnType<typeof createWorkspace>>;
/** The contents of project files by relative path. */
type Snapshot = Map<string, Buffer>;
/** Directories excluded from the implementation workspace. */
const ignored = new Set(["dist", "node_modules", ".git", ".vite"]);
/** The location of the example's installed dependencies. */
const dependencies = fileURLToPath(new URL("../../node_modules", import.meta.url));

/**
 * A staged implementation workspace for a project.
 *
 * Responsible for isolated source changes, conflict detection, and rollback.
 */
export class Project {
  /** Creates a staged project with its original and working source data. */
  private constructor(
    shared: Workspace, base: Snapshot, temporary: string, directory: string, sandbox: Workspace,
  ) {
    this.shared = shared;
    this.base = base;
    this.temporary = temporary;
    this.directory = directory;
    this.sandbox = sandbox;
  }

  /** The live project source workspace. */
  private readonly shared: Workspace;
  /** The original source snapshot for the implementation. */
  private readonly base: Snapshot;
  /** The temporary implementation directory. */
  private readonly temporary: string;
  /** The absolute path of the staged source directory. */
  readonly directory: string;
  /** The isolated implementation workspace. */
  private readonly sandbox: Workspace;
  /** Original file contents available for rollback. */
  private readonly rollbackFiles = new Map<string, Buffer | undefined>();

  /**
   * Creates an isolated implementation workspace.
   *
   * @param source - The absolute project source directory.
   * @returns The staged project.
   */
  static async stage(source: string) {
    const shared = await createWorkspace(source);
    const base = await Project.snapshot(shared);
    const temporary = await mkdtemp(join(tmpdir(), "deskmvc-kanban-dev-"));
    const directory = join(temporary, "data", basename(source));
    try {
      const sandbox = await createWorkspace(directory);
      await symlink(dependencies, join(temporary, "node_modules"), process.platform === "win32" ? "junction" : "dir");
      for (const [path, contents] of base) await Project.write(sandbox, path, contents);
      return new Project(shared, base, temporary, directory, sandbox);
    } catch (failure) {
      await rm(temporary, { recursive: true, force: true });
      throw failure;
    }
  }

  /** Removes the staged implementation workspace. */
  dispose() {
    return rm(this.temporary, { recursive: true, force: true });
  }

  /**
   * Applies the staged implementation changes to the live project.
   *
   * @returns The conflicting file paths, or an empty array when applied successfully.
   */
  async apply() {
    const proposed = await Project.snapshot(this.sandbox);
    const latest = await Project.snapshot(this.shared);
    const changes = [...new Set([...this.base.keys(), ...proposed.keys()])]
      .filter(path => !Project.equal(proposed.get(path), this.base.get(path)) && !Project.equal(proposed.get(path), latest.get(path)));
    const conflicts = changes.filter(path => !Project.equal(this.base.get(path), latest.get(path)));
    if (conflicts.length) return conflicts;

    try {
      for (const path of changes) {
        await Project.write(this.shared, path, proposed.get(path));
        this.rollbackFiles.set(path, latest.get(path));
      }
    } catch (failure) {
      await this.rollback();
      throw failure;
    }
    return [];
  }

  /** Restores the source files affected by the applied implementation. */
  async rollback() {
    for (const [path, contents] of [...this.rollbackFiles].reverse()) {
      await Project.write(this.shared, path, contents);
      this.rollbackFiles.delete(path);
    }
  }

  /** Returns a snapshot of the project files within the specified directory. */
  private static async snapshot(workspace: Workspace, directory = "."): Promise<Snapshot> {
    const files: Snapshot = new Map();
    for (const name of await workspace.readdir(directory)) {
      if (ignored.has(name)) continue;
      const path = directory === "." ? name : `${directory}/${name}`;
      if ((await workspace.stat(path)).isDirectory()) {
        for (const [file, contents] of await Project.snapshot(workspace, path)) files.set(file, contents);
      } else {
        files.set(path, await workspace.readFile(path));
      }
    }
    return files;
  }

  /** Updates or removes a file in the specified workspace. */
  private static async write(workspace: Workspace, path: string, contents: Buffer | undefined) {
    if (contents === undefined) {
      await workspace.rm(path, { force: true });
      return;
    }
    await workspace.mkdir(dirname(path).split("\\").join("/"), { recursive: true });
    const temporary = `.${randomUUID()}.tmp`;
    try {
      await workspace.writeFile(temporary, contents);
      await workspace.rename(temporary, path);
    } finally {
      await workspace.rm(temporary, { force: true });
    }
  }

  /** Determines whether two optional file contents are identical. */
  private static equal(a: Buffer | undefined, b: Buffer | undefined) {
    return a === undefined ? b === undefined : b !== undefined && a.equals(b);
  }
}
