import type { Issue } from "./issue.ts";

/** The project's issue dependency rules. */
export class Dependencies {
  /**
   * Identifies the development blockers for each issue.
   *
   * @param issues - The project's current issue collection.
   * @returns A map of issue IDs to their unresolved prerequisite IDs.
   */
  static developmentBlockers(issues: Issue[]): Record<string, string[]> {
    const byId = new Map(issues.map(issue => [issue.id, issue]));

    const gate = issues.find(issue => issue.blocksDevelopment && !Dependencies.implementationReady(issue) &&
      !Dependencies.waitingForClarification(issue, byId));
    const allowed = new Set<string>();
    if (gate) Dependencies.allowPrerequisites(gate.id, byId, allowed);

    const blockers: Record<string, string[]> = {};
    for (const issue of issues) {
      if (issue.stage !== "Backlog" && issue.stage !== "Dev") continue;
      const pending = new Set((issue.dependsOn ?? []).filter(id => !Dependencies.implementationReady(byId.get(id))));
      if (gate && !allowed.has(issue.id)) pending.add(gate.id);
      if (pending.size) blockers[issue.id] = [...pending];
    }
    return blockers;
  }

  /** Determines whether an issue has reached a stage that satisfies implementation dependencies. */
  private static implementationReady(issue: Issue | undefined) {
    return issue?.stage === "Testing" || issue?.stage === "Done";
  }

  /** Determines whether an issue or its prerequisites are awaiting clarification. */
  private static waitingForClarification(issue: Issue, issues: Map<string, Issue>, visited = new Set<string>()): boolean {
    if (Dependencies.implementationReady(issue) || visited.has(issue.id)) return false;
    visited.add(issue.id);
    if (issue.clarification) return true;
    for (const id of issue.dependsOn ?? []) {
      const prerequisite = issues.get(id);
      if (prerequisite && Dependencies.waitingForClarification(prerequisite, issues, visited)) return true;
    }
    return false;
  }

  /** Adds a foundation issue and its prerequisite IDs to the eligible set. */
  private static allowPrerequisites(id: string, issues: Map<string, Issue>, allowed: Set<string>) {
    if (allowed.has(id)) return;
    allowed.add(id);
    for (const prerequisite of issues.get(id)?.dependsOn ?? []) {
      Dependencies.allowPrerequisites(prerequisite, issues, allowed);
    }
  }
}
