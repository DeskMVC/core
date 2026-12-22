import { useState } from "react";
import type { Issue } from "../../models/issue.ts";
import EditorDialog from "../editor-dialog.tsx";

/** The modal form for recording testing feedback and returning an issue to Dev. */
export default function FeedbackDialog({ issue, saving, error, onClose, onSubmit }: {
  issue: Issue;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (feedback: string) => Promise<void>;
}) {
  const [feedback, setFeedback] = useState("");

  return (
    <EditorDialog title={`Feedback for ${issue.id}`} onDismiss={saving ? undefined : onClose}>
      <form onSubmit={event => { event.preventDefault(); void onSubmit(feedback); }}>
        <label>What needs fixing?
          <textarea value={feedback} maxLength={4_000} rows={4}
            onChange={event => setFeedback(event.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          <button type="submit" className="primary" disabled={saving || !feedback.trim()}>Send back to Dev</button>
        </footer>
      </form>
    </EditorDialog>
  );
}
