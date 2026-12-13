import { requestJson } from "@deskmvc/mvc";
import {
  Alert, AlertDialog, ApplicationShell, Button, Container, Form, FormField, NavigationItem,
  NavigationList, Row, Sidebar, Spacer, StatusBar, Textarea, Theme, TitleBar,
} from "@deskmvc/ui";
import { useEffect, useState } from "react";
import type { Note } from "../../models/notes.ts";

function title(markdown: string) {
  return markdown.split(/\r?\n/).map(line => line.trim()).find(Boolean)
    ?.replace(/^#+\s+/, "") || "Untitled";
}

export default function Notes({ notes: initialNotes }: { notes: Note[] }) {
  const [notes, setNotes] = useState(initialNotes);
  const [selected, setSelected] = useState<Note>();
  const [markdown, setMarkdown] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState<{ note?: Note }>();
  const dirty = markdown !== (selected?.markdown ?? "");

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function select(note?: Note) {
    if (dirty) {
      setPending({ note });
      return;
    }
    openNote(note);
  }

  function openNote(note?: Note) {
    setSelected(note);
    setMarkdown(note?.markdown ?? "");
    setFeedback("");
    setError("");
  }

  async function save() {
    if (saving || !dirty || !markdown.trim()) return;
    setSaving(true);
    setFeedback("");
    setError("");
    try {
      const { note } = await requestJson<{ note: Note }>("/index/save", {
        id: selected?.id,
        markdown,
      });
      setNotes(current => [note, ...current.filter(item => item.id !== note.id)]
        .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)));
      setSelected(note);
      setFeedback("Saved");
    } catch {
      setError("Could not save the note. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Theme>
      <ApplicationShell
        layoutKey="notes-workspace"
        titleBar={<TitleBar title="Notes" />}
        primarySidebar={
          <Sidebar label="Notes">
            <Button size="sm" disabled={saving} onClick={() => select()}>New note</Button>
            <NavigationList label="Saved notes">
              {notes.map(note => (
                <NavigationItem key={note.id} icon="file" disabled={saving} selected={selected?.id === note.id}
                  onClick={() => { if (selected?.id !== note.id) select(note); }}>
                  {title(note.markdown)}
                </NavigationItem>
              ))}
            </NavigationList>
          </Sidebar>
        }
        statusBar={<StatusBar>{feedback}</StatusBar>}
      >
        <Container width="full">
          <Form label="Note editor" onSubmit={save}>
            <FormField label="Markdown">
              <Textarea rows={18} placeholder="Write a note…" readOnly={saving} value={markdown}
                onChange={event => {
                  setMarkdown(event.target.value);
                  setFeedback("");
                  setError("");
                }} />
            </FormField>
            {error && <Alert tone="danger">{error}</Alert>}
            <Row align="center">
              <Spacer />
              <Button type="submit" variant="primary" loading={saving} disabled={!dirty || !markdown.trim()}>
                Save
              </Button>
            </Row>
          </Form>
        </Container>
      </ApplicationShell>
      <AlertDialog title="Discard unsaved changes?" open={pending !== undefined} confirm="Discard changes"
        onOpenChange={open => { if (!open) setPending(undefined); }}
        onConfirm={() => openNote(pending?.note)}>
        Changes to the current note will be lost.
      </AlertDialog>
    </Theme>
  );
}
