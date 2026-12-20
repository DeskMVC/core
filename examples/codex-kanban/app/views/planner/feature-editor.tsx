import type { PlannerState } from "../../models/feature.ts";

/** The feature description editor and issue generation form. */
export default function FeatureEditor({ empty, feature, description, working, error, onChange, onGenerate }: {
  empty: boolean;
  feature?: PlannerState["features"][number];
  description: string;
  working?: "generate" | "add";
  error: string;
  onChange: (description: string) => void;
  onGenerate: () => Promise<void>;
}) {
  return (
    <form onSubmit={event => { event.preventDefault(); void onGenerate(); }}>
      {!empty && <label htmlFor="feature-description">What would you like to do?</label>}
      <textarea id="feature-description" aria-label="What would you like to do?"
        rows={empty ? 6 : 12} maxLength={8_000} value={feature?.description ?? description}
        placeholder="What would you like to do?" readOnly={!!feature || !!working}
        onChange={event => onChange(event.target.value)} />
      {!feature && (!empty || !!description.trim() || !!working) &&
        <button type="submit" className="primary" disabled={!!working || !description.trim()}>
          {working === "generate" ? "Generating…" : "Generate issues"}
        </button>}
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
