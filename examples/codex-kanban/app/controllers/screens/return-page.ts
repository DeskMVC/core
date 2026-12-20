import type { AppPage } from "../../views/page-layout.tsx";

/**
 * Resolves an allowed board page for standalone screen navigation.
 *
 * @param value - The requested return page.
 * @returns The validated page, with Workflow as the default.
 */
export function returnPage(value: string | undefined): AppPage {
  return value === "planner" || value === "testing" ? value : "workflow";
}
