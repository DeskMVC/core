import { randomUUID } from "node:crypto";
import { Issues } from "./issue.ts";
import { Codex } from "./codex.ts";
import type { BoardStore } from "./board-store.ts";
import type { ProjectInfo } from "./project-info.ts";
import type { WorkflowSession } from "./workflow-session.ts";

/** A project feature plan and its associated issue drafts. */
export type Feature = {
  id: string;
  title: string;
  description: string;
  drafts: {
    id: string;
    title: string;
    details: string;
    issueId?: string;
    dependsOnDrafts?: string[];
    dependsOnIssues?: string[];
    blocksDevelopment?: boolean;
  }[];
};
/** An issue proposal returned by the planning agent, including prerequisite references. */
export type PlannedIssue = {
  title: string;
  details: string;
  dependsOn: number[];
  dependsOnIssues: string[];
  blocksDevelopment: boolean;
};

/**
 * The project's feature planning model.
 *
 * Responsible for feature drafts, planning progress, and promotion of drafts to backlog issues.
 */
export class Features {
  /** Active feature planning requests. */
  private planning = new Set<AbortController>();
  /** The project's board and feature storage. */
  private readonly store: BoardStore;
  /** The shared workflow session. */
  private readonly session: WorkflowSession;
  /** The project associated with these feature plans. */
  private readonly project: ProjectInfo;
  /** The handler for changes affecting the issue board. */
  private readonly onBoardChanged: () => Promise<void>;

  /** Creates the feature planning model for a project. */
  constructor(store: BoardStore, session: WorkflowSession,
    project: ProjectInfo, onBoardChanged: () => Promise<void>) {
    this.store = store;
    this.session = session;
    this.project = project;
    this.onBoardChanged = onBoardChanged;
  }

  /** Cancels active feature planning requests. */
  cancel() {
    for (const request of this.planning) request.abort();
    this.planning.clear();
  }

  /** Returns feature plans and their current linked issue progress. */
  plannerState() {
    const { issues, features } = this.store.read();
    const byId = new Map(issues.map(issue => [issue.id, issue]));
    return {
      version: this.session.version,
      features: features.map(feature => {
        const drafts = feature.drafts.map(draft => {
          const issue = draft.issueId ? byId.get(draft.issueId) : undefined;
          return issue ? { ...draft, title: issue.title, details: issue.details, stage: issue.stage }
            : { ...draft, stage: null };
        });
        const status = drafts.every(draft => draft.stage === "Done") ? "Done"
          : drafts.some(draft => draft.issueId) ? "In progress" : "Draft";
        return { ...feature, drafts, status };
      }),
    };
  }

  /**
   * Creates a feature plan from a user request.
   *
   * @param description - The requested feature and its requirements.
   * @returns The planner state and ID of the new feature.
   * @throws If the feature description is invalid.
   */
  async generateFeature(description: unknown) {
    if (typeof description !== "string" || !description.trim() || description.length > 8_000) {
      throw new Error("Enter a feature description of up to 8,000 characters.");
    }
    const request = new AbortController();
    this.planning.add(request);
    try {
      const plan = await Codex.planFeature(description.trim(), this.store.read().issues, request.signal, this.project);
      return await this.session.serialize(async () => {
        request.signal.throwIfAborted();
        const current = this.store.read();
        const draftIds = plan.issues.map(() => randomUUID());
        const feature = {
          id: randomUUID(), title: plan.title.trim(), description: description.trim(),
          drafts: plan.issues.map((issue, index) => ({
            id: draftIds[index], title: issue.title, details: issue.details,
            dependsOnDrafts: [...new Set(issue.dependsOn.map(position => draftIds[position - 1]))],
            dependsOnIssues: [...new Set(issue.dependsOnIssues)],
            blocksDevelopment: issue.blocksDevelopment,
          })),
        };
        await this.store.update({ features: [...current.features, feature] });
        this.session.changed();
        return { ...this.plannerState(), selectedId: feature.id };
      });
    } finally {
      this.planning.delete(request);
    }
  }

  /**
   * Promotes a feature's issue drafts to the backlog, including required prerequisites.
   *
   * @param featureId - The feature to promote.
   * @param draftId - An optional individual draft ID. Omit it to promote the entire feature.
   * @returns The updated planner state.
   */
  addPlannedIssues(featureId: unknown, draftId: unknown) {
    return this.session.serialize(async () => {
      const current = this.store.read();
      const feature = current.features.find(item => item.id === featureId);
      if (!feature || (draftId !== undefined && !feature.drafts.some(draft => draft.id === draftId))) {
        throw new Error("This planned issue is no longer available.");
      }
      const issues = [...current.issues];
      const requested = new Set(draftId === undefined ? feature.drafts.map(draft => draft.id) : [String(draftId)]);
      const byId = new Map(feature.drafts.map(draft => [draft.id, draft]));
      if (typeof draftId === "string") {
        this.includePrerequisites(draftId, byId, requested);
        for (const draft of feature.drafts) {
          if (!draft.blocksDevelopment || requested.has(draft.id)) continue;
          requested.add(draft.id);
          this.includePrerequisites(draft.id, byId, requested);
        }
      }
      let nextId = Issues.nextId(issues);
      const drafts = feature.drafts.map(draft => draft.issueId || !requested.has(draft.id)
        ? draft : { ...draft, issueId: `KB-${nextId++}` });
      const linkedIds = new Map(drafts.map(draft => [draft.id, draft.issueId]));
      for (const draft of drafts) {
        if (!draft.issueId || byId.get(draft.id)?.issueId) continue;
        const dependsOn: string[] = [...draft.dependsOnIssues ?? []];
        for (const id of draft.dependsOnDrafts ?? []) {
          const prerequisite = linkedIds.get(id);
          if (!prerequisite) throw new Error("A planned prerequisite is missing.");
          dependsOn.push(prerequisite);
        }
        issues.push({
          id: draft.issueId, title: draft.title, details: draft.details, stage: "Backlog",
          ...(dependsOn.length && { dependsOn: [...new Set(dependsOn)] }),
          ...(draft.blocksDevelopment && { blocksDevelopment: true }),
        });
      }
      await this.store.update({
        issues,
        features: current.features.map(item => item === feature ? { ...feature, drafts } : item),
      });
      await this.onBoardChanged();
      return this.plannerState();
    });
  }

  /** Collects the prerequisite draft IDs required by a selected feature draft. */
  private includePrerequisites(id: string, drafts: Map<string, Feature["drafts"][number]>, requested: Set<string>) {
    for (const prerequisite of drafts.get(id)?.dependsOnDrafts ?? []) {
      if (requested.has(prerequisite)) continue;
      requested.add(prerequisite);
      this.includePrerequisites(prerequisite, drafts, requested);
    }
  }
}

/** The renderer-facing state of project features and their issue drafts. */
export type PlannerState = ReturnType<Features["plannerState"]>;
