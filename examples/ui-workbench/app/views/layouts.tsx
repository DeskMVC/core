import { useState } from "react";
import * as UI from "@deskmvc/ui";

const projects = [
  { id: "desktop", name: "Desktop app", status: "In review", issues: 12 },
  { id: "plugins", name: "Plugin SDK", status: "Ready", issues: 3 },
  { id: "docs", name: "Documentation", status: "Draft", issues: 7 },
];
const projectColumns: UI.TableColumn<typeof projects[number]>[] = [
  { id: "name", label: "Project", cell: row => row.name, sortValue: row => row.name },
  { id: "status", label: "Status", cell: row => <UI.Badge tone={row.status === "Ready" ? "success" : "neutral"}>{row.status}</UI.Badge> },
  { id: "issues", label: "Issues", cell: row => row.issues, sortValue: row => row.issues },
];

function DataManagement() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(projects[0]);
  return <UI.Stack>
    <UI.SearchInput aria-label="Filter projects" placeholder="Filter projects" value={query} onChange={event => setQuery(event.target.value)} />
    <UI.DataGrid label="Projects" rows={projects.filter(project => project.name.toLowerCase().includes(query.toLowerCase()))}
      columns={projectColumns} rowKey={row => row.id} selected={selected.id} onSelect={setSelected} />
    <UI.Inspector title={selected.name}><UI.DescriptionList items={[{ term: "Status", value: selected.status }, { term: "Issues", value: selected.issues }]} /></UI.Inspector>
  </UI.Stack>;
}

function AiWorkspace() {
  const [prompt, setPrompt] = useState("");
  const [messages, setMessages] = useState<UI.Message[]>([
    { id: "start", role: "assistant", content: "Send a prompt to try the local conversation demo." },
  ]);
  return <UI.Chat messages={messages}><UI.PromptInput value={prompt} onChange={setPrompt} onSubmit={content => {
    setMessages(previous => [...previous,
      { id: crypto.randomUUID(), role: "user", content },
      { id: crypto.randomUUID(), role: "assistant", content: `Received a ${content.length}-character prompt. This demo runs locally.` }]);
    setPrompt("");
  }} /></UI.Chat>;
}

function Settings() {
  const [name, setName] = useState("Local workspace");
  const [notifications, setNotifications] = useState(true);
  const [saved, setSaved] = useState(false);
  return <UI.Form label="Workspace settings" onSubmit={() => { setSaved(true); }}>
    <UI.FieldGroup title="General">
      <UI.FormField label="Workspace name"><UI.Input name="name" required value={name}
        onChange={event => { setName(event.target.value); setSaved(false); }} /></UI.FormField>
      <UI.Switch label="Show notifications" checked={notifications} onChange={value => { setNotifications(value); setSaved(false); }} />
    </UI.FieldGroup>
    <UI.Row><UI.Button type="submit" variant="primary">Save</UI.Button>{saved && <UI.Badge tone="success">Saved for this preview</UI.Badge>}</UI.Row>
  </UI.Form>;
}

const initialFiles: Record<string, string> = {
  "notes.md": "# Project notes\n\nReview the launch checklist.",
  "config.json": '{\n  "name": "local-workspace"\n}',
};

function FileManager() {
  const [files, setFiles] = useState(initialFiles);
  const [selected, setSelected] = useState("notes.md");
  return <UI.Panel header={<UI.PanelHeader title={selected} />}>
    <UI.SplitPane first={<UI.FileExplorer items={Object.keys(files).map(name => ({ id: name, label: name, icon: "file" }))}
      selected={selected} onSelect={setSelected} onDropFiles={async list => {
        const incoming = Object.fromEntries(await Promise.all(list.map(async file => [file.name, await file.text()])));
        setFiles(current => ({ ...current, ...incoming }));
        if (list[0]) setSelected(list[0].name);
      }} />}
      second={<UI.CodeEditor value={files[selected] ?? ""} onChange={content => setFiles(current => ({ ...current, [selected]: content }))} />} />
  </UI.Panel>;
}

function Analytics() {
  const [period, setPeriod] = useState("week");
  const week = period === "week";
  return <UI.Stack>
    <UI.Row align="center" wrap><UI.Heading level={3}>Delivery</UI.Heading><UI.Spacer />
      <UI.SegmentedControl label="Reporting period" value={period} onChange={setPeriod}
        options={[{ value: "week", label: "Week" }, { value: "month", label: "Month" }]} /></UI.Row>
    <UI.Grid columns={3}>
      <UI.Card><UI.Stat label="Builds" value={week ? 82 : 326} /></UI.Card>
      <UI.Card><UI.Stat label="Successful" value={week ? "96%" : "94%"} /></UI.Card>
      <UI.Card><UI.Stat label="Mean time" value={week ? "38s" : "42s"} /></UI.Card>
    </UI.Grid>
    <UI.Card title="Deployment targets"><UI.Progress label="Desktop" value={week ? 91 : 84} />
      <UI.Progress label="Plugins" value={week ? 73 : 68} /><UI.Progress label="Documentation" value={week ? 60 : 74} /></UI.Card>
  </UI.Stack>;
}

export function ExampleLayouts() {
  return <UI.Tabs label="Example layouts" items={[
    { id: "data", label: "Data management", content: <DataManagement /> },
    { id: "ai", label: "AI workspace", content: <AiWorkspace /> },
    { id: "settings", label: "Settings", content: <Settings /> },
    { id: "files", label: "File manager", content: <FileManager /> },
    { id: "analytics", label: "Analytics", content: <Analytics /> },
  ]} />;
}
