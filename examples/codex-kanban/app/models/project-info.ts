/** The identifying metadata and source directory of a Kanban project. */
export type ProjectInfo = {
  /** The project's stable identifier. */
  id: string;
  /** The project's display name. */
  name: string;
  /** The project-relative directory containing application source. */
  sourceDirectory: "task-list" | "app";
};

/** Metadata for the bundled Task List demonstration project. */
export const demoProject: ProjectInfo = {
  id: "demo-tasks",
  name: "demo-tasks",
  sourceDirectory: "task-list",
};
