import { useState } from "react";
import type { Issue, Stage } from "../../models/issue.ts";
import EditorDialog from "../editor-dialog.tsx";

/**
 * The modal editor for creating or updating a workflow issue.
 *
 * Provides issue details, stage selection, development blocker settings, and applicable testing
 * feedback actions.
 */
export default function IssueEditor({ issue, stages, saving, error, current, openThread, testResult, close, save }: {
  issue: Issue;
  stages: Stage[];
  saving: boolean;
  error: string;
  current?: Issue;
  openThread?: () => void;
  testResult: (feedback: string) => Promise<void>;
  close: () => void;
  save: (issue: Issue) => Promise<void>;
}) {
  const [draft, setDraft] = useState(issue);
  const [feedback, setFeedback] = useState<string>();
  return (
    <EditorDialog title={draft.id ? `Edit ${draft.id}` : "New issue"} onDismiss={saving ? undefined : close}>
      <form onSubmit={event => { event.preventDefault(); void save(draft); }}>
        <label>Title
          <input required maxLength={120} value={draft.title}
            onChange={event => setDraft({ ...draft, title: event.target.value })} />
        </label>
        <label>Details
          <textarea rows={5} maxLength={4_000} value={draft.details}
            onChange={event => setDraft({ ...draft, details: event.target.value })} />
        </label>
        <label>Stage
          <select value={draft.stage}
            onChange={event => setDraft({ ...draft, stage: stages[event.target.selectedIndex] })}>
            {stages.map(stage => <option key={stage}>{stage}</option>)}
          </select>
        </label>
        <label className="issue-blocking-control">
          <input type="checkbox" checked={draft.blocksDevelopment ?? false}
            onChange={event => setDraft({ ...draft, blocksDevelopment: event.target.checked })} />
          Block new Dev runs until this issue reaches Testing
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          {openThread && <button type="button" disabled={saving} onClick={openThread}>View thread</button>}
          <button type="button" disabled={saving} onClick={close}>Cancel</button>
          <button type="submit" className="primary" disabled={saving || !draft.title.trim()}>Save issue</button>
        </footer>
      </form>
      {current?.feedback?.length ? <section className="testing-actions">
        <h3>Testing feedback</h3>
        <ul>{current.feedback.map((note, index) => <li key={index}>{note}</li>)}</ul>
      </section> : null}
      {current?.stage === "Testing" && <section className="testing-actions" aria-label="Testing">
        {feedback === undefined ? <footer>
          <button disabled={saving} onClick={() => setFeedback("")}>Add feedback</button>
        </footer> : <form onSubmit={event => { event.preventDefault(); void testResult(feedback); }}>
          <label>What needs fixing?
            <textarea value={feedback} maxLength={4_000} rows={3} autoFocus
              onChange={event => setFeedback(event.target.value)} />
          </label>
          <footer>
            <button type="button" disabled={saving} onClick={() => setFeedback(undefined)}>Cancel feedback</button>
            <button type="submit" className="primary" disabled={saving || !feedback.trim()}>Send back to Dev</button>
          </footer>
        </form>}
      </section>}
    </EditorDialog>
  );
}
