import { projectRequest } from "../../views/project-route.ts";
import type { ProjectInfo } from "../../models/project-info.ts";
import { useEffect, useState } from "react";
import type { Issue } from "../../models/issue.ts";
import { usePageLayout } from "../../views/page-layout.tsx";
import ThreadDialog from "../../views/testing/thread-dialog.tsx";
import TestingCard from "../../views/testing/testing-card.tsx";
import FeedbackDialog from "../../views/testing/feedback-dialog.tsx";
import type { TestingState } from "./testing.controller.ts";

/**
 * The project's Testing page.
 *
 * Displays issues awaiting QA, their checklists, captured evidence, and feedback actions.
 */
export default function TestingPage({ initial, project }: { initial: TestingState; project: ProjectInfo }) {
  usePageLayout("testing", project);
  const [testing, setTesting] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [thread, setThread] = useState<Issue>();
  const [feedbackFor, setFeedbackFor] = useState<Issue>();

  /** Accepts the current version of the testing state. */
  function accept(next: TestingState) {
    setTesting(current => next.version >= current.version ? next : current);
  }

  useEffect(() => {
    const poll = setInterval(() => {
      void projectRequest<TestingState>(project.id, "/testing/state").then(accept, () => setError("Could not refresh Testing."));
    }, 750);
    return () => clearInterval(poll);
  }, [project.id]);

  /**
   * Submits a Testing action for the current project.
   *
   * @param action - The requested testing operation.
   * @param body - The operation's input fields.
   * @returns Whether the operation succeeded.
   */
  async function change(action: string, body: object) {
    setSaving(true);
    setError("");
    try {
      accept(await projectRequest<TestingState>(project.id, `/testing/${action}`, body));
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not update Testing.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="kanban testing-page">
      <header className="page-heading"><h1>Testing</h1></header>
      <section className="testing-list" aria-label="Issues in Testing">
        {error && !feedbackFor && <p className="error" role="alert">{error}</p>}
        {testing.issues.length === 0 && <p className="empty">No issues in Testing</p>}
        {testing.issues.map(issue => <TestingCard key={issue.id} issue={issue} projectId={project.id}
          servers={testing.servers} writing={testing.testing.includes(issue.id)} saving={saving}
          onThread={() => setThread(issue)} onFeedback={() => { setFeedbackFor(issue); setError(""); }}
          onCheck={(index, checked) => void change("check", { id: issue.id, index, checked })}
          onGenerate={() => void change("generate", { id: issue.id })} />)}
      </section>
      {thread && <ThreadDialog project={project} issue={thread} close={() => setThread(undefined)} />}
      {feedbackFor && <FeedbackDialog key={feedbackFor.id} issue={feedbackFor} saving={saving} error={error}
        onClose={() => setFeedbackFor(undefined)} onSubmit={async feedback => {
          if (await change("feedback", { id: feedbackFor.id, feedback })) setFeedbackFor(undefined);
        }} />}
    </main>
  );
}
