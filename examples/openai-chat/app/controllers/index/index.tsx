import { requestJson } from "@deskmvc/mvc";
import { Button, Markdown } from "@deskmvc/ui";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MAX_MESSAGE_LENGTH } from "../../chat-limits.ts";
import type { Effort, ModelOption } from "../../models/options.ts";
import type { Thread, ThreadSummary } from "../../models/threads.ts";

type LoadResult = { thread: Thread } | { error: string };
type SendResult = { thread: Thread; threads: ThreadSummary[] } | { error: string };

const effortLabels: Record<Effort, string> = {
  default: "Model default", none: "None", low: "Low", medium: "Medium",
  high: "High", xhigh: "Extra high", max: "Maximum",
};

export default function Chat({
  threads: initialThreads, defaultModel, models, initialError = "",
}: { threads: ThreadSummary[]; defaultModel: string; models: ModelOption[]; initialError?: string }) {
  const [model, setModel] = useState(defaultModel);
  const [effort, setEffort] = useState<Effort>("default");
  const modelEfforts = models.find(option => option.id === model)?.efforts ?? [];
  const [threads, setThreads] = useState(initialThreads);
  const [thread, setThread] = useState<Thread>();
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const inFlight = useRef(false);
  const composer = useRef<HTMLTextAreaElement>(null);
  const timeline = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const log = timeline.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [thread, pending]);

  function newChat() {
    if (inFlight.current) return;
    setThread(undefined);
    setDraft("");
    setError("");
    composer.current?.focus();
  }

  async function openThread(id: number) {
    if (inFlight.current || id === thread?.id) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await requestJson<LoadResult>(`/index/thread?id=${id}`);
      if ("error" in result) setError(result.error);
      else {
        setThread(result.thread);
        setDraft("");
      }
    } catch {
      setError("Could not load the thread.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (inFlight.current || !text) return;
    inFlight.current = true;
    setBusy(true);
    setPending(text);
    setError("");
    try {
      const result = await requestJson<SendResult>("/index/send", { threadId: thread?.id ?? null, text, model, effort });
      if ("error" in result) setError(result.error);
      else {
        setThread(result.thread);
        setThreads(result.threads);
        setDraft("");
      }
    } catch {
      setError("Could not send the message.");
    } finally {
      inFlight.current = false;
      setPending("");
      setBusy(false);
      composer.current?.focus();
    }
  }

  return <div className="chat-shell">
    <aside className="chat-sidebar">
      <div className="sidebar-header">
        <h2>Threads</h2>
        <Button onClick={newChat} disabled={busy} size="sm">New chat</Button>
      </div>
      {threads.length ? <nav aria-label="Saved threads">
        <ul className="thread-list">
          {threads.map(item => <li key={item.id}>
            <button type="button" disabled={busy} aria-current={thread?.id === item.id ? "true" : undefined}
              onClick={() => void openThread(item.id)}>
              {item.title}
            </button>
          </li>)}
        </ul>
      </nav> : <p className="muted">No saved threads</p>}
    </aside>

    <main className="chat-main">
      <header className="chat-header">
        <h1>{thread?.title ?? "OpenAI Chat"}</h1>
        <div className="chat-options">
          <div>
            <label htmlFor="chat-model">Model</label>
            <select id="chat-model" className="ui-input" value={model} disabled={busy} onChange={event => {
              const selected = models.find(option => option.id === event.currentTarget.value);
              if (!selected) return;
              setModel(selected.id);
              if (!selected.efforts.includes(effort)) setEffort("default");
            }}>
              {models.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="chat-effort">Reasoning effort</label>
            <select id="chat-effort" className="ui-input" value={effort} disabled={busy || modelEfforts.length === 1} onChange={event => {
              const selected = modelEfforts.find(option => option === event.currentTarget.value);
              if (selected) setEffort(selected);
            }}>
              {modelEfforts.map(option => <option key={option} value={option}>{effortLabels[option]}</option>)}
            </select>
          </div>
        </div>
      </header>

      <div ref={timeline} className="chat-timeline" role="log" aria-label="Conversation">
        {!thread && !pending && <p className="empty-chat">Send a message to start a conversation.</p>}
        {thread?.messages.map(({ role, content }, index) => <article key={index} className="message" data-role={role}>
          <h2>{role === "user" ? "You" : "Assistant"}</h2>
          <Markdown source={content} links={false} />
        </article>)}
        {pending && <>
          <article className="message" data-role="user"><h2>You</h2><Markdown source={pending} links={false} /></article>
          <p className="muted">Waiting for a reply…</p>
        </>}
      </div>

      <form className="composer" onSubmit={send} aria-label="Send a message">
        {error && <p role="alert" className="chat-error">{error}</p>}
        <div className="composer-row">
          <textarea
            ref={composer} aria-label="Message" placeholder="Write a message…" value={draft}
            maxLength={MAX_MESSAGE_LENGTH} rows={2} readOnly={busy} className="ui-input"
            onChange={event => setDraft(event.currentTarget.value)}
            onKeyDown={event => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <Button variant="primary" type="submit" loading={Boolean(pending)} disabled={busy || !draft.trim()}>
            Send
          </Button>
        </div>
      </form>
    </main>
  </div>;
}
