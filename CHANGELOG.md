# DeskMVC changelog

## 0.18.0

DeskMVC 0.18 expands the framework for managed desktop applications, application builders, and application packaging and testing workflows. It introduces native desktop controls, real-time application events, a richer Markdown editor, flexible workspace layouts, and additional public plugins used by Studio applications.

### Managed desktop applications

- A host such as DeskMVC Studio can launch an independent Electron application with an explicit workspace, application identity, runtime, and permissions. Opening the same workspace again reuses its running application.
- Hosts can wait until the application has loaded its first visible view, receive standard output and error messages, request a graceful shutdown, and observe process exit. Startup failures include recent diagnostic output.
- Managed apps have their own writable workspace, Electron user data, and temporary files. On macOS, the bundled OS-level isolation policy keeps application source and dependencies read-only, restricts filesystem access, and lets the host explicitly permit networking and native executables. Other platforms require a host-provided isolation adapter.
- Managed applications can save workspace files and SQLite databases, including database journal files, under the writable data root. Standalone applications retain their project-relative storage behavior.
- Secrets use a stable managed application identity so credentials remain available across application relaunches. Plugins use the same active secret context as the controller, including when framework packages are linked from different locations.

### Native desktop experience

- Applications can configure their window title, icon, starting dimensions, minimum dimensions, system/light/dark theme, and quit-on-close behavior using the typed desktop configuration.
- Set native About information and application menus, including menu commands that invoke actions in the focused React view.
- Views can enable or disable declared commands as their state changes. Native menus reflect the state of the currently focused window.
- Application lifecycle callbacks support startup, system suspend, resume, and asynchronous shutdown, allowing apps to initialize services, refresh state, and finish saving work before quitting.
- Configured external links open in the system browser. Managed applications restrict unapproved navigation and new renderer windows.

### Live application events and logs

- Controllers and main-process services can publish named event channels to subscribed application windows. Views receive an initial model snapshot followed by live updates without repeatedly requesting controller data.
- Each update has an increasing cursor, and reconnecting views receive a fresh snapshot. Hosts can authorize access to a channel for individual application windows.
- A reusable log channel keeps bounded log history and streams new entries. React applications can subscribe through `useLogEntries` and display the results with the existing LogViewer component.

### UI components and desktop layouts

- MarkdownEditor now includes a configurable title and a compact formatting toolbar for headings, bold, italic, bullet lists, numbered lists, checklists, blockquotes, inline code, and links. Formatting applies to the current selection or selected lines.
- Three icon controls switch between source-only, resizable split, and rendered preview modes. The editor starts in split mode, preserves the source when switching views, and supports read-only editing and configurable height. Task lists display checkbox state in Markdown previews.
- Applications can control the desktop shell's pane sizes and visibility, provide initial layout preferences, and save or restore layouts through a custom persistence adapter. This supports workspace-specific layout preferences alongside the existing local storage option.
- Split panes support pixel and percentage sizing, configurable minimum and maximum sizes, sizing from either edge, and collapsing either pane. Pointer and keyboard resizing work with the configured bounds.
- Scrollable panels support a sticky header for keeping toolbars and controls visible as content scrolls.
- Navigation items support independent adjacent actions. Dropdown menu triggers can show an icon together with a text label.
- Theme accents support a configurable foreground color, with automatic contrasting foreground selection in browsers that support it.

### Project creation and plugin discovery

- Create project source without downloading dependencies or launching Electron with `deskmvc new <name> --no-install`. Use `--no-launch` to install the project and defer its first launch.
- The new `deskmvc plugins` command and CLI catalog API expose a versioned directory of available plugins, framework versions, peer dependencies, supported platforms, toolchain requirements, and declared capabilities.
- Generated projects include the versioned plugin catalog with their DeskMVC agent skills, giving application builders and coding agents an up-to-date reference for reusable integrations.
- Plugins can declare when they require networking, native executables, or writable storage, giving managed hosts information to establish application permissions. Capability declarations are available for integrations including AI providers, browser automation, FFmpeg, process execution, and workspace storage.

### Build, testing, and application distribution

- The standard build supports the application's installed TypeScript 6 or 7 compiler, including native TypeScript distributions. Applications can use the Core loader to import installed or linked DeskMVC TypeScript packages from custom Electron entry points.
- React and React DOM resolve against the application's own installed dependencies, supporting both linked development projects and independently installed applications.
- Managed hosts can discover exact installed package versions, provision project dependencies from a shared toolchain, and export standalone application source with versioned dependencies suitable for an independent install.
- Electron runtime copying preserves the framework's relative links and validates that they remain within the distribution. Hosts can resolve the independent Electron executable and retain the compiler and testing tools required by packaged application builders.
- Electron Forge configuration helpers support macOS DMG and ZIP distribution and Windows Squirrel installers. Host-mode packaging retains an additional independent Electron runtime for launching managed applications. Build installers on their target platform with architecture-compatible native dependencies.
- Controller tests can dispatch normal application routes and inspect every response through the production dispatcher. Temporary workspace fixtures and a renderer test bridge support testing models and views without launching Electron.
- Reusable Vitest and Playwright configuration helpers simplify React view tests and stable browser-based visual regression testing.

### Codex agent workflows

- Long-running Codex CLI tasks stream progress without retaining the entire event history in memory, allowing applications to show ongoing agent activity throughout a build or review.
- Applications can cancel a task and stop its CLI process group on Unix systems. Timeouts and process failures are reported with categorized errors that distinguish cancellation, interruption, authentication, transport, missing executables, output limits, and invalid structured results.
- Structured final results and individual event sizes are bounded so orchestrators can handle long-running jobs reliably. Categorized failures help applications decide when to ask for authentication or retry unfinished work.

### Newly public plugins

These six plugins are now listed as public after reviewing their use in Studio projects, including the Inventory Manager, Media Manager, cookbook, and recipe book applications.

| Plugin | Application capability |
| --- | --- |
| Image (`@deskmvc/image`) | Inspect and transform images for media libraries and image workflows. |
| JSON Schema (`@deskmvc/json-schema`) | Validate structured application data against JSON Schema. |
| Local Search (`@deskmvc/local-search`) | Build fast local full-text search for records, inventories, and collections. |
| Markdown (`@deskmvc/markdown`) | Process Markdown and render it in React applications. |
| Math (`@deskmvc/math`) | Perform arithmetic, rounding, and unit conversions. |
| Structured Data (`@deskmvc/structured-data`) | Read and write YAML, TOML, and INI configuration data. |

### Upgrading to 0.18

- Upgrade DeskMVC framework, CLI, UI, state, agent, and plugin dependencies together to the 0.18 release line. New starter projects and bundled example templates use 0.18.0.
- Existing applications can continue using the standard controller and React view APIs. Applications adopting managed hosting should use the host-provided workspace and permission configuration for persistent files, native tools, and network access.
- See the [MVC documentation](packages/mvc/README.md), [UI documentation](packages/ui/README.md), and [CLI documentation](packages/cli/README.md) for usage examples of the new capabilities.
