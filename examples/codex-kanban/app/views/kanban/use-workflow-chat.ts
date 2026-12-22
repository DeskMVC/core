import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "../../models/chat.ts";
import type { ChatState } from "../../models/chat.ts";
import { projectRequest } from "../project-route.ts";

/**
 * The Workflow page's chat state and conversation actions.
 *
 * @param projectId - The active project ID.
 * @param developingIssueId - The current development issue, if any.
 * @param refreshBoard - The board refresh callback.
 * @param setSaving - The page's request state callback.
 * @param setError - The page's error reporting callback.
 * @returns Chat state, message drafts, selection, and conversation actions.
 */
export function useWorkflowChat(
  projectId: string,
  developingIssueId: string | undefined,
  refreshBoard: () => void,
  setSaving: (saving: boolean) => void,
  setError: (error: string) => void,
) {
  const [chat, setChat] = useState<ChatState>({
    messages: [], threads: {}, activity: [], sequence: 0, busy: false, boardBusy: false, error: "", version: -1,
  });
  const [selectedThread, setSelectedThread] = useState<string | null>();
  const [chatDrafts, setChatDrafts] = useState<Record<string, string>>({});
  const [replyTarget, setReplyTarget] = useState<ChatMessage["clarification"]>();
  const chatInput = useRef<HTMLTextAreaElement>(null);

  const threadId = selectedThread ?? undefined;
  const threadKey = threadId ?? "";
  const chatDraft = chatDrafts[threadKey] ?? "";

  /** Accepts the current version of the chat state. */
  const acceptChat = useCallback((next: ChatState) => {
    setChat(current => next.version >= current.version ? next : current);
  }, []);

  /** Requests the current project chat state. */
  const refreshChat = useCallback(() => {
    void projectRequest<ChatState>(projectId, "/api/chat/state").then(acceptChat, () => {
      setError("Could not refresh chat.");
    });
  }, [acceptChat, projectId, setError]);

  useEffect(() => {
    if (selectedThread === undefined && developingIssueId) setSelectedThread(developingIssueId);
  }, [selectedThread, developingIssueId]);

  /** Submits a message to the selected conversation or clarification. */
  async function submitChat(message: string) {
    setSaving(true);
    setError("");
    try {
      const reply = replyTarget
        ? await projectRequest<ChatState>(projectId, "/api/chat/answer", { ...replyTarget, answer: message })
        : await projectRequest<ChatState>(projectId, "/api/chat/send", { message, issueId: threadId });
      acceptChat(reply);
      setChatDrafts(current => ({ ...current, [threadKey]: "" }));
      setReplyTarget(undefined);
      refreshBoard();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not send the message.");
    } finally {
      setSaving(false);
    }
  }

  /** Selects an issue conversation or general project chat. */
  function selectThread(id: string | null) {
    setSelectedThread(id);
    setReplyTarget(undefined);
    setError("");
  }

  /** Selects a pending development question for a reply. */
  function beginReply(target: NonNullable<ChatMessage["clarification"]>) {
    setSelectedThread(target.issueId);
    setReplyTarget(target);
    setError("");
    chatInput.current?.focus();
  }

  /** Clears local conversation drafts and reply selection. */
  function resetChat() {
    setChatDrafts({});
    selectThread(null);
  }

  /** Updates the unsent message for the selected conversation. */
  function updateDraft(value: string) {
    setChatDrafts(current => ({ ...current, [threadKey]: value }));
  }

  return {
    chat, threadId, chatDraft, replyTarget, chatInput, refreshChat,
    submitChat, selectThread, beginReply, cancelReply: () => setReplyTarget(undefined), updateDraft, resetChat,
  };
}
