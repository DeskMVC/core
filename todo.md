Build a complete React and TypeScript UI framework for modern Electron desktop applications.

The visual language should be inspired by VS Code, Paseo and OpenAI's desktop interfaces: understated, compact, sophisticated and highly functional.

The framework is designed primarily for AI-generated applications. Predictability, composability and visual consistency are more important than unlimited customization.

## Core principles

- Dark mode only.
- Desktop-first, with support for resizable windows.
- React and TypeScript.
- Minimal dependencies.
- Strictly typed component interfaces.
- Sensible defaults for every component.
- No application-specific business logic.
- No custom CSS required in application views.
- One canonical way to accomplish each common UI task.
- Components must work together without visual overrides.

## Design system

Create a centralized design system governing:

- Background and surface hierarchy.
- Typography and text hierarchy.
- Spacing and padding.
- Borders and separators.
- Corner radii.
- Icons.
- Interactive states.
- Semantic colors.
- Component density.
- Shadows and overlays.

Use a restrained, neutral dark palette with a configurable primary accent color. Avoid gradients, excessive rounding, decorative shadows and unnecessary visual embellishments.

Establish consistent spacing inside components, including generous vertical spacing above text blocks. Never allow content to appear crowded against container edges.

## Application shell

Provide a complete desktop application shell with composable regions:

- Title bar
- Menu bar
- Activity bar
- Primary sidebar
- Secondary sidebar
- Main workspace
- Tab bar
- Breadcrumbs
- Toolbar
- Bottom panel
- Status bar

All regions should be optional. Sidebars and panels should support resizing, collapsing and visibility controls.

Support multiple workspace layouts, including split panes, editor layouts, dashboards and full-width content.

## Layout primitives

Implement:

- Box
- Stack
- Row
- Column
- Grid
- SplitPane
- ScrollArea
- Container
- Section
- Spacer
- Divider

Layout primitives must handle spacing, alignment, sizing, overflow and distribution consistently.

Use predefined spacing and sizing tokens rather than arbitrary pixel values.

## Components

### Typography and content

- Text
- Heading
- Label
- Description
- Code
- Markdown
- Link
- Icon
- Badge
- Avatar

### Controls

- Button
- IconButton
- ButtonGroup
- Toggle
- Checkbox
- RadioGroup
- Switch
- Select
- Combobox
- Slider
- SegmentedControl

### Forms

- Input
- Textarea
- SearchInput
- NumberInput
- PasswordInput
- DateInput
- FileInput
- Form
- FormField
- FieldGroup
- FieldError

### Navigation

- Sidebar
- NavigationList
- NavigationItem
- TreeView
- Tabs
- Breadcrumbs
- Menu
- DropdownMenu
- ContextMenu
- CommandPalette

### Data presentation

- Table
- DataGrid
- List
- ListItem
- DescriptionList
- Card
- Stat
- Progress
- Timeline
- Pagination
- EmptyState

### Workspace

- Panel
- PanelHeader
- Toolbar
- Inspector
- PropertyEditor
- FileExplorer
- CodeEditor
- Terminal
- LogViewer
- MarkdownEditor
- Chat
- ChatMessage
- PromptInput

### Overlays and feedback

- Dialog
- AlertDialog
- Drawer
- Popover
- Tooltip
- Toast
- Notification
- Alert
- Spinner
- Skeleton
- ProgressBar

## Component architecture

Every component must encapsulate its own styling, spacing, interaction and accessibility.

Use a consistent vocabulary for component properties, including:

- size
- variant
- disabled
- selected
- loading
- align
- gap

Only expose properties that are meaningful to the component.

Prefer composition over large configuration objects. Avoid excessive variants, arbitrary style properties and unnecessary abstraction.

Components must handle long content, empty content, loading states, disabled states, overflow and constrained layouts gracefully.

## Desktop behavior

Support standard desktop application conventions:

- Keyboard navigation.
- Keyboard shortcuts.
- Context menus.
- Focus management.
- Resizable panels.
- Scrollable workspaces.
- Drag-and-drop where appropriate.
- Persistent workspace layout preferences.
- Compact, predictable interaction patterns.

Keep Electron-specific integration separate from the component library.

## AI generation

The framework must be exceptionally easy for AI to generate against.

Provide a machine-readable component registry containing:

- Component names.
- Descriptions.
- Property definitions.
- Allowed values.
- Default values.
- Composition rules.
- Usage examples.

Generate an AI-facing reference document explaining how to construct complete interfaces using the framework.

Application views should consist almost entirely of component composition. Do not require generated views to implement styling, accessibility or standard interaction behavior.

## Component workbench

Build an interactive component workbench using the framework itself.

Include:

- A searchable component explorer.
- Live component previews.
- Interactive property controls.
- Source code examples.
- Design token documentation.
- Component state demonstrations.
- Complete example application layouts.

Create representative application examples for a data management tool, an AI workspace, a settings interface, a file manager and an analytics dashboard.

## Quality and regression prevention

Create automated component tests and visual regression tests.

Test components at different container sizes, with different content lengths and in every supported interactive state.

Verify complete application layouts at multiple window sizes.

Avoid global CSS side effects. Changes to one component must not unintentionally affect unrelated components.

## Deliverables

Deliver a complete, working framework with:

- Component library.
- Design tokens.
- Application shell.
- Layout primitives.
- TypeScript definitions.
- Component registry.
- Interactive workbench.
- Example applications.
- Automated tests.
- Developer documentation.
- AI generation documentation.

Implement the framework, not merely a prototype or a collection of static examples. Every documented component must be functional, reusable and visually consistent.