import { ChatThread } from "@deskmvc/chat";
import "@deskmvc/chat/styles.css";
import { useEffect, useState } from "react";
import type { ProjectInfo } from "../../models/project-info.ts";
import type { Issue } from "../../models/issue.ts";
import type { IssueThread } from "../../models/chat.ts";
import EditorDialog from "../editor-dialog.tsx";
import IssueScreenshots from "../issue-screenshots.tsx";
import { projectRequest } from "../project-route.ts";

/** The read-only conversation and evidence dialog for a Testing issue. */
export default function ThreadDialog({ project, issue, close }: { project: ProjectInfo; issue: Issue; close: () => void }) {
  const [thread, setThread] = useState<IssueThread>();
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void projectRequest<IssueThread>(project.id, `/api/chat/thread?id=${encodeURIComponent(issue.id)}`).then(
      data => { if (active) setThread(data); },
      () => { if (active) setError("Could not load the issue thread."); },
    );
    return () => { active = false; };
  }, [issue.id, project.id]);

  return (
    <EditorDialog title={`${issue.id} thread`} onDismiss={close}>
      <div className="issue-thread">
        {error ? <p className="error" role="alert">{error}</p> : !thread ? <p role="status">Loading thread…</p>
          : thread.messages.length === 0 ? <p className="hint">No messages for this issue yet.</p>
          : <ChatThread label={`Thread for ${thread.title}`} messages={thread.messages.map((message, index) => ({
            id: String(index), role: message.role === "user" ? "user" : "assistant",
            author: message.role === "user" ? "You" : "Codex", content: message.text,
          }))} renderMessage={message => <article className="chat-message">
            <h3>{message.author}</h3><p>{message.content}</p>
            <IssueScreenshots projectId={project.id} issueId={issue.id} screenshots={thread.messages[Number(message.id)]?.screenshots} />
          </article>} />}
      </div>
    </EditorDialog>
  );
}
