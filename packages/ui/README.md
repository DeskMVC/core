# @deskmvc/ui

A dark desktop component library for React and TypeScript, part of [DeskMVC](https://deskmvc.com). It runs in the renderer and works with DeskMVC MVC or another React host. React is a peer dependency, and Marked parses Markdown into tokens that the library renders as React elements.

## Installation

```sh
npm install @deskmvc/ui react@19 react-dom@19
```

The library ships TypeScript and TSX source. Use a bundler that transpiles dependencies, such as the Vite configuration supplied by DeskMVC.

See the [UI library guide](https://deskmvc.com/docs/ui-library) and [component reference](https://deskmvc.com/docs/components).

## Use in an app

Import the stylesheet once in `app/styles.css` or your React host's entry stylesheet.

```css
@import "@deskmvc/ui/styles.css";
```

Wrap each top-level view in `Theme`. Use `ApplicationShell` for a full-window view or compose the primitives directly inside `Theme` for smaller views.

```tsx
import {
  ApplicationShell, Card, Container, Heading, Sidebar, NavigationItem,
  Stack, StatusBar, Text, Theme, TitleBar,
} from "@deskmvc/ui";

export default function Projects() {
  return (
    <Theme>
      <ApplicationShell
        layoutKey="projects"
        titleBar={<TitleBar title="Projects" />}
        primarySidebar={<Sidebar title="Browse"><NavigationItem selected>Active</NavigationItem></Sidebar>}
        statusBar={<StatusBar>Ready</StatusBar>}
      >
        <Container>
          <Stack gap="lg">
            <Heading level={1}>Active projects</Heading>
            <Card title="Desktop"><Text>In review</Text></Card>
          </Stack>
        </Container>
      </ApplicationShell>
    </Theme>
  );
}
```

Each shell region is optional. Add a `layoutKey` to persist pane sizes and visibility in local storage. Use the status controls to hide or reveal panes and drag their separators to resize. Focus a separator and use the arrow keys for fine adjustments, Shift+arrow for larger adjustments, and Home or End for the extents.

See [Application Shells](https://deskmvc.com/docs/application-shells) and [Layout and Composition](https://deskmvc.com/docs/layout-and-composition) for complete layouts.

## Component library

| Category | Example components |
| --- | --- |
| Layout | `Stack`, `Row`, `Grid`, `Container`, `SplitPane` |
| Navigation | `Sidebar`, `Tabs`, `TreeView`, `CommandPalette`, `MenuBar` |
| Controls | `Button`, `Input`, `Select`, `Checkbox`, `FormField` |
| Data | `Table`, `DataGrid`, `Card`, `Stat`, `EmptyState` |
| Workspace | `Panel`, `CollapsibleSection`, `FileExplorer`, `CodeEditor`, `MarkdownEditor`, `Chat`, `PromptInput` |
| Feedback | `Dialog`, `AlertDialog`, `Toast`, `Spinner`, `ProgressBar` |

Browse the [React component reference](https://deskmvc.com/docs/components) for props and examples.

## Icons

Use `DynamicIcon` to render any icon in the installed [Lucide catalog](https://lucide.dev/icons/). Pass its kebab-case name, including values loaded from application data. The component loads the SVG on demand and displays a question-mark icon for unknown names.

```tsx
import { DynamicIcon, Icon, IconButton } from "@deskmvc/ui";

<DynamicIcon name="rocket" size="lg" label="Launch" />
<DynamicIcon name="calendar-days" />
<Icon name="folder-open" />
<IconButton icon="cloud-download" label="Download" />
```

`Icon` and components such as `IconButton` also accept Lucide names and preserve familiar DeskMVC aliases such as `add`, `close`, and `trash`. Use `DynamicIcon` when you want the exact Lucide name, including names that overlap with DeskMVC aliases.

Icons inherit the current text color and support `sm`, `md`, and `lg` sizes. Use a label for icon-only buttons.

See the [Icon component reference](https://deskmvc.com/docs/components/icon).

## Design tokens

| Category | Default |
| --- | --- |
| Surfaces | `--ui-bg` #141619, `--ui-surface` #1a1d21, `--ui-raised` #22262c, `--ui-hover` #292e36 |
| Text and border | `--ui-text` #e6eaf0, `--ui-muted` #a7b0bf, `--ui-border` #373e48 |
| Accent | `--ui-accent` #8bb8ff. Set `Theme accent="#9ad1b7"` to change it. |
| Semantic colors | `--ui-success` #81c7a3, `--ui-warning` #efc27b, `--ui-danger` #f1959e |
| Spacing | `none`, `xs`, `sm`, `md`, `lg`, and `xl` correspond to 0, 4, 8, 12, 20, and 32 px. |
| Density and typography | Controls have `sm`, `md`, and `lg` sizes. Text uses system sans-serif and code uses system monospace. |
| Corners and overlays | 3 px and 5 px radii. Dialogs and floating menus use a shared overlay shadow. |

The CSS rules are scoped to `Theme`. The host owns its document-level margins and window integration. See [Themes and Design Tokens](https://deskmvc.com/docs/themes-and-design-tokens) for customization.

## Stateful components

- Compose `Form`, `FormField`, and labeled controls. Input-family controls and `Textarea` inherit their field label and error associations from `FormField`.
- Provide rows and stable keys to `Table` and `DataGrid`. Give a grid column a `sortValue` to enable sorting and handle selection via `onSelect`.
- Use `TreeView` with stable node IDs. Label clicks call `onLabelClick(id)` and chevron clicks call `onHandleClick(id)` while expanding or collapsing the branch. Both call `onSelect(id)`.
- Use `CollapsibleSection` to group sidebar or panel content under a clickable heading and chevron. Pass `actions` for independent header controls, `defaultOpen` for initially collapsed or expanded content, or `open` and `onOpenChange` for controlled state. Collapsing preserves mounted content.
- Pass `open` and `onOpenChange` to modal dialogs and the command palette. The palette opens with Ctrl/Cmd+K when its shortcut is enabled.
- Use `CodeEditor` for line-numbered plain-text editing. Tab inserts indentation and Shift+Tab moves focus out. `MarkdownEditor` includes a title, Markdown formatting toolbar, and code, split, and preview views. Pass `title`, `readOnly`, or `height` to customize it.
- `Terminal`, `FileExplorer`, and `Chat` consume host data and expose callbacks. The app decides how to execute a command, read or open a file, or send a message. The components work without Electron APIs.
- Use `PromptInput` for a controlled message composer. It starts at two rows by default and expands as text wraps or new lines are added. Set `rows` to change its starting height, and pass actions through `toolbar` to place them beside Send. Enter submits, and Shift+Enter inserts a new line.

See [Forms and Controls](https://deskmvc.com/docs/forms-and-controls) and [Interactive Views](https://deskmvc.com/docs/interactive-views).

## Component registry

The package includes a machine-readable `registry.json` file, exported as `@deskmvc/ui/registry`, with component prop types, defaults, and composition guidance. Use it when building or generating views. See the [registry guide](https://deskmvc.com/docs/component-registry) and [Developing with AI](https://deskmvc.com/docs/developing-with-ai).

## Workbench and checks

In a DeskMVC Core checkout with dependencies installed, run `pnpm cli example` and select `ui-workbench`. For an installed CLI, use `deskmvc new my-workbench --template ui-workbench`. Use the component search, live controls, Properties and Source tabs, or open one of the five complete example layouts. The workbench uses local sample data.

```sh
pnpm --filter @deskmvc/ui run registry
pnpm --filter @deskmvc/ui run test
pnpm --filter @deskmvc/ui-workbench run build
pnpm --filter @deskmvc/ui exec playwright install chromium
pnpm --filter @deskmvc/ui run test:visual
```

The visual suite runs in headless Chromium. Screenshot baselines are platform-specific. Use `--update-snapshots` after reviewing an intentional design change. Read the [AI generation guide](https://github.com/DeskMVC/core/blob/main/packages/ui/AI.md) before generating application views.

## License

MIT · [DeskMVC documentation](https://deskmvc.com/docs) · [Source code](https://github.com/DeskMVC/core)

### Controlled desktop layouts

Pass `layout` and `onLayoutChange` to `ApplicationShell` to own sidebar and bottom-panel visibility and sizes in your app. Use `defaultLayout` for an uncontrolled initial value, or a `persistence` adapter with `load()` and `save(layout)` for workspace-specific storage. Existing `layoutKey` local-storage persistence remains available. SplitPane accepts `unit="px"` or `"percent"`, `min`, `max`, and `collapsed="first"` or `"second"`. Its `value` and `onResize` support controlled resizing and keyboard operation.

Use `NavigationItem` with `actions` to place independent controls beside a selectable label. Use `DropdownMenu` with `icon` and `showLabel` to render a labeled icon trigger. Pass `header` to `ScrollArea` for a sticky toolbar in an independently scrolling panel.

`ApplicationShell.paneSizing` can configure each primary, secondary or bottom pane independently. For pixel sizing on the trailing pane, pass `sizedPane: "second"`. Theme accents can also supply the `--ui-accent-foreground` CSS token. Browsers supporting `contrast-color()` select a contrasting foreground automatically.
