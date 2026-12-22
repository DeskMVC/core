import { Issues, type Stage } from "./issue.ts";
import type { ProjectWorkspace } from "./project-workspace.ts";

/** The available persisted board views. */
export type BoardView = "workflow" | "testing";
/** The project's agent instructions and selected board view. */
export type SettingsData = { skills: Record<Stage, string>; view: BoardView };
/** Agent instructions from earlier board storage formats. */
export type LegacySkills = Partial<SettingsData["skills"]> & { Production?: string };

/** The default project view and workflow agent skills. */
const defaults: SettingsData = {
  view: "workflow",
  skills: {
    Backlog: "# Backlog agent\n\nMove clear, unblocked issues to Dev. Keep at most two issues in Dev and prioritize issues that unlock other work.",
    Dev: "# Dev agent\n\nMove issues to Testing when the issue details confirm implementation is complete. Return blocked issues to Backlog when they need more definition.",
    Testing: "# Testing agent\n\nMove issues to Done when the details confirm passing tests and release approval. Return issues with documented test failures to Dev.",
    Done: "# Done agent\n\nKeep released issues in Done. Return an issue to Testing when the details document a rollback or post-release regression that needs verification.",
  }
};

/**
 * The project's workflow settings.
 *
 * Responsible for agent skill instructions and the persisted board view.
 */
export class Settings {
  /** The workspace containing the settings file. */
  private readonly workspace: ProjectWorkspace;
  /** The current project settings. */
  private data: SettingsData;

  /** Creates a settings model from the loaded project configuration. */
  private constructor(workspace: ProjectWorkspace, data: SettingsData) {
    this.workspace = workspace;
    this.data = data;
  }

  /**
   * Opens the project's workflow settings.
   *
   * @param workspace - The project workspace.
   * @param legacy - Optional agent skills from an earlier board format.
   * @returns The loaded settings model.
   */
  static async open(workspace: ProjectWorkspace, legacy?: LegacySkills) {
    const saved = await workspace.readJson<Partial<SettingsData> & { devConcurrency?: unknown }>("settings.json");
    const { Production, ...savedSkills } = legacy ?? {};
    const settings: SettingsData = {
      view: saved?.view === "testing" ? "testing" : "workflow",
      skills: {
        ...defaults.skills,
        ...savedSkills,
        Done: savedSkills.Done ?? Production ?? defaults.skills.Done,
        ...saved?.skills,
      },
    };
    const model = new Settings(workspace, settings);
    if (!saved || "devConcurrency" in saved || legacy !== undefined) await model.save(settings);
    return model;
  }

  /** Returns the current project settings. */
  read() { return this.data; }

  /**
   * Updates the instructions for a workflow agent.
   *
   * @param stage - The agent's workflow stage.
   * @param skill - The agent's Markdown instructions.
   * @throws If the stage or instructions are invalid.
   */
  async setSkill(stage: unknown, skill: unknown) {
    if (!Issues.isStage(stage) || typeof skill !== "string" || !skill.trim() || skill.length > 12_000) {
      throw new Error("Enter a skill of up to 12,000 characters.");
    }
    await this.save({ ...this.data, skills: { ...this.data.skills, [stage]: skill } });
  }

  /**
   * Changes the project's saved board view.
   *
   * @param view - The requested board view.
   * @returns Whether the selected view changed.
   */
  async setView(view: unknown) {
    if (view !== "workflow" && view !== "testing") throw new Error("Unknown board view.");
    if (this.data.view === view) return false;
    await this.save({ ...this.data, view });
    return true;
  }

  /** Persists the default project settings. */
  async writeDefaults() { await this.workspace.saveJson("settings.json", defaults); }
  /** Restores the default settings in memory. */
  restoreDefaults() { this.data = defaults; }

  /** Persists the supplied project settings. */
  private async save(next: SettingsData) {
    await this.workspace.saveJson("settings.json", next);
    this.data = next;
  }
}
