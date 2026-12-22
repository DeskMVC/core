import { createContext, useContext, useLayoutEffect } from "react";
import type { ProjectInfo } from "../models/project-info.ts";

/** The main board page identities. */
export type AppPage = "workflow" | "planner" | "testing";

/** The shared board layout's active page, project, toolbar, and footer context. */
export const PageLayoutContext = createContext<{
  actions: HTMLDivElement | null;
  status: HTMLDivElement | null;
  setPage: (page: AppPage) => void;
  setProject: (id: string) => void;
} | null>(null);

/**
 * Registers the current board page with its shared layout.
 *
 * @param page - The active board page.
 * @param project - The associated project.
 * @returns The shared layout context.
 */
export function usePageLayout(page: AppPage, project: ProjectInfo) {
  const layout = useContext(PageLayoutContext);
  const setPage = layout?.setPage;
  const setProject = layout?.setProject;
  useLayoutEffect(() => {
    setPage?.(page);
    setProject?.(project.id);
  }, [page, project.id, setPage, setProject]);
  return layout;
}
