import { useState } from "react";
import type { Issue } from "../models/issue.ts";
import type { ServerReferences } from "../models/servers.ts";
import { serverUrl, type TestLink } from "../models/server-info.ts";
import { projectRequest } from "./project-route.ts";
import IssueScreenshots from "./issue-screenshots.tsx";

/**
 * An issue's manual QA checklist.
 *
 * Provides checklist completion controls, test page links, and optional captured evidence.
 */
export default function TestingChecklist({ projectId, servers = [], issue, writing, disabled, onCheck, onGenerate, onOpen, showEvidence = true }: {
  projectId: string;
  servers: ServerReferences;
  issue: Issue;
  writing: boolean;
  disabled: boolean;
  onCheck: (index: number, checked: boolean) => void;
  onGenerate: () => void;
  onOpen?: () => void;
  showEvidence?: boolean;
}) {
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);
  /** Opens the requested test route for the project. */
  async function open(link: TestLink) {
    if (opening) return;
    setOpening(true);
    setError("");
    try { await projectRequest(projectId, "/screens/servers/open", link); onOpen?.(); }
    catch (failure) { setError(failure instanceof Error ? failure.message : "Could not open test page."); }
    finally { setOpening(false); }
  }

  if (!issue.testScript) {
    return writing ? <p className="hint checklist-status" role="status">Writing checklist…</p>
      : <button className="checklist-retry" disabled={disabled} onClick={onGenerate}>Generate checklist</button>;
  }
  return (
    <div className="test-checklist" role="group" aria-label={`${issue.id} testing checklist`}>
      {issue.testScript.map((step, index) => {
        const link = step.link === undefined && servers[0] ? { serverId: servers[0].id, path: "/" } : step.link;
        const server = servers.find(server => server.id === link?.serverId);
        return <div key={index}>
          <label>
            <input type="checkbox" checked={issue.testChecks?.[index] ?? false} disabled={disabled}
              onChange={event => onCheck(index, event.target.checked)} />
            <span>{step.action}<small>Expected: {step.expected}</small></span>
          </label>
          {link && server && (server.port === null
            ? <button className="test-link" disabled={opening} onClick={() => void open(link)}>{opening ? "Opening…" : `Start and open ${server.name} ↗`}</button>
            : <a className="test-link" href={serverUrl({ port: server.port }, link.path)}
              onClick={event => { event.preventDefault(); void open(link); }}>Open {server.name} ↗</a>)}
        </div>;
      })}
      {showEvidence && <IssueScreenshots projectId={projectId} issueId={issue.id} screenshots={issue.screenshots} />}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
