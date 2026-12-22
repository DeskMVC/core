import { useState } from "react";
import EditorDialog from "../editor-dialog.tsx";

/** The modal form for creating a project. */
export default function NewProjectDialog({ saving, error, onClose, onCreate }: {
  saving: boolean;
  error: string;
  onClose: () => void;
  onCreate: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState("");

  return (
    <EditorDialog title="New project" onDismiss={saving ? undefined : onClose}>
      <form onSubmit={event => { event.preventDefault(); void onCreate(name); }}>
        <label>Project name
          <input required maxLength={80} value={name} disabled={saving} onChange={event => setName(event.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <footer>
          <button type="button" disabled={saving} onClick={onClose}>Cancel</button>
          <button type="submit" className="primary" disabled={saving || !name.trim()}>Create project</button>
        </footer>
      </form>
    </EditorDialog>
  );
}
