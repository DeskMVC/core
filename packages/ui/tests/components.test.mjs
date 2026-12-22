import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { UI } from "./load-ui.mjs";

const registry = JSON.parse(readFileSync(new URL("../registry.json", import.meta.url), "utf8"));

function render(Component, props, children) {
  return renderToStaticMarkup(createElement(UI.Theme, null, createElement(Component, props, children)));
}

test("the registry describes every component and includes examples and prop definitions", () => {
  assert.deepEqual(registry.components.map(item => item.name).sort(), Object.keys(UI).sort());
  for (const item of registry.components) {
    assert.ok(item.example && item.description && item.composition);
    assert.equal(new Set(item.properties.map(prop => prop.name)).size, item.properties.length);
  }
  const button = registry.components.find(item => item.name === "Button");
  const size = button.properties.find(prop => prop.name === "size");
  assert.deepEqual(new Set(size.allowedValues), new Set(["sm", "md", "lg"]));
  assert.equal(size.default, '"md"');
});

test("loading actions are disabled and expose their status", () => {
  assert.match(render(UI.Button, { loading: true }, "Save"), /disabled="" aria-busy="true"/);
  assert.match(render(UI.IconButton, { icon: "add", label: "New" }), /aria-label="New"/);
});

test("built-in icons render Lucide SVGs with accessible labels and compact sizes", () => {
  const names = ["add", "close", "search", "menu", "more", "more-vertical", "file", "folder",
    "chevron", "back", "check", "settings", "code", "terminal", "chat", "panel", "grid",
    "info", "warning", "trash", "upload", "download", "refresh", "send", "chart"];
  for (const name of names) {
    const html = render(UI.Icon, { name });
    assert.match(html, /<svg[^>]*width="16"[^>]*height="16"[^>]*stroke="currentColor"/);
    assert.match(html, /class="lucide/);
    assert.match(html, /aria-hidden="true"/);
  }
  const labelled = render(UI.Icon, { name: "search", size: "lg", label: "Search" });
  assert.match(labelled, /role="img" aria-label="Search"/);
  assert.match(labelled, /<svg[^>]*width="20"[^>]*height="20"/);
});

test("field labels and descriptions point to the control and its error", () => {
  const html = render(UI.FormField, { label: "Name", description: "Enter a name", error: "Required", id: "name" },
    createElement(UI.Input));
  assert.match(html, /for="name"/);
  assert.match(html, /id="name" aria-describedby="name-help name-error" aria-invalid="true"/);
  assert.match(html, /id="name-error" role="alert"/);
});

test("Markdown renders markup while raw HTML and unsafe links stay inert", () => {
  const html = render(UI.Markdown, { source: "# Title\n\n**Bold**\n\n<script>alert(1)</script>\n\n[unsafe](javascript:alert(1))" });
  assert.match(html, /<h1[^>]*>Title/);
  assert.match(html, /<strong>Bold<\/strong>/);
  assert.doesNotMatch(html, /<script|href="javascript:/);
});

test("empty data and missing optional shell regions render safely", () => {
  assert.match(render(UI.Table, { columns: [], rows: [], rowKey: () => "" }), /No rows/);
  assert.doesNotMatch(render(UI.ApplicationShell, {}, "Workspace"), /data-region=/);
  assert.match(render(UI.SplitPane, { first: "A", second: "B", value: 120 }), /aria-valuenow="90"/);
});

test("tabs select an enabled fallback and associate it with its panel", () => {
  const html = render(UI.Tabs, {
    label: "Settings",
    value: "disabled",
    items: [
      { id: "disabled", label: "Locked", disabled: true, content: "Hidden content" },
      { id: "general", label: "General", content: "General settings" },
    ],
  });
  assert.match(html, /role="tablist" aria-label="Settings"/);
  assert.match(html, /role="tab" disabled="" aria-selected="false" tabindex="-1"/i);
  const selected = html.match(/id="([^"]+)" role="tab" aria-selected="true" tabindex="0" aria-controls="([^"]+)"/i);
  assert.ok(selected);
  const [, tab, panel] = selected;
  assert.ok(html.includes(`role="tabpanel" id="${panel}" aria-labelledby="${tab}"`));
  assert.doesNotMatch(html, /Hidden content/);
});

test("data grids paginate rows and expose single-row selection", () => {
  const html = render(UI.DataGrid, {
    columns: [{ id: "title", label: "Title", cell: row => row.title, sortValue: row => row.title }],
    rows: [{ id: "first", title: "First item" }, { id: "second", title: "Second item" }],
    rowKey: row => row.id,
    pageSize: 1,
    selected: "first",
    onSelect: () => {},
  });
  assert.match(html, /data-selected="true"/);
  assert.match(html, /aria-label="Select first"[^>]*checked=""/);
  assert.match(html, /First item/);
  assert.doesNotMatch(html, /Second item/);
  assert.match(html, /aria-live="polite">1 of 2/);
  assert.match(html, /disabled="">Previous/);
});

test("progress distinguishes determinate values from ongoing work", () => {
  assert.match(render(UI.ProgressBar, { value: 0, max: 5, label: "Upload" }),
    /<progress[^>]*aria-label="Upload"[^>]*value="0"[^>]*max="5"/);
  assert.doesNotMatch(render(UI.ProgressBar, { label: "Connecting" }), /\bvalue=/);
  assert.equal((render(UI.Skeleton, { lines: 100 }).match(/<span/g) ?? []).length, 20);
  assert.equal((render(UI.Skeleton, { lines: 0 }).match(/<span/g) ?? []).length, 1);
});

test("breadcrumbs mark the current location and only link to prior locations", () => {
  const html = render(UI.Breadcrumbs, { items: [
    { label: "Home", onClick: () => {} },
    { label: "Reports", onClick: () => {} },
  ] });
  assert.match(html, /<button[^>]*>Home<\/button>/);
  assert.match(html, /<span aria-current="page">Reports<\/span>/);
});

test("file explorer exposes the selected file and an optional multiple-file picker", () => {
  const props = {
    items: [{ id: "src", label: "Source", children: [{ id: "readme", label: "README.md" }] }],
    selected: "readme",
  };
  const html = render(UI.FileExplorer, { ...props, onDropFiles: () => {} });
  assert.match(html, /aria-expanded="false" aria-label="Expand Source"/);
  assert.match(html, /<span>Source<\/span>/);
  assert.match(html, /aria-current="page"[^>]*>.*README\.md/);
  assert.match(html, /aria-label="Add files"/);
  assert.match(html, /type="file"/);
  assert.match(html, /\bmultiple=""/);
  assert.doesNotMatch(render(UI.FileExplorer, props), /type="file"/);
});

test("code editor renders line numbers and stays read-only without an edit handler", () => {
  const value = "first line\n<second line>\n";
  const readonly = render(UI.CodeEditor, { value });
  assert.match(readonly, /aria-hidden="true">1\n2\n3<\/pre>/);
  assert.match(readonly, /\breadOnly=""/i);
  assert.match(readonly, /&lt;second line&gt;/);
  const editable = render(UI.CodeEditor, { value, onChange: () => {}, rows: 3 });
  assert.match(editable, /rows="3"/);
  assert.doesNotMatch(editable, /\breadOnly=""/i);
});

test("chat renders Markdown messages and prompt submission reflects input state", () => {
  const chat = render(UI.Chat, { messages: [
    { id: "0", role: "user", author: "User", content: "Question" },
    { id: "1", role: "assistant", author: "Helper", content: "**Ready**" },
  ] });
  assert.match(chat, /role="log" aria-label="Conversation"/);
  assert.match(chat, /data-role="assistant"/);
  assert.match(chat, /data-role="assistant" aria-label="Helper"/);
  assert.match(chat, /data-role="user" aria-label="User"/);
  assert.doesNotMatch(chat, /<header|ui-avatar|<strong>Helper<\/strong>/);
  assert.match(chat, /<strong>Ready<\/strong>/);

  const prompt = props => render(UI.PromptInput, { onChange: () => {}, onSubmit: () => {}, ...props });
  assert.match(prompt({ value: "" }), /rows="2"/);
  const withToolbar = prompt({ value: "Send this", rows: 5, toolbar: "Prompt tools" });
  assert.match(withToolbar, /rows="5"/);
  assert.match(withToolbar, /role="toolbar" aria-label="Prompt actions">Prompt tools<\/div><button[^>]*type="submit"/);
  assert.match(withToolbar, /<button[^>]*aria-label="Send"[^>]*><span[^>]*aria-hidden="true"[^>]*><svg[^>]*class="lucide lucide-send"[^>]*>.*<\/svg><\/span><\/button>/);
  assert.match(prompt({ value: "  " }), /<button[^>]*disabled=""/);
  assert.doesNotMatch(prompt({ value: "Send this" }), /<button[^>]*disabled=""/);
  assert.match(prompt({ value: "Send this", loading: true }), /<button[^>]*disabled=""[^>]*aria-busy="true"/);
});

test("Markdown can show nested links as copyable text without navigation", () => {
  const html = render(UI.Markdown, {
    source: "- [**Documentation**](https://example.com/docs)",
    links: false,
  });
  assert.match(html, /<strong>Documentation<\/strong> \(https:\/\/example\.com\/docs\)/);
  assert.doesNotMatch(html, /<a\b|href=/);
});

test("Markdown renders structured content with semantic tags and safe links", () => {
  const source = [
    "_emphasis_ ~~old~~ `inline` \\*  ", "next line", "", "---", "",
    "> Quoted", "", "3. Ordered", "", "- Unordered", "", "| Heading |", "| --- |", "| Cell |", "",
    "```", "code <tag>", "```", "", "[Docs](/docs) [External](https://example.invalid) [Unsafe](//example.invalid)",
  ].join("\n");
  const html = render(UI.Markdown, { source });
  for (const markup of [
    "<em>emphasis</em>", "<del>old</del>", '<code class="ui-code">inline</code>', "<br/>", "<hr/>",
    "<blockquote><p>Quoted</p></blockquote>", '<ol start="3"><li>Ordered</li></ol>', "<ul><li>Unordered</li></ul>",
    "<th>Heading</th>", "<td>Cell</td>", '<pre class="ui-code"><code>code &lt;tag&gt;</code></pre>',
    'href="/docs"', 'href="https://example.invalid"', '<a class="ui-link">Unsafe</a>',
  ]) assert.ok(html.includes(markup), markup);
});

test("layout primitives preserve semantics and apply spacing, alignment, and overflow", () => {
  const html = render(UI.Theme, { accent: "orange" },
    createElement(UI.Section, { title: "Tools" },
      createElement(UI.Container, { width: "reading" },
        createElement(UI.Row, { gap: "xs", padding: "sm", align: "end", justify: "between", wrap: true, grow: true },
          createElement(UI.Box, { overflow: "hidden" }, "Box"),
          createElement(UI.Stack, null, createElement(UI.Column, null, "Stack")),
          createElement(UI.Grid, { columns: 3 }, "Grid"),
          createElement(UI.ScrollArea, { label: "Tool history" }, "History"),
          createElement(UI.Spacer),
          createElement(UI.Divider, { orientation: "vertical" }),
        ))));
  for (const markup of [
    "--ui-accent:orange", 'data-width="reading"', "--ui-space-xs", "--ui-space-sm", "align-items:flex-end",
    "justify-content:space-between", "flex-wrap:wrap", "flex:1 1 0", "overflow:hidden", "--ui-columns:3",
    'role="region" aria-label="Tool history"', 'role="separator" aria-orientation="vertical"',
    'class="ui-spacer" aria-hidden="true"',
  ]) assert.ok(html.includes(markup), markup);
  const sectionId = html.match(/<section[^>]*aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(sectionId && html.includes(`<h2 id="${sectionId}">Tools</h2>`));
});

test("data and workspace surfaces render their optional content with semantic markup", () => {
  const html = render(UI.Panel, {
    header: createElement(UI.PanelHeader, { title: "Overview", actions: "Actions" }), footer: "Panel footer",
  }, [
    createElement(UI.Inspector, { key: "inspector" }, "Properties"),
    createElement(UI.Toolbar, { key: "toolbar", label: "Edit actions" }, "Tools"),
    createElement(UI.Card, { key: "card", title: "Metrics", actions: "Refresh" },
      createElement(UI.Stat, { label: "Files", value: 2, description: "Found" }),
      createElement(UI.Progress, { label: "Upload", value: 2, max: 5 })),
    createElement(UI.Timeline, { key: "timeline", items: [{ title: "Opened", time: "09:00", description: "Today" }] }),
    createElement(UI.DescriptionList, { key: "definitions", items: [{ term: "Mode", value: "Review" }] }),
    createElement(UI.List, { key: "list", ordered: true }, createElement(UI.ListItem, { end: "Ready" }, "Project")),
    createElement(UI.EmptyState, { key: "empty", title: "No results", description: "Try another query", icon: "search", action: "Reset" }),
    createElement(UI.MarkdownEditor, { key: "editor", value: "**Preview**", onChange() {} }),
    createElement(UI.ActivityBar, { key: "activity" }, "Files"),
    createElement(UI.TitleBar, { key: "title", title: "Workspace" }),
    createElement(UI.StatusBar, { key: "status" }, createElement(UI.CommandButton, { onClick() {} })),
    createElement(UI.NavigationList, { key: "nav", label: "Sections" },
      createElement(UI.NavigationItem, { disabled: true }, "Locked")),
    createElement(UI.Label, { key: "label", htmlFor: "setting" }, "Setting"),
    createElement(UI.Description, { key: "description" }, "Helps configure the workspace"),
    createElement(UI.Badge, { key: "badge", tone: "success" }, "Active"),
  ]);
  for (const markup of [
    "Overview", "Panel footer", "Properties", 'aria-label="Edit actions"', "<dt>Files</dt>", "<dd>2</dd>", "2 / 5",
    "<time>09:00</time>", "<dt>Mode</dt><dd>Review</dd>", "Ready", "Try another query", "Reset",
    'aria-label="Markdown preview"', "<strong>Preview</strong>", 'aria-label="Activity"', "Workspace", "Commands ",
    'role="group" aria-label="Sections"', 'disabled=""><span>Locked</span>', 'for="setting"', 'data-tone="success"',
  ]) assert.ok(html.includes(markup), markup);
});

test("spinner announces its label without an interactive control", () => {
  const html = render(UI.Spinner, { label: "Refreshing results" });
  assert.match(html, /role="status" aria-label="Refreshing results"/);
  assert.doesNotMatch(html, /<button/);
});

test("table renders populated cells under their scoped headers", () => {
  const html = render(UI.Table, {
    label: "Projects",
    columns: [{ id: "title", label: "Title", cell: row => row.title }],
    rows: [{ id: "sample", title: "Sample" }],
    rowKey: row => row.id,
  });
  assert.match(html, /aria-label="Projects"/);
  assert.match(html, /<th scope="col">Title<\/th>/);
  assert.match(html, /<td>Sample<\/td>/);
  assert.doesNotMatch(html, /No rows/);
});
