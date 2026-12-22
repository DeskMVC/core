import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveWorkspaceRoot } from "@deskmvc/workspace/settings";
import config from "../../app.ts";
import { demoProject, type ProjectInfo } from "./project-info.ts";

/** The filesystem location of the Kanban example. */
const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
/** The DeskMVC workspace file interface. */
export type Workspace = Awaited<ReturnType<typeof createWorkspace>>;

/**
 * The persistent filesystem workspace for a Kanban project.
 *
 * Responsible for source initialization, project data storage, and workspace reset.
 */
export class ProjectWorkspace {
  /** The project's file access interface. */
  readonly files: Workspace;
  /** The workspace's associated project metadata. */
  readonly project: ProjectInfo;

  /** Creates a project workspace for the supplied file interface and metadata. */
  private constructor(files: Workspace, project: ProjectInfo) {
    this.files = files;
    this.project = project;
  }

  /**
   * Opens a Kanban project workspace.
   *
   * @param root - The workspace root directory.
   * @param project - The associated project metadata.
   * @returns The initialized project workspace.
   */
  static async open(root = join(resolveWorkspaceRoot(projectRoot, config.settings.workspace), demoProject.id), project: ProjectInfo = demoProject) {
    const workspace = new ProjectWorkspace(await createWorkspace(root), project);
    if (!(await workspace.files.readdir()).includes(project.sourceDirectory)) {
      const temporary = `.${randomUUID()}.tmp`;
      try {
        await workspace.installStarter(temporary);
        await workspace.files.rename(temporary, project.sourceDirectory);
      } finally {
        await workspace.files.rm(temporary, { recursive: true, force: true });
      }
    }
    return workspace;
  }

  /** Installs the project's initial source files in the specified directory. */
  private async installStarter(directory: string) {
    await this.files.mkdir(directory);
    if (this.project.id !== demoProject.id) return;
    for (const name of ["index.html", "main.jsx", "styles.css"]) {
      const contents = await readFile(new URL(`../../starter/task-list/${name}`, import.meta.url));
      await this.files.writeFile(`${directory}/${name}`, contents);
    }
  }

  /** Returns the absolute project workspace path. */
  async directory() { return dirname(await this.files.resolveFilePath(".project-root")); }

  /**
   * Returns the absolute application source directory.
   *
   * @throws If the source directory is missing.
   */
  async sourceDirectory() {
    const directory = this.project.sourceDirectory;
    if (!(await this.files.stat(directory)).isDirectory()) throw new Error("Project source directory is missing.");
    return dirname(await this.files.resolveFilePath(`${directory}/.project-root`));
  }

  /**
   * Saves a JSON data file within the project workspace.
   *
   * @param filename - The workspace-relative destination.
   * @param data - The data to persist.
   */
  async saveJson(filename: string, data: object) {
    const temporary = `.${randomUUID()}.tmp`;
    try {
      await this.files.writeFile(temporary, JSON.stringify(data, null, 2) + "\n");
      await this.files.rename(temporary, filename);
    } finally {
      await this.files.rm(temporary, { force: true });
    }
  }

  /**
   * Reads a JSON data file from the project workspace.
   *
   * @param filename - The workspace-relative file path.
   * @returns The decoded data, or undefined if the file does not exist.
   */
  async readJson<T>(filename: string): Promise<T | undefined> {
    try { return JSON.parse(await this.files.readText(filename)) as T; }
    catch (error) {
      if (!(error instanceof Error) || !("code" in error) || error.code !== "ENOENT") throw error;
    }
  }

  /**
   * Restores the project's initial source and requested persisted data.
   *
   * @param paths - The workspace-relative data paths to reset.
   * @param writeDefaults - The operation that persists default project data.
   */
  async reset(paths: string[], writeDefaults: () => Promise<void>) {
    const replacement = `.${randomUUID()}.tmp`;
    const sources = [this.project.sourceDirectory, ...paths];
    const backups = new Map<string, string>();
    let replacing = false;
    try {
      await this.installStarter(replacement);
      const existing = await this.files.readdir();
      for (const path of sources) {
        if (!existing.includes(path)) continue;
        const backup = `.${randomUUID()}.tmp`;
        await this.files.rename(path, backup);
        backups.set(path, backup);
      }
      replacing = true;
      await this.files.rename(replacement, this.project.sourceDirectory);
      await writeDefaults();
    } catch (failure) {
      if (replacing) {
        for (const path of sources) await this.files.rm(path, { recursive: true, force: true });
      }
      for (const [path, backup] of backups) await this.files.rename(backup, path);
      throw failure;
    } finally {
      await this.files.rm(replacement, { recursive: true, force: true });
    }
    for (const backup of backups.values()) await this.files.rm(backup, { recursive: true, force: true });
  }
}
