import * as UI from "@deskmvc/ui";
import type { ReactNode } from "react";

export type Preview = {
  value: string;
  setValue: (value: string) => void;
  checked: boolean;
  setChecked: (checked: boolean) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  size: UI.Size;
  variant: NonNullable<UI.ButtonProps["variant"]>;
  disabled: boolean;
  loading: boolean;
  tone: "neutral" | "accent" | "success" | "warning" | "danger";
  gap: UI.Space;
  label: string;
  setLabel: (label: string) => void;
  notify: (text: string) => void;
};
const options = [{ label: "Explorer", value: "explorer" }, { label: "Editor", value: "editor" }, { label: "Terminal", value: "terminal" }];
const files: UI.TreeItem[] = [{ id: "src", label: "src", children: [{ id: "app.ts", label: "app.ts", icon: "file" }] },
  { id: "readme", label: "README.md", icon: "file" }];
const columns: UI.TableColumn<{ id: string; name: string; open: number }>[] = [
  { id: "name", label: "Project", cell: row => row.name, sortValue: row => row.name },
  { id: "open", label: "Open issues", cell: row => row.open, sortValue: row => row.open },
];
const rows = [{ id: "api", name: "API", open: 5 }, { id: "desktop", name: "Desktop", open: 2 }, { id: "docs", name: "Docs", open: 8 }];
const messages: UI.Message[] = [{ id: "1", role: "user", content: "What still needs review?" },
  { id: "2", role: "assistant", content: "Two pull requests need a reviewer." }];
const items = (p: Preview): UI.MenuItem[] => [
  { id: "copy", label: "Copy link", shortcut: "⌘C", onSelect: () => p.notify("Link copied") },
  { id: "rename", label: "Rename", onSelect: () => p.notify("Rename selected") },
  { id: "publish", label: "Publish", disabled: true, onSelect: () => {} },
];
function choice(p: Preview) { return { label: p.label, value: p.value, onChange: p.setValue, options, disabled: p.disabled }; }
function toggle(p: Preview) { return { label: p.label, checked: p.checked, onChange: p.setChecked, disabled: p.disabled }; }
function overlay(p: Preview) { return { title: p.label, open: p.open, onOpenChange: p.setOpen }; }
function input(p: Preview) {
  return { id: "workbench-input", "aria-label": p.label, placeholder: p.label, value: p.value, disabled: p.disabled,
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => p.setValue(event.target.value) };
}
const tile = (label: string) => <UI.Card><UI.Text>{label}</UI.Text></UI.Card>;
const demoBody = "The workspace is ready. Changes will appear here.";

export const previews = {
  Box: p => <UI.Box padding="lg" gap={p.gap}>{tile("Padded box")}</UI.Box>,
  Stack: p => <UI.Stack gap={p.gap}>{tile("First")}{tile("Second")}</UI.Stack>,
  Row: p => <UI.Row gap={p.gap} wrap>{tile("Left")}{tile("Right")}</UI.Row>,
  Column: p => <UI.Column gap={p.gap}>{tile("Top")}{tile("Bottom")}</UI.Column>,
  Grid: p => <UI.Grid gap={p.gap} columns={3}>{tile("Pending")}{tile("In review")}{tile("Done")}</UI.Grid>,
  SplitPane: p => <UI.SplitPane label={p.label} first={tile("First pane")} second={tile("Second pane")} />,
  ScrollArea: p => <UI.ScrollArea label={p.label}><UI.Stack>{Array.from({ length: 15 }, (_, i) => tile(`Item ${i + 1}`))}</UI.Stack></UI.ScrollArea>,
  Container: () => <UI.Container width="reading">{tile("Reading width")}</UI.Container>,
  Section: p => <UI.Section title={p.label}><UI.Text>{demoBody}</UI.Text></UI.Section>,
  Spacer: () => <UI.Row>{tile("Start")}<UI.Spacer />{tile("End")}</UI.Row>,
  Divider: () => <UI.Stack><UI.Text>Above</UI.Text><UI.Divider /><UI.Text>Below</UI.Text></UI.Stack>,
  Theme: () => <UI.Theme accent="#9ad1b7"><UI.Box padding="md"><UI.Button variant="primary">Confirm changes</UI.Button></UI.Box></UI.Theme>,
  Text: p => <UI.Text size={p.size} tone={p.tone}>{p.label}</UI.Text>,
  Heading: p => <UI.Heading level={2}>{p.label}</UI.Heading>,
  Label: p => <UI.Stack gap="xs"><UI.Label htmlFor="preview-label">{p.label}</UI.Label><UI.Input id="preview-label" /></UI.Stack>,
  Description: p => <UI.Description>{p.label}</UI.Description>,
  Code: () => <UI.Code block>{'const workspace = "DeskMVC";'}</UI.Code>,
  Markdown: () => <UI.Markdown source={"## Release notes\n\n- **Keyboard** navigation\n- Inline `code`"} />,
  Link: p => <UI.Link href="#preview">{p.label}</UI.Link>,
  Icon: p => <UI.Icon name={p.value} size={p.size} label={p.label} />,
  DynamicIcon: p => <UI.DynamicIcon name={p.value} size={p.size} label={p.label} />,
  Badge: p => <UI.Badge tone={p.tone}>{p.label}</UI.Badge>,
  Avatar: p => <UI.Avatar name={p.label} size={p.size} />,
  Button: p => <UI.Button size={p.size} variant={p.variant} disabled={p.disabled} loading={p.loading} onClick={() => p.notify("Button pressed")}>{p.label}</UI.Button>,
  IconButton: p => <UI.IconButton icon="add" size={p.size} disabled={p.disabled} label={p.label} onClick={() => p.notify("Action selected")} />,
  ButtonGroup: p => <UI.ButtonGroup label={p.label}><UI.Button>Back</UI.Button><UI.Button variant="primary">Continue</UI.Button></UI.ButtonGroup>,
  Toggle: p => <UI.Toggle {...toggle(p)} />,
  Checkbox: p => <UI.Checkbox {...toggle(p)} />,
  RadioGroup: p => <UI.RadioGroup {...choice(p)} />,
  Switch: p => <UI.Switch {...toggle(p)} />,
  Select: p => <UI.Select {...choice(p)} />,
  Combobox: p => <UI.Combobox {...choice(p)} />,
  Slider: p => <UI.Slider label={p.label} value={Number(p.value) || 0} onChange={value => p.setValue(String(value))} disabled={p.disabled} />,
  SegmentedControl: p => <UI.SegmentedControl {...choice(p)} />,
  Input: p => <UI.Input {...input(p)} size={p.size} />,
  Textarea: p => <UI.Textarea aria-label={p.label} value={p.value} disabled={p.disabled} onChange={event => p.setValue(event.target.value)} />,
  SearchInput: p => <UI.SearchInput {...input(p)} size={p.size} />,
  NumberInput: p => <UI.NumberInput {...input(p)} size={p.size} />,
  PasswordInput: p => <UI.PasswordInput {...input(p)} size={p.size} />,
  DateInput: p => <UI.DateInput {...input(p)} size={p.size} />,
  FileInput: p => <UI.FileInput aria-label={p.label} size={p.size} disabled={p.disabled} onChange={event => p.notify(event.target.files?.[0]?.name ?? "No file")} />,
  Form: p => <UI.Form label={p.label} onSubmit={data => p.notify(String(data.get("name") ?? ""))}>
    <UI.FormField label="Name"><UI.Input name="name" required /></UI.FormField><UI.Button type="submit">Save</UI.Button></UI.Form>,
  FormField: p => <UI.FormField label={p.label} description="Visible in the project list." error={p.checked ? "Enter a name." : undefined}><UI.Input /></UI.FormField>,
  FieldGroup: p => <UI.FieldGroup title={p.label} gap={p.gap} disabled={p.disabled}><UI.FormField label="Name"><UI.Input /></UI.FormField>
    <UI.FormField label="Description"><UI.Textarea /></UI.FormField></UI.FieldGroup>,
  FieldError: p => <UI.FieldError>{p.label}</UI.FieldError>,
  Sidebar: p => <UI.Sidebar title={p.label}><UI.NavigationItem icon="folder" selected>Projects</UI.NavigationItem></UI.Sidebar>,
  NavigationList: p => <UI.NavigationList label={p.label}><UI.NavigationItem selected>Projects</UI.NavigationItem><UI.NavigationItem>Settings</UI.NavigationItem></UI.NavigationList>,
  NavigationItem: p => <UI.NavigationItem selected={p.checked} disabled={p.disabled} onClick={() => p.setChecked(!p.checked)} icon="file">{p.label}</UI.NavigationItem>,
  TreeView: p => <UI.TreeView items={files} label={p.label} selected={p.value} onSelect={p.setValue} />,
  Tabs: p => <UI.Tabs label={p.label} value={p.value} onChange={p.setValue}
    items={options.map(item => ({ id: item.value, label: item.label, content: `${item.label} workspace` }))} />,
  Breadcrumbs: () => <UI.Breadcrumbs items={[{ label: "Projects", onClick: () => {} }, { label: "Desktop" }, { label: "Issues" }]} />,
  Menu: p => <UI.Menu items={items(p)} label={p.label} />,
  DropdownMenu: p => <UI.DropdownMenu label={p.label} items={items(p)} />,
  ContextMenu: p => <UI.ContextMenu label={p.label} items={items(p)}>{tile("Open context menu here")}</UI.ContextMenu>,
  CommandPalette: p => <><UI.Button onClick={() => p.setOpen(true)}>Open commands</UI.Button>
    <UI.CommandPalette items={items(p)} open={p.open} onOpenChange={p.setOpen} /></>,
  MenuBar: p => <UI.MenuBar menus={[{ label: p.label, items: items(p) }]} />,
  ActivityBar: p => <UI.ActivityBar label={p.label}><UI.IconButton icon="file" label="Files" /><UI.IconButton icon="settings" label="Settings" /></UI.ActivityBar>,
  TitleBar: p => <UI.TitleBar title={p.label} />,
  StatusBar: p => <UI.StatusBar>{p.label}</UI.StatusBar>,
  CommandButton: p => <UI.CommandButton onClick={() => p.notify("Commands requested")} />,
  Table: p => <UI.Table columns={columns} rows={rows} rowKey={row => row.id} label={p.label} />,
  DataGrid: p => <UI.DataGrid columns={columns} rows={rows} rowKey={row => row.id} pageSize={2} label={p.label}
    selected={p.value} onSelect={row => p.setValue(row.id)} />,
  List: () => <UI.List><UI.ListItem end={<UI.Badge tone="success">Ready</UI.Badge>}>Build</UI.ListItem><UI.ListItem>Publish</UI.ListItem></UI.List>,
  ListItem: p => <UI.List><UI.ListItem end={<UI.Badge>Open</UI.Badge>}>{p.label}</UI.ListItem></UI.List>,
  DescriptionList: () => <UI.DescriptionList items={[{ term: "Status", value: "Ready" }, { term: "Owner", value: "Design systems" }]} />,
  Card: p => <UI.Card title={p.label}><UI.Text>{demoBody}</UI.Text></UI.Card>,
  Stat: p => <UI.Stat label={p.label} value="248" description="Up 18 this week" />,
  Progress: p => <UI.Progress label={p.label} value={Number(p.value) || 62} />,
  Timeline: () => <UI.Timeline items={[{ title: "Build passed", time: "10:32", description: "Release artifacts are ready." }, { title: "Review requested", time: "10:45" }]} />,
  Pagination: p => <UI.Pagination page={Number(p.value) || 1} pages={5} onChange={page => p.setValue(String(page))} />,
  EmptyState: p => <UI.EmptyState title={p.label} description="Create a project to start tracking issues." icon="folder" action={<UI.Button>New project</UI.Button>} />,
  Panel: p => <UI.Panel header={<UI.PanelHeader title={p.label} />}><UI.Box padding="md">{demoBody}</UI.Box></UI.Panel>,
  PanelHeader: p => <UI.PanelHeader title={p.label} actions={<UI.IconButton icon="more" label="More actions" />} />,
  CollapsibleSection: p => <UI.CollapsibleSection title={p.label} actions={<UI.IconButton icon="add" label="Add item" onClick={() => p.notify("Add item")} />}>
    <UI.NavigationItem icon="file">Project notes</UI.NavigationItem>
    <UI.NavigationItem icon="folder">Resources</UI.NavigationItem>
  </UI.CollapsibleSection>,
  Toolbar: p => <UI.Toolbar label={p.label}><UI.IconButton icon="add" label="Add" /><UI.IconButton icon="refresh" label="Refresh" /><UI.Button size="sm">Export</UI.Button></UI.Toolbar>,
  Inspector: p => <UI.Inspector title={p.label}><UI.DescriptionList items={[{ term: "Owner", value: "Arden" }]} /></UI.Inspector>,
  PropertyEditor: p => <UI.PropertyEditor properties={[{ id: "name", label: p.label, type: "text", value: p.value },
    { id: "enabled", label: "Enabled", type: "boolean", value: p.checked }]}
    onChange={(_id, value) => typeof value === "boolean" ? p.setChecked(value) : p.setValue(value)} />,
  FileExplorer: p => <UI.FileExplorer items={files} selected={p.value} onSelect={p.setValue} onDropFiles={files => p.notify(files.map(file => file.name).join(", "))} />,
  CodeEditor: p => <UI.CodeEditor label={p.label} value={p.value} onChange={p.setValue} />,
  Terminal: p => <UI.Terminal label={p.label} lines={p.value.split("\n")} onCommand={command => p.setValue(`${p.value}\n$ ${command}`)} />,
  LogViewer: () => <UI.LogViewer entries={[{ id: "1", level: "info", message: "Workspace opened", time: "10:02" }, { id: "2", level: "warning", message: "Cache expired" }]} />,
  MarkdownEditor: p => <UI.MarkdownEditor value={p.value} onChange={p.setValue} />,
  Chat: p => <UI.Chat messages={messages}><UI.PromptInput label={p.label} value={p.value} onChange={p.setValue} onSubmit={() => p.notify("Prompt submitted")} /></UI.Chat>,
  ChatMessage: p => <UI.ChatMessage role="assistant" content={p.label} />,
  PromptInput: p => <UI.PromptInput label={p.label} value={p.value} onChange={p.setValue} loading={p.loading} disabled={p.disabled}
    placeholder="Write a message…"
    toolbar={<UI.IconButton icon="add" label="Insert context" disabled={p.disabled}
      onClick={() => p.setValue(p.value ? `${p.value}\nContext: ` : "Context: ")} />}
    onSubmit={value => { p.notify(value); p.setValue(""); }} />,
  Dialog: p => <><UI.Button onClick={() => p.setOpen(true)}>Open dialog</UI.Button><UI.Dialog {...overlay(p)}>{demoBody}</UI.Dialog></>,
  AlertDialog: p => <><UI.Button onClick={() => p.setOpen(true)}>Open confirmation</UI.Button>
    <UI.AlertDialog {...overlay(p)} confirm="Delete" onConfirm={() => p.notify("Confirmed")}>Delete the selected item?</UI.AlertDialog></>,
  Drawer: p => <><UI.Button onClick={() => p.setOpen(true)}>Open drawer</UI.Button><UI.Drawer {...overlay(p)}>{demoBody}</UI.Drawer></>,
  Popover: p => <UI.Popover label={p.label}><UI.Text>{demoBody}</UI.Text></UI.Popover>,
  Tooltip: p => <UI.Tooltip text={p.label}><UI.Icon name="info" /></UI.Tooltip>,
  Toast: p => p.open ? <UI.Toast title={p.label} duration={0} onDismiss={() => p.setOpen(false)}>{demoBody}</UI.Toast>
    : <UI.Button onClick={() => p.setOpen(true)}>Show toast</UI.Button>,
  Notification: p => <UI.Notification title={p.label}>{demoBody}</UI.Notification>,
  Alert: p => <UI.Alert title={p.label} tone={p.tone === "accent" ? "neutral" : p.tone}>{demoBody}</UI.Alert>,
  Spinner: p => <UI.Spinner label={p.label} />,
  Skeleton: () => <UI.Skeleton lines={4} />,
  ProgressBar: p => <UI.ProgressBar label={p.label} value={Number(p.value) || 60} />,
  ApplicationShell: p => <UI.ApplicationShell titleBar={<UI.TitleBar title={p.label} />} primarySidebar={tile("Explorer")}
    bottomPanel={tile("Output")} statusBar={<UI.StatusBar>Ready</UI.StatusBar>}><UI.Container>{tile("Workspace")}</UI.Container></UI.ApplicationShell>,
} satisfies Record<string, (preview: Preview) => ReactNode>;

export type PreviewName = keyof typeof previews;
