import { requestJson } from "@deskmvc/mvc";
import { Alert, Button, Card, Form, FormField, Heading, Input, Row, Stack, Switch } from "@deskmvc/ui";
import { useState } from "react";
import type { Settings } from "../../models/settings.ts";

export default function SettingsPage({ settings }: { settings: Settings }) {
  const [draft, setDraft] = useState(settings);
  const [saved, setSaved] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; tone: "success" | "danger" }>();
  const changed = draft.workspaceName !== saved.workspaceName || draft.showActivityPanel !== saved.showActivityPanel;

  function change(next: Settings) {
    setDraft(next);
    setFeedback(undefined);
  }

  async function save() {
    if (busy || !changed || !draft.workspaceName.trim()) return;
    setBusy(true);
    setFeedback(undefined);
    try {
      const result = await requestJson<{ settings: Settings }>("/settings/save", draft);
      setDraft(result.settings);
      setSaved(result.settings);
      setFeedback({ text: "Settings saved.", tone: "success" });
    } catch {
      setFeedback({ text: "Could not save settings. Try again.", tone: "danger" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack gap="lg">
      <Heading level={1}>Workspace settings</Heading>
      <Card>
        <Form label="Workspace settings" onSubmit={save}>
          <FormField label="Workspace name">
            <Input value={draft.workspaceName} maxLength={80} required disabled={busy}
              onChange={event => change({ ...draft, workspaceName: event.target.value })} />
          </FormField>
          <Switch label="Show the admin activity panel" checked={draft.showActivityPanel} disabled={busy}
            onChange={showActivityPanel => change({ ...draft, showActivityPanel })} />
          <Row><Button type="submit" variant="primary" loading={busy} disabled={!changed || !draft.workspaceName.trim()}>
            Save settings
          </Button></Row>
          {feedback && <Alert tone={feedback.tone}>{feedback.text}</Alert>}
        </Form>
      </Card>
    </Stack>
  );
}
