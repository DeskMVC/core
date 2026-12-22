import { requestJson } from "@deskmvc/mvc";
import { AlertDialog, Button, Markdown } from "@deskmvc/ui";
import { useEffect, useRef, useState } from "react";
import type { Project, ProjectFields } from "../../models/projects.ts";

const screens = ["Author", "Outline", "Draft", "Publish"] as const;
type Screen = typeof screens[number];
type Result = { project: Project } | { error: string };

export default function AuthorApp({ projects: initialProjects, initialError = "" }: {
  projects: Project[]; initialError?: string;
}) {
  const [projects, setProjects] = useState(initialProjects);
  const [project, setProject] = useState(initialProjects[0]);
  const [screen, setScreen] = useState<Screen>("Author");
  const [title, setTitle] = useState("");
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState(initialError);
  const [publishedPath, setPublishedPath] = useState("");
  const [showChat, setShowChat] = useState(true);
  const [message, setMessage] = useState("");
  const [pendingGeneration, setPendingGeneration] = useState<"outline" | "draft">();
  const inFlight = useRef(false);
  const chatLog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prevent = (event: BeforeUnloadEvent) => {
      if (dirty || busy) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty, busy]);

  useEffect(() => {
    if (chatLog.current) chatLog.current.scrollTop = chatLog.current.scrollHeight;
  }, [project?.messages, showChat]);

  function receive(updated: Project) {
    setProject(updated);
    setProjects(previous => [...previous.filter(item => item.id !== updated.id), updated]
      .sort((a, b) => a.title.localeCompare(b.title)));
    setDirty(false);
  }

  function edit(field: keyof ProjectFields, value: string) {
    setProject(previous => previous && ({ ...previous, [field]: value }));
    setDirty(true);
    if (field === "draft") setPublishedPath("");
  }

  async function perform(label: string, action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(label);
    setError("");
    try {
      await action();
    } catch (error) {
      setError(error instanceof Error ? error.message : "The request failed.");
    } finally {
      setBusy("");
      inFlight.current = false;
    }
  }

  async function save() {
    if (!project) return;
    if (!dirty) return project;
    const result = await requestJson<Result>("/index/save", project);
    if ("error" in result) throw new Error(result.error);
    receive(result.project);
    return result.project;
  }

  function select(next: Project) {
    if (next.id === project?.id) return;
    void perform("Saving…", async () => {
      await save();
      setProject(next);
      setScreen("Author");
      setDirty(false);
      setMessage("");
      setPublishedPath("");
    });
  }

  function create() {
    void perform("Creating…", async () => {
      await save();
      const result = await requestJson<Result>("/index/create", { title });
      if ("error" in result) throw new Error(result.error);
      receive(result.project);
      setTitle("");
      setScreen("Author");
      setMessage("");
      setPublishedPath("");
    });
  }

  function generate(task: "outline" | "draft" | "chat") {
    void perform(task === "chat" ? "Replying…" : `Generating ${task}…`, async () => {
      const saved = await save();
      if (!saved) return;
      const result = await requestJson<Result>("/index/generate", {
        id: saved.id, revision: saved.revision, task, message,
      });
      if ("error" in result) throw new Error(result.error);
      receive(result.project);
      if (task === "chat") setMessage("");
      if (task === "draft") setPublishedPath("");
    });
  }

  function requestGeneration(task: "outline" | "draft") {
    if (project?.[task].trim()) setPendingGeneration(task);
    else generate(task);
  }

  function publish() {
    void perform("Publishing…", async () => {
      const saved = await save();
      if (!saved) return;
      const result = await requestJson<{ path: string } | { error: string }>("/index/publish", {
        id: saved.id, revision: saved.revision,
      });
      if ("error" in result) throw new Error(result.error);
      setPublishedPath(result.path);
    });
  }

  function editor(field: "rules" | "instructions" | "skills" | "brief" | "outline" | "draft", label: string, placeholder: string, full = false) {
    return <label className={full ? "author-field author-writing" : "author-field"}>
      <span>{label}</span>
      <textarea value={project?.[field] ?? ""} placeholder={placeholder}
        disabled={Boolean(busy)} onChange={event => edit(field, event.target.value)} />
    </label>;
  }

  return <div className="author-shell">
    <aside className="author-sidebar">
      <h2>Projects</h2>
      <form className="author-create" onSubmit={event => { event.preventDefault(); create(); }}>
        <input aria-label="New project title" placeholder="New project" value={title}
          maxLength={200} disabled={Boolean(busy)} onChange={event => setTitle(event.target.value)} />
        <button className="author-add" type="submit" title="Create project" aria-label="Create project" disabled={Boolean(busy) || !title.trim()}>+</button>
      </form>
      <nav aria-label="Projects" className="author-projects">
        {projects.map(item => <button key={item.id} type="button" title={item.title}
          aria-current={item.id === project?.id ? "true" : undefined}
          disabled={Boolean(busy)} onClick={() => select(item)}>{item.title}</button>)}
      </nav>
    </aside>
    <main className="author-main">
      <header className="author-header">
        <h1>{project?.title || "AI Author"}</h1>
        <div className="author-actions">
          <span role="status">{busy || (dirty ? "Unsaved" : project ? "Saved" : "")}</span>
          <Button size="sm" disabled={!dirty || Boolean(busy)}
            onClick={() => void perform("Saving…", async () => { await save(); })}>Save</Button>
          <Button size="sm" onClick={() => setShowChat(!showChat)} aria-pressed={showChat}>{showChat ? "Hide chat" : "Show chat"}</Button>
        </div>
      </header>
      {error && <p className="author-error" role="alert">{error}</p>}
      {project ? <>
        <nav className="author-tabs" aria-label="Writing workflow">
          {screens.map(item => <button key={item} type="button" aria-current={screen === item ? "page" : undefined}
            onClick={() => setScreen(item)}>{item}</button>)}
        </nav>
        <section className="author-content" aria-label={screen}>
          {screen === "Author" && <>
            <label className="author-field"><span>Project title</span>
              <input value={project.title} maxLength={200} disabled={Boolean(busy)} onChange={event => edit("title", event.target.value)} />
            </label>
            {editor("rules", "Author rules", "Voice, tone, style, and constraints…")}
            {editor("instructions", "Instructions", "Audience, purpose, format, and editorial guidance…")}
            {editor("skills", "Writing skills", "Writing methods, specialized techniques, and examples to follow…")}
          </>}
          {screen === "Outline" && <>
            {editor("brief", "Content brief", "What should this content cover?")}
            <div className="author-toolbar"><Button size="sm" disabled={Boolean(busy)}
              onClick={() => requestGeneration("outline")}>Generate outline</Button></div>
            {editor("outline", "Outline", "# Topic\n- Main point\n- Supporting details", true)}
          </>}
          {screen === "Draft" && <>
            <div className="author-toolbar"><span className="author-muted">{project.outline.trim() ? "" : "Create an outline first."}</span>
              <Button size="sm" disabled={Boolean(busy) || !project.outline.trim()}
                onClick={() => requestGeneration("draft")}>Generate draft</Button></div>
            {editor("draft", "Draft (Markdown)", "Write or generate a draft from your outline…", true)}
          </>}
          {screen === "Publish" && <>
            <div className="author-toolbar"><span className="author-muted">Markdown export</span>
              <Button size="sm" disabled={Boolean(busy) || !project.draft.trim()} onClick={publish}>Publish Markdown</Button></div>
            {publishedPath && <p role="status" className="author-export">Published to {publishedPath}</p>}
            <article className="author-preview">{project.draft.trim() ? <Markdown source={project.draft} links={false} /> : <p className="author-muted">Create a draft to preview and publish it.</p>}</article>
          </>}
        </section>
      </> : <p className="author-empty">Create a project to start writing.</p>}
    </main>
    {showChat && <aside className="author-chat">
      <header><h2>Project chat</h2><span className="author-muted">GPT-6 Luna</span></header>
      <div className="author-messages" ref={chatLog} role="log" aria-label="Project conversation">
        {project?.messages.map((item, index) => <article key={index} data-role={item.role}>
          <strong>{item.role === "user" ? "You" : "Assistant"}</strong>
          <Markdown source={item.content} links={false} />
        </article>)}
        {!project?.messages.length && <p className="author-muted">Ask about your outline, draft, or writing choices.</p>}
        {busy === "Replying…" && <p role="status">Generating reply…</p>}
      </div>
      <form className="author-composer" onSubmit={event => { event.preventDefault(); generate("chat"); }}>
        <textarea aria-label="Chat message" placeholder="Ask the writing assistant…" value={message}
          disabled={!project || Boolean(busy)} onChange={event => setMessage(event.target.value)} />
        <Button type="submit" disabled={!project || Boolean(busy) || !message.trim()}>Send</Button>
      </form>
    </aside>}
    <AlertDialog title={`Replace existing ${pendingGeneration ?? "content"}?`} open={Boolean(pendingGeneration)}
      confirm="Generate" onOpenChange={open => { if (!open) setPendingGeneration(undefined); }}
      onConfirm={() => { if (pendingGeneration) generate(pendingGeneration); }}>
      <p>Generation will replace the current text.</p>
    </AlertDialog>
  </div>;
}
