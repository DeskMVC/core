import EditorDialog from "../editor-dialog.tsx";

/** The confirmation dialog for resetting the selected project. */
export default function ResetDialog({ projectId, saving, error, onClose, onReset }: {
  projectId: string;
  saving: boolean;
  error: string;
  onClose: () => void;
  onReset: () => Promise<void>;
}) {
  return <EditorDialog title="Reset example" onDismiss={saving ? undefined : onClose}>
    <p>{projectId === "demo-tasks"
      ? "Restore the starter Task List files, five Backlog cards, and default skills."
      : "Clear the source files, cards, features, and agent skill changes for this project."} This clears its chat history.</p>
    {error && <p className="error" role="alert">{error}</p>}
    <footer>
      <button disabled={saving} onClick={onClose}>Cancel</button>
      <button className="primary" disabled={saving} onClick={() => void onReset()}>{saving ? "Resetting…" : "Reset example"}</button>
    </footer>
  </EditorDialog>;
}
