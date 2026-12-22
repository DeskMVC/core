import { navigate, requestJson } from "@deskmvc/mvc";
import { useEffect, useState, type ReactNode } from "react";
import BoardTabs from "./views/board-tabs.tsx";
import NewProjectDialog from "./views/layout/new-project-dialog.tsx";
import ServerControl from "./views/layout/server-control.tsx";
import { PageLayoutContext, type AppPage } from "./views/page-layout.tsx";
import { pagePaths, projectRoute, screenRoute } from "./views/project-route.ts";
import { demoProject } from "./models/project-info.ts";
import type { ProjectSelection } from "./models/projects.ts";

/**
 * The shared layout for the Workflow, Planner, and Testing pages.
 *
 * Contains project selection, board navigation, toolbar controls, and the server status footer.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  const [page, setPage] = useState<AppPage>("workflow");
  const [actions, setActions] = useState<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<HTMLDivElement | null>(null);
  const [selection, setSelection] = useState<ProjectSelection>();
  const [projectId, setProjectId] = useState(demoProject.id);
  const [newProject, setNewProject] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void requestJson<ProjectSelection>("/api/projects/state").then(setSelection, () => setError("Could not load projects."));
  }, []);

  /** Selects a project or opens the new-project dialog. */
  async function selectProject(id: string) {
    if (id === "__new") {
      setError("");
      setNewProject(true);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const next = await requestJson<ProjectSelection>("/api/projects/select", { id });
      setSelection(next);
      setProjectId(next.selectedId);
      navigate(projectRoute(pagePaths[page], next.selectedId));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not switch projects.");
    } finally {
      setSaving(false);
    }
  }

  /** Creates a project and opens its Planner page. */
  async function createProject(name: string) {
    setSaving(true);
    setError("");
    try {
      const next = await requestJson<ProjectSelection>("/api/projects/create", { name });
      setSelection(next);
      setProjectId(next.selectedId);
      setNewProject(false);
      navigate(projectRoute(pagePaths.planner, next.selectedId));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not create project.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageLayoutContext.Provider value={{ actions, status, setPage, setProject: setProjectId }}>
      <div className="app-shell">
        <header className="toolbar app-toolbar">
          <div className="toolbar-brand">
            <strong className="app-brand">Codex Kanban</strong>
          </div>
          <select className="project-selector" aria-label="Project" value={projectId} disabled={!selection || saving}
            onChange={event => void selectProject(event.target.value)}>
            {(selection?.projects ?? [demoProject]).map(project =>
              <option key={project.id} value={project.id}>{project.name}</option>)}
            <option value="__new">+ New project</option>
          </select>
          <BoardTabs active={page} projectId={projectId} disabled={saving} />
          <div className="layout-tools">
            <div className="toolbar-actions" ref={setActions} />
            <button className="settings-button" aria-label="Settings" disabled={saving}
              title="Settings" onClick={() => navigate(screenRoute("settings", projectId, page))}>
              <span aria-hidden="true">⚙︎</span>
            </button>
          </div>
        </header>
        {error && !newProject && <p className="project-error error" role="alert">{error}</p>}
        {children}
        <footer className="status-bar">
          <ServerControl key={projectId} projectId={projectId} page={page} disabled={saving} />
          <div className="board-status" ref={setStatus} />
        </footer>
        {newProject && <NewProjectDialog saving={saving} error={error}
          onClose={() => setNewProject(false)} onCreate={createProject} />}
      </div>
    </PageLayoutContext.Provider>
  );
}
