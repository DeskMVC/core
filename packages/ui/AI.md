# Generate views with DeskMVC UI

Read [registry.json](registry.json) before choosing components. The same file is exported as `@deskmvc/ui/registry`. Each entry includes the component's TypeScript property types, required fields, literal values, defaults where declared, a composition rule, and the workbench preview expression. Expressions using `p` receive the controlled inputs defined in [previews.tsx](../../examples/ui-workbench/app/views/previews.tsx).

## Compose a screen

1. Import the UI stylesheet once at the application level. Return a `Theme` from the top-level view.
2. Use `ApplicationShell` for a desktop workspace. Give it only the regions the feature uses. Compose `TitleBar`, `MenuBar`, `ActivityBar`, `Sidebar`, `Tabs`, `Breadcrumbs`, `Toolbar`, `Panel`, and `StatusBar` into their matching slots.
3. Place page content in `Container`, and compose `Stack`, `Row`, or `Grid` using spacing tokens. Use `SplitPane` when both regions need independent scrolling and resizing.
4. Use `Heading`, `Text`, `Description`, and `Badge` for hierarchy and status. Put actions alongside the content they affect. Give each icon action an accessible label.
5. Use `FormField` for visible labels and validation. Connect controlled values and callbacks to view state. Display bounded, locally actionable feedback close to its control.
6. Supply controller data as props. Keep network requests, files, persistence, and command execution in the host. Use `requestJson` for DeskMVC API actions.

## Pick components by task

| Task | Composition |
| --- | --- |
| Browse and select records | `SearchInput` + `DataGrid` + `Inspector` |
| Edit settings | `Form` + `FieldGroup` + `FormField` + an appropriate input |
| Browse and edit files | `SplitPane` + `FileExplorer` + `CodeEditor` |
| Show an AI conversation | `Chat` + `PromptInput`, with host-owned messages and loading state |
| Compare metrics | `Grid` + `Card` + `Stat` and `Progress` |
| Confirm a destructive action | `AlertDialog` with a specific confirmation label |

Use the [workbench layouts](../../examples/ui-workbench/app/views/layouts.tsx) as examples of complete compositions. Use the component defaults and spacing tokens in generated views. Adjust the shared library when the same behavior or style is needed across apps.
