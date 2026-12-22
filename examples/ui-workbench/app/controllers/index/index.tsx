import { useState } from "react";
import * as UI from "@deskmvc/ui";
import registry from "@deskmvc/ui/registry";
import { ExampleLayouts } from "../../views/layouts";
import { previews, type Preview, type PreviewName } from "../../views/previews";

const defaults: Partial<Record<PreviewName, string>> = {
  Icon: "settings", DynamicIcon: "rocket",
  RadioGroup: "explorer", Select: "explorer", SegmentedControl: "explorer", Combobox: "explorer",
  Slider: "40", Pagination: "1", Progress: "62", ProgressBar: "60", CodeEditor: "export const version = 1;",
  MarkdownEditor: "## Project checklist\n\n- Review notes\n- Publish release",
  Terminal: "$ status\nWorkspace ready.",
};
const demoTokens = [
  ["Background", "--ui-bg"], ["Surface", "--ui-surface"], ["Raised", "--ui-raised"], ["Border", "--ui-border"],
  ["Text", "--ui-text"], ["Muted text", "--ui-muted"], ["Accent", "--ui-accent"], ["Success", "--ui-success"],
  ["Warning", "--ui-warning"], ["Danger", "--ui-danger"], ["Space", "--ui-space-xs … --ui-space-xl"],
  ["Radius", "--ui-radius, --ui-radius-sm"], ["Typography", "--ui-font, --ui-mono"], ["Overlay", "--ui-overlay-shadow"],
] as const;

function DesignTokens() {
  return <UI.Section title="Design tokens">
    <UI.Description>The theme defines these CSS custom properties. Components use them for surfaces, density, and interaction states.</UI.Description>
    <UI.DescriptionList items={demoTokens.map(([term, value]) => ({ term, value: <UI.Code>{value}</UI.Code> }))} />
  </UI.Section>;
}

function ComponentPreview({ name }: { name: PreviewName }) {
  const info = registry.components.find(component => component.name === name)!;
  const [label, setLabel] = useState(name === "Avatar" ? "Arden Rivera" : name);
  const [value, setValue] = useState(defaults[name] ?? "");
  const [checked, setChecked] = useState(false);
  const [open, setOpen] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [size, setSize] = useState<UI.Size>("md");
  const [variant, setVariant] = useState<Preview["variant"]>("default");
  const [tone, setTone] = useState<Preview["tone"]>("neutral");
  const [gap, setGap] = useState<UI.Space>("md");
  const [feedback, notify] = useState("");
  const has = (property: string) => info.properties.some(item => item.name === property);
  const hasLabel = /p\.label|choice\(p\)|input\(p\)|toggle\(p\)|overlay\(p\)/.test(info.example);
  const choices = (values: readonly string[]) => values.map(value => ({ label: value, value }));
  const preview = previews[name]({ label, setLabel, value, setValue, checked, setChecked, open, setOpen,
    size, variant, disabled, loading, tone, gap, notify });

  return <UI.Stack gap="lg">
    <UI.Stack gap="xs"><UI.Heading level={1}>{name}</UI.Heading><UI.Description>{info.description}</UI.Description></UI.Stack>
    <UI.Panel header={<UI.PanelHeader title="Preview" />}>
      <UI.Box padding="lg">{preview}</UI.Box>
    </UI.Panel>
    {feedback && <UI.Toast onDismiss={() => notify("")}>{feedback}</UI.Toast>}
    <UI.Tabs label="Component details" items={[
      { id: "controls", label: "Controls", content: <UI.FieldGroup>
        {hasLabel && <UI.FormField label="Label or content"><UI.Input value={label} onChange={event => setLabel(event.target.value)} /></UI.FormField>}
        {(name === "Icon" || name === "DynamicIcon") && <UI.FormField label="Icon name"><UI.Input value={value} onChange={event => setValue(event.target.value)} /></UI.FormField>}
        {has("size") && <UI.FormField label="Size"><UI.Select label="Size" value={size} options={choices(["sm", "md", "lg"])} onChange={value => setSize(value as UI.Size)} /></UI.FormField>}
        {has("variant") && <UI.FormField label="Variant"><UI.Select label="Variant" value={variant} options={choices(["default", "primary", "quiet", "danger"])} onChange={value => setVariant(value as Preview["variant"])} /></UI.FormField>}
        {has("tone") && <UI.FormField label="Tone"><UI.Select label="Tone" value={tone} options={choices(["neutral", "accent", "success", "warning", "danger"])} onChange={value => setTone(value as Preview["tone"])} /></UI.FormField>}
        {has("gap") && <UI.FormField label="Spacing"><UI.Select label="Spacing" value={gap} options={choices(["none", "xs", "sm", "md", "lg", "xl"])} onChange={value => setGap(value as UI.Space)} /></UI.FormField>}
        {has("disabled") && <UI.Checkbox label="Disabled" checked={disabled} onChange={setDisabled} />}
        {has("loading") && <UI.Checkbox label="Loading" checked={loading} onChange={setLoading} />}
        {has("checked") && <UI.Checkbox label="Checked" checked={checked} onChange={setChecked} />}
        {name === "FormField" && <UI.Checkbox label="Show error" checked={checked} onChange={setChecked} />}
        {!hasLabel && !["size", "variant", "tone", "gap", "disabled", "loading", "checked"].some(has) &&
          <UI.Description>Interact directly with the preview or inspect its properties.</UI.Description>}
      </UI.FieldGroup> },
      { id: "properties", label: "Properties", content: <UI.Stack>
        <UI.Description>{info.composition}</UI.Description>
        <UI.Table<{ name: string; type: string; default: string | null; required: boolean }> label={`${name} properties`} rows={info.properties} rowKey={row => row.name} columns={[
          { id: "name", label: "Property", cell: row => row.name },
          { id: "type", label: "Type", cell: row => <UI.Code>{row.type}</UI.Code> },
          { id: "default", label: "Default", cell: row => row.default ?? (row.required ? "Required" : "—") },
        ]} />
      </UI.Stack> },
      { id: "source", label: "Source", content: <UI.Code block>{info.example}</UI.Code> },
    ]} />
  </UI.Stack>;
}

type View = "components" | "layouts" | "tokens";

export default function Workbench() {
  const [view, setView] = useState<View>("components");
  const [selected, setSelected] = useState<PreviewName>("Button");
  const [query, setQuery] = useState("");
  const [commands, setCommands] = useState(false);
  const entries = registry.components.filter(item => item.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));
  function showComponent(name: string) {
    setSelected(name as PreviewName);
    setView("components");
  }

  return <UI.Theme>
    <UI.ApplicationShell layoutKey="desk-mvc-ui-workbench"
      titleBar={<UI.TitleBar title="UI Workbench"><UI.CommandButton onClick={() => setCommands(true)} /></UI.TitleBar>}
      activityBar={<UI.ActivityBar>
        <UI.IconButton icon="grid" label="Components" selected={view === "components"} onClick={() => setView("components")} />
        <UI.IconButton icon="panel" label="Application layouts" selected={view === "layouts"} onClick={() => setView("layouts")} />
        <UI.IconButton icon="settings" label="Design tokens" selected={view === "tokens"} onClick={() => setView("tokens")} />
      </UI.ActivityBar>}
      primarySidebar={<UI.Sidebar title="Components">
        <UI.SearchInput aria-label="Find components" placeholder="Find components" value={query} onChange={event => setQuery(event.target.value)} />
        {entries.length ? <UI.NavigationList label="Components">{entries.map(item => <UI.NavigationItem key={item.name}
          selected={view === "components" && item.name === selected} onClick={() => showComponent(item.name)}>{item.name}</UI.NavigationItem>)}
        </UI.NavigationList> : <UI.Description>No components match.</UI.Description>}
      </UI.Sidebar>}
      statusBar={<UI.StatusBar>{registry.components.length} components</UI.StatusBar>}>
      <UI.Container>
        {view === "components" && <ComponentPreview key={selected} name={selected} />}
        {view === "layouts" && <UI.Section title="Application layouts"><ExampleLayouts /></UI.Section>}
        {view === "tokens" && <DesignTokens />}
      </UI.Container>
    </UI.ApplicationShell>
    <UI.CommandPalette items={registry.components.map(item => ({
      id: item.name, label: item.name, onSelect: () => showComponent(item.name),
    }))} open={commands} onOpenChange={setCommands} />
  </UI.Theme>;
}
