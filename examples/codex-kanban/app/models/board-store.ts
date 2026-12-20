import type { Issue, Stage } from "./issue.ts";
import type { Feature } from "./feature.ts";
import type { LegacySkills } from "./settings.ts";
import { demoIssues } from "./demo-issues.ts";
import { demoProject } from "./project-info.ts";
import type { ProjectWorkspace } from "./project-workspace.ts";

/** The persisted collection of issues and feature plans. */
type BoardData = { issues: Issue[]; features: Feature[] };
/** The on-disk board format, including legacy stage and skill fields. */
type SavedBoard = {
  issues: (Omit<Issue, "stage"> & { stage: Stage | "Production" })[];
  features?: Feature[];
  skills?: LegacySkills;
};

/**
 * The project's persistent board data.
 *
 * Responsible for loading and saving issues and feature plans.
 */
export class BoardStore {
  /** The project workspace containing the board file. */
  private readonly workspace: ProjectWorkspace;
  /** The current board snapshot. */
  private data: BoardData;
  /** Agent skills from older board files. */
  readonly legacySkills: LegacySkills | undefined;
  /** Whether the saved board requires migration. */
  private readonly needsMigration: boolean;

  /** Creates a board store from its loaded project data. */
  private constructor(workspace: ProjectWorkspace, data: BoardData, legacySkills: LegacySkills | undefined, needsMigration: boolean) {
    this.workspace = workspace;
    this.data = data;
    this.legacySkills = legacySkills;
    this.needsMigration = needsMigration;
  }

  /**
   * Opens the project's board store.
   *
   * @param workspace - The project containing the board data.
   * @returns The loaded board store.
   */
  static async open(workspace: ProjectWorkspace) {
    const saved = await workspace.readJson<SavedBoard>("board.json");
    const defaults = { issues: workspace.project.id === demoProject.id ? demoIssues : [], features: [] };
    const summaryMarker = "\n\nCodex implementation and verification: ";
    let migrated = !saved || saved.skills !== undefined;
    const issues = saved?.issues.map(issue => {
      const stage = issue.stage === "Production" ? "Done" : issue.stage;
      const summaryStart = issue.details.indexOf(summaryMarker);
      if (stage !== issue.stage || summaryStart >= 0) migrated = true;
      if (summaryStart < 0) return { ...issue, stage };
      return {
        ...issue, stage, details: issue.details.slice(0, summaryStart),
        implementationSummary: issue.details.slice(summaryStart + summaryMarker.length),
      };
    }) ?? defaults.issues;
    return new BoardStore(workspace, { issues, features: saved?.features ?? [] }, saved?.skills, migrated);
  }

  /** Persists a new board or its migrated data. */
  async initialize() { if (this.needsMigration) await this.workspace.saveJson("board.json", this.data); }

  /** Returns the current board data. */
  read() { return this.data; }

  /**
   * Saves changes to the board data.
   *
   * @param next - The issue and feature collections to replace.
   */
  async update(next: Partial<BoardData>) {
    const data = { ...this.data, ...next };
    await this.workspace.saveJson("board.json", data);
    this.data = data;
  }

  /** Returns the initial board data for the project. */
  private defaults(): BoardData {
    return { issues: this.workspace.project.id === demoProject.id ? demoIssues : [], features: [] };
  }

  /** Persists the project's default board data. */
  async writeDefaults() { await this.workspace.saveJson("board.json", this.defaults()); }
  /** Restores the default board data in memory. */
  restoreDefaults() { this.data = this.defaults(); }
}
