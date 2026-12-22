import { requestJson } from "@deskmvc/mvc";
import type { AppPage } from "./page-layout.tsx";

/** The MVC routes for the main board pages. */
export const pagePaths: Record<AppPage, string> = {
  planner: "/planner",
  workflow: "/?view=workflow",
  testing: "/testing",
};

/** Returns a standalone screen route for the selected project and originating page. */
export function screenRoute(screen: "settings" | "servers", projectId: string, from: AppPage) {
  return projectRoute(`/screens/${screen}?from=${from}`, projectId);
}

/**
 * Returns an MVC route scoped to the specified project.
 *
 * @param path - The MVC route, including any existing query parameters.
 * @param projectId - The project ID.
 */
export function projectRoute(path: string, projectId: string) {
  return `${path}${path.includes("?") ? "&" : "?"}project=${encodeURIComponent(projectId)}`;
}

/**
 * Submits a project-scoped JSON request to an MVC action.
 *
 * @param projectId - The target project ID.
 * @param path - The MVC action route.
 * @param body - Optional request data.
 * @returns The typed action response.
 */
export function projectRequest<T>(projectId: string, path: string, body?: unknown) {
  return requestJson<T>(projectRoute(path, projectId), body);
}
