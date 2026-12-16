# DeskMVC UI

A dark desktop component library for React and TypeScript. It runs in the renderer and works with DeskMVC MVC or another React host. React is a peer dependency, and Marked parses Markdown into tokens that the library renders as React elements.

## Use in an app

Add `@deskmvc/ui` as a workspace dependency. Import the stylesheet once in `app/styles.css`.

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

The CSS rules are scoped to `Theme`. The host owns its document-level margins and window integration. See [the stylesheet](src/styles.css) for token values and component states.

## Stateful components

- Compose `Form`, `FormField`, and labeled controls. Input-family controls and `Textarea` inherit their field label and error associations from `FormField`.
- Provide rows and stable keys to `Table` and `DataGrid`. Give a grid column a `sortValue` to enable sorting and handle selection via `onSelect`.
- Pass `open` and `onOpenChange` to modal dialogs and the command palette. The palette opens with Ctrl/Cmd+K when its shortcut is enabled.
- Use `CodeEditor` for line-numbered plain-text editing. Tab inserts indentation and Shift+Tab moves focus out. `MarkdownEditor` adds a side-by-side preview.
- `Terminal`, `FileExplorer`, and `Chat` consume host data and expose callbacks. The app decides how to execute a command, read or open a file, or send a message. The components work without Electron APIs.
- Use `PromptInput` for a controlled message composer. It starts at two rows by default and expands as text wraps or new lines are added. Set `rows` to change its starting height, and pass actions through `toolbar` to place them beside Send. Enter submits, and Shift+Enter inserts a new line.

## Workbench and checks

Run `pnpm cli example` and select `ui-workbench`. Use the component search, live controls, Properties and Source tabs, or open one of the five complete example layouts. The workbench uses local sample data.

```sh
pnpm --filter @deskmvc/ui run registry
pnpm --filter @deskmvc/ui run test
pnpm --filter @deskmvc/ui-workbench run build
pnpm --filter @deskmvc/ui exec playwright install chromium
pnpm --filter @deskmvc/ui run test:visual
```

The visual suite runs in headless Chromium. Screenshot baselines are platform-specific. Use `--update-snapshots` after reviewing an intentional design change. Read the [AI generation guide](AI.md) before generating application views.
