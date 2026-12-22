import { useState } from "react";
import type { Activity } from "../../models/activity.ts";

/** The implementation agent's expandable activity log, including commands, file changes, plans, and status. */
export default function ActivityLog({ steps }: { steps: (Activity & { issueId: string })[] }) {
  const [expanded, setExpanded] = useState(false);
  const earlier = Math.max(0, steps.length - 3);
  const shown = expanded ? steps : steps.slice(-3);
  const symbols = { Running: "●", Done: "✓", Failed: "!" };

  return (
    <section className="activity-log" aria-label="Codex activity">
      {shown.map(step => (
        <details className="activity-step" key={step.id}>
          <summary>
            <span className="activity-status" data-status={step.status} aria-label={step.status} role="img">
              {symbols[step.status]}
            </span>
            <span className="activity-label">{step.issueId} · {step.detail.split("\n")[0] || step.label}</span>
            <span className="activity-arrow" aria-hidden="true">⌄</span>
          </summary>
          {step.detail && <pre>{step.detail}</pre>}
          {step.output && <pre aria-label="Command output">{step.output}</pre>}
        </details>
      ))}
      {earlier > 0 && <button className="activity-more" aria-expanded={expanded}
        onClick={() => setExpanded(value => !value)}>
        {expanded ? "Less" : `More (${earlier})`}
      </button>}
    </section>
  );
}
