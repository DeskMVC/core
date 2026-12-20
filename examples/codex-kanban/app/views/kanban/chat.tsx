import { ChatPanel } from "@deskmvc/chat";
import "@deskmvc/chat/styles.css";
import type { RefObject } from "react";
import type { Issue } from "../../models/issue.ts";
import type { ChatMessage } from "../../models/chat.ts";
import type { BoardState } from "../../models/manager.ts";
import type { ChatState } from "../../models/chat.ts";
import ChatEntry from "./chat-entry.tsx";
import ActivityLog from "./activity-log.tsx";

/**
 * The workflow conversation panel.
 *
 * Displays general chat, issue conversations, agent activity, and the message composer.
 */
export default function KanbanChat({ projectId, board, chat, blocked, threadId, replyTarget, draft, inputRef,
  saving, error, onSelectThread, onReply, onCancelReply, onDraftChange, onSubmit }: {
  projectId: string;
  board: BoardState;
  chat: ChatState;
  blocked: Issue[];
  threadId?: string;
  replyTarget?: ChatMessage["clarification"];
  draft: string;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  saving: boolean;
  error?: string;
  onSelectThread: (id: string | null) => void;
  onReply: (target: NonNullable<ChatMessage["clarification"]>) => void;
  onCancelReply: () => void;
  onDraftChange: (value: string) => void;
  onSubmit: (message: string) => Promise<void>;
}) {
  const openThread = threadId ? chat.threads[threadId] : undefined;
  const messages = threadId ? openThread?.messages ?? [] : chat.messages;
  const threadBusy = threadId ? openThread?.busy ?? false : chat.boardBusy;
  const activity = threadId ? chat.activity.filter(step => step.issueId === threadId) : [];
  const issueTabs = [...new Set([
    ...board.development.map(run => run.id), ...blocked.map(card => card.id), ...(threadId ? [threadId] : []),
  ])];

  return <div className="chat-shell">
    <nav className="chat-tabs" aria-label="Chat threads">
      <button aria-pressed={!threadId} disabled={saving} onClick={() => onSelectThread(null)}>Chat</button>
      {issueTabs.map(id => {
        const warning = blocked.some(card => card.id === id);
        return <button key={id} aria-pressed={threadId === id} disabled={saving} onClick={() => onSelectThread(id)}>
          {id}
          {warning && <span className="thread-warning" role="img" aria-label="Needs reply" title="Needs reply">!</span>}
        </button>;
      })}
    </nav>
    <ChatPanel
      className="chat-panel"
      label={threadId ? `${threadId} chat` : "Codex chat"}
      thread={{
        label: threadId ? `${threadId} conversation` : "Codex conversation",
        messages: messages.map((message, index) => ({
          id: String(index),
          role: message.role === "user" ? "user" : "assistant",
          author: message.role === "user" ? "You" : "Codex",
          content: message.text,
        })),
        scrollKey: `${threadId ?? ""}:${openThread?.sequence ?? chat.sequence}`,
        renderMessage: message => <ChatEntry projectId={projectId} entry={messages[Number(message.id)]}
          author={message.author} content={message.content} blocked={blocked} replyTarget={replyTarget} onReply={onReply} />,
        afterMessages: <>
          {activity.length > 0 && <ActivityLog key={threadId} steps={activity} />}
          {threadBusy && <p className="hint">Codex is replying…</p>}
        </>,
      }}
      prompt={{
        label: replyTarget ? `Reply to ${replyTarget.issueId}` : threadId ? `Message for ${threadId}` : "Message Codex",
        placeholder: replyTarget ? `Reply to ${replyTarget.issueId}…` : threadId ? `Ask about ${threadId}…` : "Ask or update the board…",
        inputRef,
        toolbar: replyTarget && <button type="button" aria-label="Cancel reply" title="Cancel reply" onClick={onCancelReply}>×</button>,
        rows: 1,
        maxLength: 4_000,
        value: draft,
        onChange: onDraftChange,
        readOnly: saving,
        loading: threadBusy && !replyTarget,
        onSubmit,
      }}
      promptError={error}
    />
  </div>;
}
