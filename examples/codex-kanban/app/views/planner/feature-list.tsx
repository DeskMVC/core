import type { PlannerState } from "../../models/feature.ts";

/** The project's feature list, progress labels, and feature selection controls. */
export default function FeatureList({ features, selectedId, disabled, onSelect }: {
  features: PlannerState["features"];
  selectedId?: string;
  disabled: boolean;
  onSelect: (id?: string) => void;
}) {
  return (
    <aside className="planner-features" aria-labelledby="features-heading">
      <header>
        <h2 id="features-heading">Features</h2>
        <button disabled={disabled} onClick={() => onSelect(undefined)}>+ New</button>
      </header>
      {features.map(item => (
        <button className="planner-feature" key={item.id} aria-pressed={item.id === selectedId}
          disabled={disabled} onClick={() => onSelect(item.id)}>
          <strong>{item.title}</strong>
          <small>{item.status}</small>
        </button>
      ))}
    </aside>
  );
}
