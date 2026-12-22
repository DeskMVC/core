import type { Issue } from "../../models/issue.ts";
import type { ChatMessage } from "../../models/chat.ts";
import IssueScreenshots from "../issue-screenshots.tsx";

/** A chat message with its author, content, optional captured evidence, and clarification reply control. */
export default function ChatEntry({ projectId, entry, author, content, blocked, replyTarget, onReply }: {
  projectId: string;
  entry?: ChatMessage;
  author?: string;
  content: string;
  blocked: Issue[];
  replyTarget?: ChatMessage["clarification"];
  onReply: (target: NonNullable<ChatMessage["clarification"]>) => void;
}) {
  const target = entry?.clarification;
  const waiting = target && blocked.some(card =>
    card.id === target.issueId && card.clarification?.id === target.questionId);

  return (
    <article className="chat-message" data-needs-reply={waiting || undefined}>
      <div className="chat-message-heading">
        <h3>{author}</h3>
        {target && <span className="chat-question-status">{waiting ? "Needs reply" : "Dev question"}</span>}
      </div>
      <p>{content}</p>
      {entry?.issueId && <IssueScreenshots projectId={projectId} issueId={entry.issueId} screenshots={entry.screenshots} />}
      {target && waiting && <button className="reply-button" onClick={() => onReply(target)}>
        {replyTarget?.questionId === target.questionId ? "Replying…" : "Reply"}
      </button>}
    </article>
  );
}
