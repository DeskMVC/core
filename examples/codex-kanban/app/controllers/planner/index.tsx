import { projectRequest } from "../../views/project-route.ts";
import type { ProjectInfo } from "../../models/project-info.ts";
import { useEffect, useState } from "react";
import type { PlannerState } from "../../models/feature.ts";
import FeatureEditor from "../../views/planner/feature-editor.tsx";
import FeatureList from "../../views/planner/feature-list.tsx";
import PlannedIssues from "../../views/planner/planned-issues.tsx";
import { usePageLayout } from "../../views/page-layout.tsx";

/**
 * The project's Planner page.
 *
 * Provides feature creation, issue draft review, and backlog promotion.
 */
export default function PlannerPage({ initial, project }: { initial: PlannerState; project: ProjectInfo }) {
  usePageLayout("planner", project);
  const [planner, setPlanner] = useState(initial);
  const [selectedId, setSelectedId] = useState<string>();
  const [description, setDescription] = useState("");
  const [working, setWorking] = useState<"generate" | "add">();
  const [error, setError] = useState("");
  const feature = planner.features.find(item => item.id === selectedId);

  /** Accepts the current version of the planner state. */
  function accept(next: PlannerState) {
    setPlanner(current => next.version >= current.version ? next : current);
  }

  useEffect(() => {
    const poll = setInterval(() => {
      void projectRequest<PlannerState>(project.id, "/planner/state").then(accept, () => setError("Could not refresh features."));
    }, 1_000);
    return () => clearInterval(poll);
  }, [project.id]);

  /** Requests an issue plan for the entered feature description. */
  async function generate() {
    if (working || !description.trim()) return;
    setWorking("generate");
    setError("");
    try {
      const result = await projectRequest<PlannerState & { selectedId: string }>(project.id, "/planner/generate", { description });
      accept(result);
      setSelectedId(result.selectedId);
      setDescription("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not generate issues.");
    } finally {
      setWorking(undefined);
    }
  }

  /** Promotes the selected feature or individual draft to the backlog. */
  async function add(draftId?: string) {
    if (!feature || working) return;
    setWorking("add");
    setError("");
    try {
      accept(await projectRequest<PlannerState>(project.id, "/planner/add", { featureId: feature.id, draftId }));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not add issues.");
    } finally {
      setWorking(undefined);
    }
  }

  const empty = planner.features.length === 0;
  const editor = <FeatureEditor empty={empty} feature={feature} description={description} working={working}
    error={error} onChange={setDescription} onGenerate={generate} />;

  if (empty) return <main className="kanban planner-page">
    <div className="planner-empty">{editor}</div>
  </main>;

  return (
    <main className="kanban planner-page">
      <header className="page-heading"><h1>Planner</h1></header>
      <div className="planner-layout">
        <FeatureList features={planner.features} selectedId={selectedId} disabled={!!working}
          onSelect={id => { setSelectedId(id); setError(""); }} />
        <section className="planner-editor" aria-labelledby="feature-heading">
          <h2 id="feature-heading">{feature?.title ?? "New feature"}</h2>
          {editor}
        </section>
        <PlannedIssues feature={feature} disabled={!!working} onAdd={add} />
      </div>
    </main>
  );
}
