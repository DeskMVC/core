import type { Issue } from "../../models/issue.ts";
import type { ServerReferences } from "../../models/servers.ts";
import TestingChecklist from "../testing-checklist.tsx";
import IssueScreenshots from "../issue-screenshots.tsx";

/** A Testing issue's details, evidence, checklist, and conversation and feedback actions. */
export default function TestingCard({ issue, projectId, servers, writing, saving, onThread, onFeedback, onCheck, onGenerate }: {
  issue: Issue;
  projectId: string;
  servers: ServerReferences;
  writing: boolean;
  saving: boolean;
  onThread: () => void;
  onFeedback: () => void;
  onCheck: (index: number, checked: boolean) => void;
  onGenerate: () => void;
}) {
  return (
    <article className="testing-wide-card">
      <div className="testing-issue">
        <small>{issue.id}</small>
        <h2>{issue.title}</h2>
        <p>{issue.details}</p>
        <div className="testing-card-actions">
          <button onClick={onThread}>View thread</button>
          <button onClick={onFeedback}>Add feedback</button>
        </div>
        <IssueScreenshots projectId={projectId} issueId={issue.id} screenshots={issue.screenshots} />
      </div>
      <div className="testing-card-checks">
        <h3>Checklist</h3>
        <TestingChecklist projectId={projectId} servers={servers} issue={issue} writing={writing}
          disabled={saving} showEvidence={false} onCheck={onCheck} onGenerate={onGenerate} />
      </div>
    </article>
  );
}
