import type { Issue } from "../../models/issue.ts";
import type { BoardProps } from "./board.tsx";
import TestingChecklist from "../testing-checklist.tsx";

/** A workflow issue card with its summary, implementation status, dependency state, and stage-specific actions. */
export default function IssueCard({ item, board, projectId, saving, onEdit, onReply, onCheck, onGenerate, onOpen }:
  Omit<BoardProps, "stages" | "blocked"> & { item: Issue }) {
  const inTesting = item.stage === "Testing";
  const developing = item.stage === "Dev" ? board.development.find(run => run.id === item.id) : undefined;
  const details = item.details.split(/\r?\n/).slice(0, 4).join("\n");
  const card = (
    <button className="card" onClick={() => onEdit(item)}>
      <small className="card-meta">
        {item.id}
        {!developing && item.stage === "Dev" && board.devQueue.includes(item.id) &&
          <span className="hint">Queued</span>}
        {developing && <span className="card-work-status">
          <span className="card-spinner" aria-hidden="true" />
          {developing.stopping ? "Stopping" : "Developing"}
        </span>}
      </small>
      <strong>{item.title}</strong>
      {item.blocksDevelopment && (item.stage === "Backlog" || item.stage === "Dev") && <small className="dependency-note">Foundation issue</small>}
      {board.blockers[item.id] && <small className="dependency-note">Waiting on {board.blockers[item.id].join(", ")}</small>}
      {details && <span className="card-preview">{details}</span>}
    </button>
  );
  if (item.clarification) {
    const { id: questionId } = item.clarification;
    return <article className="blocked-card">
      {card}
      <button className="reply-button" onClick={() => onReply({ issueId: item.id, questionId })}>
        Reply in chat
      </button>
    </article>;
  }
  if (!inTesting) return card;
  return (
    <article className="testing-card">
      {card}
      <TestingChecklist projectId={projectId} servers={board.servers} issue={item} writing={board.testing.includes(item.id)} disabled={saving}
        onCheck={(index, checked) => onCheck(item.id, index, checked)}
        onGenerate={() => onGenerate(item.id)} onOpen={onOpen} />
    </article>
  );
}
