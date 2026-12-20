import type { Issue } from "./issue.ts";

/** The initial issue backlog for the bundled Task List demonstration. */
export const demoIssues: Issue[] = [
    ["Mark tasks complete", "Add a checkbox to every task. Checking it marks the task complete and strikes through its title. Unchecking it restores the active task."],
    ["Remove a task", "Give each task a Remove button with an accessible name that includes its title. Removing a task removes only that row. Show an empty state after the last task is removed."],
    ["Save tasks across reloads", "Persist the task list in localStorage. Reloading restores user changes, including a deliberately empty list. Show starter tasks when there is no saved list."],
    ["Filter tasks by completion", "After completion is available, add All, Active, and Completed filters. Default to All. Switching filters never changes task data, and completing a task in Active hides it immediately."],
    ["Show a task count", "Show the total number of tasks below the list. Update it when a task is added or removed. Use singular copy for exactly one task."],
  ].map(([title, details], index) => ({
    id: `KB-${index + 1}`,
    title,
    details: `Task List app in task-list/main.jsx (relative to the project folder). ${details}`,
    stage: "Backlog" as const,
    ...(index === 3 ? { dependsOn: ["KB-1"] } : {}),
  }));
