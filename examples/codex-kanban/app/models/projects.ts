import { randomUUID } from "node:crypto";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createWorkspace } from "@deskmvc/workspace";
import { resolveWorkspaceRoot } from "@deskmvc/workspace/settings";
import config from "../../app.ts";
import { Manager } from "./manager.ts";
import { demoProject, type ProjectInfo } from "./project-info.ts";

/** The project registry and its currently selected project ID. */
export type ProjectSelection = { selectedId: string; projects: ProjectInfo[] };

/** The filesystem location of the Kanban example. */
const projectRoot = fileURLToPath(new URL("../../", import.meta.url));
/** The configured parent directory for project workspaces. */
const projectsRoot = resolveWorkspaceRoot(projectRoot, config.settings.workspace);
/** The allowed format for filesystem-safe project IDs. */
const safeId = /^[a-z0-9][a-z0-9-]{0,79}$/;

/**
 * The application's project registry.
 *
 * Responsible for project creation, selection, and access to project workflow managers.
 */
export class Projects {
  /** The current registry and selected project ID. */
  private selection: ProjectSelection = { selectedId: demoProject.id, projects: [demoProject] };
  /** The initialized or pending workflow managers by project ID. */
  private managers = new Map<string, Promise<Manager>>();
  /** The pending registry operation queue. */
  private pending = Promise.resolve();
  /** The shared application-wide project registry. */
  private static instance: Promise<Projects> | undefined;

  /** The workspace containing the project registry. */
  private readonly workspace: Awaited<ReturnType<typeof createWorkspace>>;

  /** Creates the registry for the supplied workspace. */
  private constructor(workspace: Awaited<ReturnType<typeof createWorkspace>>) {
    this.workspace = workspace;
  }

  /**
   * Opens a project registry.
   *
   * @param root - The registry workspace directory.
   * @param legacyApp - The optional former single-project application location.
   * @returns The initialized registry.
   */
  static async open(root: string, legacyApp?: string) {
    const projects = new Projects(await createWorkspace(root));
    await projects.initialize(legacyApp);
    return projects;
  }

  /** Returns the application's shared project registry. */
  static getProjects() {
    this.instance ??= this.open(projectsRoot, projectRoot).catch(error => {
      this.instance = undefined;
      throw error;
    });
    return this.instance;
  }

  /** Returns the workflow manager for the specified or currently selected project. */
  static async getManager(projectId?: string) {
    return (await this.getProjects()).manager(projectId);
  }

  /** Loads the project registry and any supported legacy project data. */
  private async initialize(legacyApp?: string) {
    if (!(await this.workspace.readdir()).includes(demoProject.id) && legacyApp) {
      const legacy = await createWorkspace(legacyApp);
      if ((await legacy.readdir()).includes("data")) {
        await legacy.rename("data", `projects/${demoProject.id}`);
      }
    }
    if ((await this.workspace.readdir()).includes("projects.json")) {
      this.selection = JSON.parse(await this.workspace.readText("projects.json")) as ProjectSelection;
    } else {
      this.selection = { selectedId: demoProject.id, projects: [demoProject] };
      await this.save(this.selection);
    }
  }

  /** Persists an updated project registry and selection. */
  private async save(next: ProjectSelection) {
    const temporary = `.${randomUUID()}.tmp`;
    try {
      await this.workspace.writeFile(temporary, JSON.stringify(next, null, 2) + "\n");
      await this.workspace.rename(temporary, "projects.json");
    } finally {
      await this.workspace.rm(temporary, { force: true });
    }
    this.selection = next;
  }

  /** Schedules an operation on the project registry. */
  private serialize<T>(work: () => Promise<T>) {
    const result = this.pending.then(work);
    this.pending = result.then(() => {}, () => {});
    return result;
  }

  /**
   * Returns a registered project by ID.
   *
   * @throws If the project does not exist or its ID is invalid.
   */
  private findProject(id: unknown) {
    const project = this.selection.projects.find(item => item.id === id);
    if (!project || !safeId.test(project.id)) throw new Error("Project not found.");
    return project;
  }

  /** Returns the absolute workspace directory for a registered project. */
  private async projectDirectory(project: ProjectInfo) {
    await this.workspace.mkdir(project.id, { recursive: true });
    return dirname(await this.workspace.resolveFilePath(`${project.id}/.project-root`));
  }

  /** Returns the current project registry and selection. */
  state() { return this.selection; }

  /**
   * Selects an existing project.
   *
   * @param id - The project ID.
   * @returns The updated project selection.
   */
  select(id: unknown) {
    return this.serialize(async () => {
      const project = this.findProject(id);
      if (this.selection.selectedId !== project.id) await this.save({ ...this.selection, selectedId: project.id });
      return this.selection;
    });
  }

  /**
   * Creates and selects a project.
   *
   * @param name - The project display name.
   * @returns The updated project registry.
   * @throws If the project name is invalid.
   */
  create(name: unknown) {
    return this.serialize(async () => {
      if (typeof name !== "string" || !name.trim() || name.length > 80) {
        throw new Error("Enter a project name of up to 80 characters.");
      }
      const base = name.trim().toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 68).replace(/-+$/g, "");
      const occupied = new Set([...(await this.workspace.readdir()), ...this.selection.projects.map(project => project.id)]);
      let id = base || "project";
      while (occupied.has(id)) id = `${base.slice(0, 68) || "project"}-${randomUUID().slice(0, 8)}`;
      const project: ProjectInfo = { id, name: name.trim(), sourceDirectory: "app" };
      const directory = await this.projectDirectory(project);
      const manager = Manager.open(directory, project);
      await manager;
      await this.save({ selectedId: id, projects: [...this.selection.projects, project] });
      this.managers.set(project.id, manager);
      return this.selection;
    });
  }

  /** Returns the workflow manager for a registered project. */
  manager(id = this.selection.selectedId) {
    const project = this.findProject(id);
    let manager = this.managers.get(project.id);
    if (!manager) {
      manager = this.projectDirectory(project).then(directory => Manager.open(directory, project)).catch(error => {
        this.managers.delete(project.id);
        throw error;
      });
      this.managers.set(project.id, manager);
    }
    return manager;
  }
}
