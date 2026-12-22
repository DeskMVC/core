import { projectRequest } from "../../../views/project-route.ts";
import type { ProjectInfo } from "../../../models/project-info.ts";
import { useState } from "react";
import type { AppPage } from "../../../views/page-layout.tsx";
import { useScreenLayout } from "../Layout.tsx";
import type { Stage } from "../../../models/issue.ts";
import type { SettingsData as Settings } from "../../../models/settings.ts";

/**
 * The project's Settings screen.
 *
 * Provides an editor for the Markdown instructions of each workflow agent.
 */
export default function SettingsPage({
  skills: initialSkills, stages, project, returnPage,
}: {
  skills: Settings["skills"];
  stages: Stage[];
  project: ProjectInfo;
  returnPage: AppPage;
}) {
  useScreenLayout("Settings", project.id, returnPage);
  const [skills, setSkills] = useState(initialSkills);
  const [agent, setAgent] = useState<Stage>("Backlog");
  const [drafts, setDrafts] = useState<Partial<Settings["skills"]>>({});
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const skill = drafts[agent] ?? skills[agent];

  /** Saves the selected agent's skill instructions. */
  async function save() {
    if (saving || !skill.trim() || skill === skills[agent]) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await projectRequest<{ skills: Settings["skills"] }>(project.id, "/screens/settings/save", { stage: agent, skill });
      setSkills(result.skills);
      setDrafts(current => ({ ...current, [agent]: undefined }));
      setNotice(`${agent} skill saved.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the skill.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="settings-page">
      <section className="settings-content" aria-labelledby="agent-skills-heading">
        <h2 id="agent-skills-heading">Agent skills</h2>
        <form onSubmit={event => { event.preventDefault(); void save(); }}>
          <label htmlFor="agent">Agent</label>
          <select id="agent" value={agent} disabled={saving} onChange={event => {
            setAgent(stages[event.target.selectedIndex]);
            setNotice("");
            setError("");
          }}>
            {stages.map(stage => <option key={stage}>{stage}</option>)}
          </select>
          <label htmlFor="agent-skill">Skill instructions</label>
          <textarea id="agent-skill" className="skill-source" value={skill} maxLength={12_000}
            rows={12} spellCheck={false} readOnly={saving}
            onChange={event => {
              setDrafts(current => ({ ...current, [agent]: event.target.value }));
              setNotice("");
            }} />
          {error && <p className="error" role="alert">{error}</p>}
          {notice && <p className="hint" role="status">{notice}</p>}
          <button type="submit" className="primary" disabled={saving || !skill.trim() || skill === skills[agent]}>
            {saving ? "Saving…" : "Save skill"}
          </button>
        </form>
      </section>
    </main>
  );
}
