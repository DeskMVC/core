import { Fragment, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode, type Ref } from "react";
import { Code, Heading, Icon, Markdown } from "./content";
import { Button, Checkbox, FileInput, FormField, Input, Select, Textarea, type Option } from "./controls";
import { SplitPane } from "./layout";
import { Sidebar, TreeView, type TreeItem } from "./navigation";

type Children = { children?: ReactNode };

/** A workspace surface with an optional header and footer. */
export function Panel({ children, header, footer }: Children & { header?: ReactNode; footer?: ReactNode }) {
  return <section className="ui-panel">{header}<div className="ui-panel-body">{children}</div>{footer}</section>;
}
/** A panel title with adjacent actions. */
export function PanelHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  return <header className="ui-panel-header"><Heading level={3}>{title}</Heading>{actions}</header>;
}
/** A compact collapsible panel section with independent header actions. */
export function CollapsibleSection({ title, children, actions, open, defaultOpen = true, onOpenChange }: Children & {
  title: string; actions?: ReactNode; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void;
}) {
  const id = useId();
  const [expanded, setExpanded] = useState(defaultOpen);
  const isOpen = open ?? expanded;
  function toggle() {
    if (open === undefined) setExpanded(!isOpen);
    onOpenChange?.(!isOpen);
  }
  return <section className="ui-collapsible-section" aria-labelledby={`${id}-title`}>
    <header className="ui-collapsible-header">
      <h3><button className="ui-collapsible-toggle" type="button" id={`${id}-title`}
        aria-expanded={isOpen} aria-controls={`${id}-body`} onClick={toggle}>
        <Icon name="chevron" size="sm" /><span>{title}</span>
      </button></h3>
      {actions != null && <div className="ui-collapsible-actions">{actions}</div>}
    </header>
    <div className="ui-collapsible-body" id={`${id}-body`} hidden={!isOpen}>{children}</div>
  </section>;
}
/** Groups commands and supports arrow-key movement between them. */
export function Toolbar({ children, label = "Toolbar" }: Children & { label?: string }) {
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key) || !(event.target instanceof HTMLButtonElement)) return;
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    if (!buttons.length) return;
    event.preventDefault();
    const index = buttons.indexOf(event.target);
    buttons[(index + (event.key === "ArrowLeft" ? buttons.length - 1 : 1)) % buttons.length]?.focus();
  }
  return <div className="ui-toolbar" role="toolbar" aria-label={label} onKeyDown={key}>{children}</div>;
}
/** A titled workspace region for inspecting a selected item. */
export function Inspector({ title = "Inspector", children }: Children & { title?: string }) {
  return <Panel header={<PanelHeader title={title} />}><div className="ui-inspector">{children}</div></Panel>;
}

export type Property =
  | { id: string; label: string; type: "text"; value: string }
  | { id: string; label: string; type: "boolean"; value: boolean }
  | { id: string; label: string; type: "select"; value: string; options: readonly Option[] };
/** Renders editable text, boolean, and option properties. */
export function PropertyEditor({ properties, onChange }: {
  properties: readonly Property[]; onChange: (id: string, value: string | boolean) => void;
}) {
  return <div className="ui-properties">{properties.map(property => property.type === "boolean"
    ? <Checkbox key={property.id} label={property.label} checked={property.value}
      onChange={value => onChange(property.id, value)} />
    : <FormField key={property.id} label={property.label}>
      {property.type === "select"
        ? <Select label={property.label} options={property.options} value={property.value}
          onChange={value => onChange(property.id, value)} />
        : <Input value={property.value} onChange={event => onChange(property.id, event.target.value)} />}
    </FormField>)}</div>;
}
/** A selectable file hierarchy with optional file drop and chooser integration. */
export function FileExplorer({ items, selected, onSelect, onDropFiles }: {
  items: readonly TreeItem[]; selected?: string; onSelect?: (id: string) => void;
  onDropFiles?: (files: File[]) => void;
}) {
  return <div className="ui-file-explorer" onDragOver={event => { if (onDropFiles) event.preventDefault(); }}
    onDrop={event => {
      if (!onDropFiles) return;
      event.preventDefault();
      onDropFiles([...event.dataTransfer.files]);
    }}>
    <Sidebar title="Files"><TreeView items={items} label="Files" selected={selected} onSelect={onSelect} />
      {onDropFiles && <FileInput multiple aria-label="Add files" onChange={event => {
        onDropFiles(Array.from(event.target.files ?? []));
        event.target.value = "";
      }} />}
    </Sidebar>
  </div>;
}
/** A controlled plain-text code editor with line numbers and tab indentation. */
export function CodeEditor({ value, onChange, label = "Code editor", readOnly = false, rows = 14 }: {
  value: string; onChange?: (value: string) => void; label?: string; readOnly?: boolean; rows?: number;
}) {
  const gutter = useRef<HTMLPreElement>(null);
  function indent(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Tab" || event.shiftKey || event.altKey || readOnly || !onChange) return;
    event.preventDefault();
    const input = event.currentTarget;
    const { selectionStart, selectionEnd } = input;
    onChange(value.slice(0, selectionStart) + "  " + value.slice(selectionEnd));
    requestAnimationFrame(() => input.setSelectionRange(selectionStart + 2, selectionStart + 2));
  }
  return <div className="ui-code-editor">
    <pre ref={gutter} aria-hidden="true">{value.split("\n").map((_, index) => index + 1).join("\n")}</pre>
    <textarea className="ui-code-input" aria-label={label} spellCheck={false} wrap="off" rows={rows} value={value}
      readOnly={readOnly || !onChange} onChange={event => onChange?.(event.target.value)} onKeyDown={indent}
      onScroll={event => { if (gutter.current) gutter.current.scrollTop = event.currentTarget.scrollTop; }} />
  </div>;
}
/** An accessible terminal transcript and command input supplied by its host. */
export function Terminal({ lines, onCommand, label = "Terminal" }:
  { lines: readonly string[]; onCommand?: (command: string) => void; label?: string }) {
  const [command, setCommand] = useState("");
  const transcript = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (transcript.current) transcript.current.scrollTop = transcript.current.scrollHeight;
  }, [lines]);
  return <div className="ui-terminal">
    <pre ref={transcript} role="log" tabIndex={0} aria-label={label}>{lines.join("\n")}</pre>
    {onCommand && <form onSubmit={event => {
      event.preventDefault();
      if (!command.trim()) return;
      onCommand(command);
      setCommand("");
    }}><Input aria-label="Command" value={command} onChange={event => setCommand(event.target.value)} />
      <Button type="submit" size="sm">Run</Button></form>}
  </div>;
}

export type LogEntry = { id: string; message: string; level?: "info" | "warning" | "error"; time?: string };
/** A scrollable log with a level filter. */
export function LogViewer({ entries }: { entries: readonly LogEntry[] }) {
  const [level, setLevel] = useState("all");
  const levels: Option[] = ["all", "info", "warning", "error"].map(value => ({ value, label: value }));
  return <div className="ui-log-viewer">
    <Select label="Log level" options={levels} value={level} onChange={setLevel} />
    <div role="log" aria-label="Log entries" tabIndex={0}>
      {entries.filter(entry => level === "all" || entry.level === level).map(entry => <div key={entry.id}
        data-tone={entry.level === "error" ? "danger" : entry.level === "warning" ? "warning" : "neutral"}>
        {entry.time && <time>{entry.time} </time>}<Code>{entry.message}</Code></div>)}
    </div>
  </div>;
}
/** An editable Markdown source pane beside a live preview. */
export function MarkdownEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <div className="ui-markdown-editor"><SplitPane label="Resize Markdown preview"
    first={<CodeEditor label="Markdown source" value={value} onChange={onChange} />}
    second={<div className="ui-inspector" aria-label="Markdown preview" role="region"><Markdown source={value} /></div>} /></div>;
}

export type Message = { id: string; role: "user" | "assistant" | "system"; content: string; author?: string };
/** An accessible chat transcript with an optional composer. */
export function Chat({ messages, children, label = "Conversation", afterMessages, renderMessage, scrollKey = messages }:
  Children & {
    messages: readonly Message[];
    label?: string;
    afterMessages?: ReactNode;
    renderMessage?: (message: Message) => ReactNode;
    scrollKey?: readonly Message[] | string | number;
  }) {
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [scrollKey]);
  return <div className="ui-chat"><div ref={log} className="ui-chat-log" role="log" aria-label={label} tabIndex={0}>
    {messages.map(message => renderMessage
      ? <Fragment key={message.id}>{renderMessage(message)}</Fragment>
      : <ChatMessage key={message.id} {...message} />)}
    {afterMessages}
  </div>{children}</div>;
}
/** A compact chat message with a user bubble, inline assistant content, and safe Markdown formatting. */
export function ChatMessage({ role, content, author = role }: Omit<Message, "id">) {
  return <article className="ui-message" data-role={role} aria-label={author}><Markdown source={content} /></article>;
}
/** An expanding prompt composer with an optional toolbar. Enter sends and Shift+Enter inserts a newline. */
export function PromptInput({
  value, onChange, onSubmit, loading, disabled, readOnly, label = "Prompt", rows = 2, placeholder,
  toolbar, maxLength, inputRef,
}: {
  value: string; onChange: (value: string) => void; onSubmit: (value: string) => void;
  loading?: boolean; disabled?: boolean; readOnly?: boolean; label?: string; rows?: number;
  placeholder?: string; toolbar?: ReactNode; maxLength?: number; inputRef?: Ref<HTMLTextAreaElement>;
}) {
  const blocked = disabled || readOnly || !value.trim();
  function submit() { if (!blocked && !loading) onSubmit(value); }
  return <form className="ui-prompt" style={{ "--ui-prompt-rows": rows } as CSSProperties}
    onSubmit={event => { event.preventDefault(); submit(); }}>
    <Textarea ref={inputRef} aria-label={label} rows={rows} placeholder={placeholder} value={value}
      maxLength={maxLength} disabled={disabled} readOnly={readOnly}
      onChange={event => onChange(event.target.value)} onKeyDown={event => {
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault();
          submit();
        }
      }} />
    <div className="ui-prompt-actions">
      {toolbar != null && <Toolbar label="Prompt actions">{toolbar}</Toolbar>}
      <button className="ui-icon-button" type="submit"
        aria-label="Send" title="Send" disabled={blocked || loading} aria-busy={loading || undefined}>
        {loading ? <span className="ui-spinner" aria-hidden="true" /> : <Icon name="send" />}
      </button>
    </div>
  </form>;
}
