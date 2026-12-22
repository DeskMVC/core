# @deskmvc/cli

Create and run desktop applications with [DeskMVC](https://deskmvc.com), an MVC framework built on Electron, TypeScript, and React. The CLI scaffolds projects with a working desktop entry point, controller, model, React view, and build configuration.

## Installation

Use Node.js 26 (recommended). The CLI also supports Node.js 22.22.2+ in the 22.x series and 24.15.0+ in the 24.x series.

```sh
npm install --global @deskmvc/cli
deskmvc new my-project
```

Choose the blank starter or an example application from the interactive template picker. The CLI creates the project folder, installs its npm dependencies, builds the renderer, and launches Electron.

Every new project includes the MVC and UI agent skills in `.agents/skills/`. The MVC skill includes the DeskMVC plugin index and a versioned `plugin-catalog.json` for discovering integrations and their versions, peer dependencies, platforms and declared capabilities. A catalog capability of `null` means the plugin has no recorded capability declaration. Tools can import `pluginCatalog()` from `@deskmvc/cli/catalog`.

The first launch may download the Electron binary. See the [quickstart](https://deskmvc.com/docs/quickstart) for a walkthrough.

## Commands

| Command | Description |
| --- | --- |
| `deskmvc new` | Prompts for a template and project name. |
| `deskmvc new my-project` | Creates a project with the supplied name and prompts for a template. |
| `deskmvc new my-project --template blank` | Creates the blank starter without a template prompt. |
| `deskmvc new my-project --template greeting` | Creates a project from the Greeting example. |
| `deskmvc new my-project --out packages` | Creates the project at `packages/my-project`. |
| `deskmvc new my-project --no-install` | Creates project source for a managed toolchain without installing or launching. |
| `deskmvc new my-project --no-launch` | Creates and installs a project without launching Electron. |
| `deskmvc plugins` | Prints the versioned plugin catalog and capability metadata as JSON. |
| `deskmvc --help` | Displays the available commands. |

The executable is also available as `desk-mvc`. Use `-t` as shorthand for `--template` and `-o` for `--out`. The output directory may be absolute or relative, and is created if it does not exist.

When running in a non-interactive terminal, supply the project name. The template defaults to `blank`. Use lowercase letters, numbers, hyphens, and underscores for the name. The destination must be a new folder.

See the [example applications](https://deskmvc.com/examples) for ideas and the [CLI package reference](https://deskmvc.com/docs/cli) for package details.

## Develop your project

After closing the desktop window, run these commands from the generated directory.

```sh
cd my-project
npm run dev
```

Use `npm run build` to type-check and build without opening Electron. If dependency installation was interrupted, run `npm install` in the generated folder first.

The blank starter contains these files.

```text
app.ts
desktop.mjs
package.json
app/
  Layout.tsx
  styles.css
  controllers/
    index/
      index.controller.ts
      index.tsx
  models/
    greeting.ts
```

- Configure your application in `app.ts`.
- Put business logic in models and expose it through controller actions.
- Build screens using React and the DeskMVC UI components.

Read the [application configuration guide](https://deskmvc.com/docs/application-configuration), [MVC core concepts](https://deskmvc.com/docs/core-concepts), and [UI library guide](https://deskmvc.com/docs/ui-library).

## Run examples from the source repository

In a DeskMVC Core checkout with workspace dependencies installed, run `pnpm cli example` to select and launch an example. The picker remembers the last selection. Installed CLI users can create their own copy of a bundled example through `deskmvc new --template <name> <project-name>`.

## License

MIT · [DeskMVC documentation](https://deskmvc.com/docs) · [Source code](https://github.com/DeskMVC/core)
