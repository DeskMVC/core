import type { PlannerState } from "../../models/feature.ts";

/** The selected feature's draft issues, dependencies, and backlog promotion controls. */
export default function PlannedIssues({ feature, disabled, onAdd }: {
  feature?: PlannerState["features"][number];
  disabled: boolean;
  onAdd: (draftId?: string) => Promise<void>;
}) {
  return (
    <section className="planner-drafts" aria-labelledby="planned-issues-heading">
      <header>
        <h2 id="planned-issues-heading">Issues</h2>
        {feature?.drafts.some(draft => !draft.issueId) &&
          <button className="primary" disabled={disabled} onClick={() => void onAdd()}>Add all to Backlog</button>}
      </header>
      {!feature && <p className="hint">Generated issues will appear here.</p>}
      {feature?.drafts.map(draft => <article className="planner-draft" key={draft.id}>
        <h3>{draft.title}</h3>
        <p>{draft.details}</p>
        {draft.blocksDevelopment && <small className="dependency-note">
          {draft.stage === "Testing" || draft.stage === "Done" ? "Foundation implemented" : "Blocks Dev queue"}
        </small>}
        {!!(draft.dependsOnDrafts?.length || draft.dependsOnIssues?.length) && <small className="dependency-note">
          Requires {[
            ...(draft.dependsOnDrafts ?? []).map(id => {
              const prerequisite = feature.drafts.find(item => item.id === id);
              return prerequisite?.issueId ?? prerequisite?.title ?? "a planned issue";
            }),
            ...(draft.dependsOnIssues ?? []),
          ].join(", ")}
        </small>}
        {draft.issueId ? <small>{draft.issueId} · {draft.stage}</small>
          : <button disabled={disabled} onClick={() => void onAdd(draft.id)}>Add to Backlog</button>}
      </article>)}
    </section>
  );
}
