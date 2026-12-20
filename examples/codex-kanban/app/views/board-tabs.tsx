import { navigate } from "@deskmvc/mvc";
import { projectRoute } from "./project-route.ts";
import type { AppPage } from "./page-layout.tsx";

/** The main board navigation tabs and their routes. */
const tabs = [
  { id: "planner", label: "Planner", path: "/planner" },
  { id: "workflow", label: "Workflow", path: "/?view=workflow" },
  { id: "testing", label: "Testing", path: "/testing" },
] as const;

/** The navigation tabs for Planner, Workflow, and Testing. */
export default function BoardTabs({ active, projectId, disabled }: { active: AppPage; projectId: string; disabled: boolean }) {
  return (
    <nav className="board-views" aria-label="Board pages">
      {tabs.map(tab => <button key={tab.id} type="button" aria-current={active === tab.id ? "page" : undefined}
        disabled={disabled} onClick={() => { if (active !== tab.id) navigate(projectRoute(tab.path, projectId)); }}>{tab.label}</button>)}
    </nav>
  );
}
