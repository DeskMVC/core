// DeskMVC reads this entry point to configure the Electron window and workspace plugin. The :project
// token resolves relative to this example, so each project persists under its projects directory.
export default {
  window: { title: "Codex Kanban", width: 1280, height: 850 },
  settings: { workspace: { rootPath: ":project/projects" } },
};
