import { projectRequest, projectRoute } from "../../views/project-route.ts";
import type { ProjectInfo } from "../../models/project-info.ts";
import { navigate } from "@deskmvc/mvc";
import { createPortal } from "react-dom";
import { useCallback, useEffect, useState } from "react";
import type { Issue, Stage } from "../../models/issue.ts";
import { usePageLayout } from "../../views/page-layout.tsx";
import { useWorkflowChat } from "../../views/kanban/use-workflow-chat.ts";
import KanbanBoard from "../../views/kanban/board.tsx";
import KanbanChat from "../../views/kanban/chat.tsx";
import { BoardStatus, PlaybackControls } from "../../views/kanban/board-controls.tsx";
import IssueEditor from "../../views/kanban/issue-editor.tsx";
import ResetDialog from "../../views/kanban/reset-dialog.tsx";
import type { BoardState } from "../../models/manager.ts";

/**
 * The project's Workflow page.
 *
 * Contains the issue board, conversations, development controls, and issue editor.
 */
export default function Kanban({ initial, stages, project }: { initial: BoardState; stages: Stage[]; project: ProjectInfo }) {
  const layout = usePageLayout("workflow", project);
  const actions = layout?.actions;
  const [board, setBoard] = useState(initial);
  const [resetOpen, setResetOpen] = useState(false);
  const [issue, setIssue] = useState<Issue>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const blocked = board.issues.filter(card => card.stage === "Dev" && card.clarification);
  /** Accepts the current version of the board state. */
  const acceptBoard = useCallback((next: BoardState) => {
    setBoard(current => next.version >= current.version ? next : current);
  }, []);

  /** Requests the current project board state. */
  const refreshBoard = useCallback(() => {
    void projectRequest<BoardState>(project.id, "/index/state").then(acceptBoard, () => {
      setError("Could not refresh the board.");
    });
  }, [acceptBoard, project.id]);

  const {
    chat, threadId, chatDraft, replyTarget, chatInput, refreshChat,
    submitChat, selectThread, beginReply, cancelReply, updateDraft, resetChat,
  } = useWorkflowChat(project.id, board.development[0]?.id, refreshBoard, setSaving, setError);
  const polling = chat.busy || board.development.length > 0 || board.testing.length > 0;

  useEffect(() => {
    if (initial.view === "testing") navigate(projectRoute("/testing", project.id));
    else refreshChat();
  }, [initial.view, refreshChat, project.id]);

  useEffect(() => {
    if (!polling) return;
    const poll = setInterval(() => {
      refreshBoard();
      refreshChat();
    }, 750);
    return () => clearInterval(poll);
  }, [polling, refreshBoard, refreshChat]);

  /**
   * Submits a workflow command for the project.
   *
   * @param command - The requested workflow operation.
   * @param fields - The operation's input fields.
   * @returns Whether the command succeeded.
   */
  async function change(command: string, fields: object = {}) {
    setSaving(true);
    setError("");
    try {
      acceptBoard(await projectRequest<BoardState>(project.id, "/index/change", { command, ...fields }));
      refreshChat();
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not update the board.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  /** Resets the current project and its workflow view state. */
  async function resetBoard() {
    if (await change("reset")) {
      resetChat();
      setResetOpen(false);
    }
  }

  if (initial.view === "testing") return null;

  return (
    <main className="kanban">
      {actions && createPortal(<PlaybackControls board={board} saving={saving}
        onPlay={() => void change("playback", { playing: true })}
        onPause={() => void change("playback", { playing: false })}
        onStop={() => void change("stop")} />, actions)}

      <div className="layout">
        <KanbanBoard board={board} stages={stages} blocked={blocked} projectId={project.id} saving={saving}
          onEdit={setIssue} onReply={beginReply}
          onCheck={(id, index, checked) => void change("test-check", { id, index, checked })}
          onGenerate={id => void change("test-script", { id })} onOpen={refreshBoard} />
        <KanbanChat projectId={project.id} board={board} chat={chat} blocked={blocked}
          threadId={threadId} replyTarget={replyTarget} draft={chatDraft} inputRef={chatInput}
          saving={saving} error={!issue && !resetOpen ? error || chat.error : undefined}
          onSelectThread={selectThread} onReply={beginReply} onCancelReply={cancelReply}
          onDraftChange={updateDraft}
          onSubmit={submitChat} />
      </div>

      {layout?.status && createPortal(<BoardStatus board={board} blocked={blocked} chatBusy={chat.busy}
        polling={polling} onReset={() => setResetOpen(true)} />, layout.status)}

      {resetOpen && <ResetDialog projectId={project.id} saving={saving} error={error}
        onClose={() => setResetOpen(false)} onReset={resetBoard} />}

      {issue && <IssueEditor issue={issue} stages={stages} saving={saving} error={error}
        current={board.issues.find(card => card.id === issue.id)}
        openThread={issue.id ? () => { setIssue(undefined); selectThread(issue.id); } : undefined}
        testResult={async feedback => {
          if (await change("testing-result", { id: issue.id, feedback })) setIssue(undefined);
        }}
        close={() => { setIssue(undefined); setError(""); }}
        save={async draft => {
          if (await change("issue", { ...draft, id: draft.id || undefined })) setIssue(undefined);
        }} />}
    </main>
  );
}
