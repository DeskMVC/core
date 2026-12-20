import type { Issue, Stage } from "../../models/issue.ts";
import type { ChatMessage } from "../../models/chat.ts";
import type { BoardState } from "../../models/manager.ts";
import IssueCard from "./issue-card.tsx";

/** The workflow board's presentation data and issue action callbacks. */
export type BoardProps = {
  board: BoardState;
  stages: Stage[];
  blocked: Issue[];
  projectId: string;
  saving: boolean;
  onEdit: (issue: Issue) => void;
  onReply: (target: NonNullable<ChatMessage["clarification"]>) => void;
  onCheck: (id: string, index: number, checked: boolean) => void;
  onGenerate: (id: string) => void;
  onOpen: () => void;
};

/**
 * The project's Kanban issue board.
 *
 * Displays workflow columns, queued development issues, blocked cards, and Testing cards.
 */
export default function KanbanBoard({ board, stages, blocked, projectId, saving, onEdit, onReply, onCheck, onGenerate, onOpen }: BoardProps) {
  /** Returns the visible, ordered issues for the specified workflow stage. */
  function cardsForStage(stage: Stage) {
    const cards = board.issues.filter(item => item.stage === stage && !item.clarification);
    if (stage !== "Dev") return cards;
    const ranks = new Map(board.devQueue.map((id, index) => [id, index]));
    return cards.sort((a, b) =>
      (ranks.get(a.id) ?? cards.length) - (ranks.get(b.id) ?? cards.length));
  }

  /** Renders the issue's board card. */
  function renderCard(item: Issue) {
    return <IssueCard key={item.id} item={item} board={board} projectId={projectId} saving={saving}
      onEdit={onEdit} onReply={onReply} onCheck={onCheck} onGenerate={onGenerate} onOpen={onOpen} />;
  }

  return <section className="lanes" aria-label="Kanban board">
    {stages.map(stage => (
      <section className="lane" key={stage} aria-labelledby={`lane-${stage}`}>
        <header className="lane-title">
          <h2 id={`lane-${stage}`}><span className={`dot stage-${stages.indexOf(stage)}`} />{stage}</h2>
          <div className="lane-actions">
            <span className="count">{board.issues.filter(item => item.stage === stage).length}</span>
            {stage === "Backlog" && <button className="add-issue" aria-label="New issue" title="New issue"
              onClick={() => onEdit({ id: "", title: "", details: "", stage })}>+</button>}
          </div>
        </header>
        <div className="lane-items">
          {cardsForStage(stage).map(renderCard)}
          {!board.issues.some(item => item.stage === stage) && <p className="empty">No issues</p>}
        </div>
        {stage === "Dev" && blocked.length > 0 && (
          <section className="blocked-section" aria-labelledby="blocked-heading">
            <h3 id="blocked-heading">Blocked <span className="count">{blocked.length}</span></h3>
            <div className="blocked-items">{blocked.map(renderCard)}</div>
          </section>
        )}
      </section>
    ))}
  </section>;
}
