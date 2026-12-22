# DeskMVC

DeskMVC is a minimal MVC framework for desktop applications built with Electron, TypeScript, and React.

Controllers and models run in Electron’s main process. React views run in the renderer and receive controller responses over IPC.

## Release notes

See the [changelog](CHANGELOG.md) for new features and upgrade information.

## Create an app

Use Node.js 26 and install the public CLI from npm.

```sh
npm install --global @deskmvc/cli
deskmvc new my-project
```

`deskmvc new` welcomes you and opens a template picker. Press Enter to use the blank starter, or choose an example app. Omit the project name to enter it at the prompt. After creating the project, the CLI runs `npm install` and then `npm run dev` inside the new folder.

In a repository checkout, the picker discovers runnable apps in `examples/` each time it opens. An installed CLI uses the examples bundled with its release. Run `npm install --global @deskmvc/cli@latest` to update the CLI and its bundled examples.

Use `deskmvc new my-project --template greeting` to skip the picker. In a non-interactive terminal, supply a project name. The blank template is used by default. The command stops if the destination already exists. Use `npm run build` to type-check and build the renderer without opening Electron.

Use `deskmvc new my-project --out packages` to create a project in `packages/my-project`. The output directory can be absolute or relative.

## Publish to npm

Enable [two-factor authentication](https://docs.npmjs.com/configuring-two-factor-authentication/) on an npm account with publishing access to the `@deskmvc` organization. Sign in and run the release script from the repository root.

```sh
npm login --auth-type=web --registry=https://registry.npmjs.org
npm run publish
```

The prompt defaults to the next minor version above the highest package version. The script sets the package versions and the starter's DeskMVC dependencies, packs the workspace packages, and publishes them publicly in dependency order. To resume an interrupted release, enter the same version again. The script skips tarballs that already match npm.

Use `node scripts/publish.mjs --dry-run` to pack and verify the current versions without publishing. This release includes the library, CLI, and plugin packages under `packages/`. The workspace root and standalone example apps are private.

## GitHub Packages

DeskMVC packages are published to the [DeskMVC organization on GitHub](https://github.com/orgs/DeskMVC/packages). To install them in another project, add this to the project's `.npmrc`:

```ini
@deskmvc:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Set `NODE_AUTH_TOKEN` to a GitHub personal access token (classic) with `read:packages`, then run `pnpm add @deskmvc/mvc`. In GitHub Actions, workflows with package access can use their `GITHUB_TOKEN` with `packages: read`. The framework packages ship TypeScript source and require a toolchain that transpiles it from dependencies.

To publish, run **Publish to GitHub Packages** from the repository's Actions tab once the workflow is on the default branch. It runs the unit tests and builds the examples before publishing the framework packages. After the first publish, open each package's settings and change its visibility to **Public**. For later releases, bump the versions of the packages you want to publish and run the workflow again.

## Unit tests

From the repository root, use Node.js 26 and run `pnpm install --frozen-lockfile`, then `pnpm test`. Run `pnpm test:coverage` to measure package source and the MVC launch and build entry points, including files the tests never load. CI enforces minimums of 99% lines, 94% branches, and 98% functions.

The unit tests use jsdom for UI interactions, temporary directories for filesystem and SQLite checks, and test doubles for Electron and external services. Run the separate browser snapshot suite with `pnpm --filter @deskmvc/ui test:visual`.

## Examples

Run `pnpm install` from the repository root, then run `pnpm cli example` and choose an example. The picker remembers your last selection so you can press Enter to reopen it. You can also run `pnpm dev` inside its folder. For a terminal-only build check, run `pnpm --filter './examples/*' run build`.

| Example | What it demonstrates |
| --- | --- |
| [Greeting](examples/greeting) | A model returns a greeting, a controller sends it, and a React view renders it. |
| [Notes Workspace](examples/notes-workspace) | A Markdown editor loads files from `data/notes/` and saves them through a JSON action. |
| [Todo DB SQLite](examples/todo-db-sqlite) | A controller and model manage tasks in `data/todo-db.sqlite`. |
| [Codex Kanban](examples/codex-kanban) | Codex develops cards, writes test scripts, and takes chat requests on a Workspace-backed board. |
| [Blog](examples/blog) | Home, Posts, and Archives use separate controllers and share Markdown files in `workspace/posts/`. |
| [UI Workbench](examples/ui-workbench) | Live previews of the UI components, design tokens, and five desktop layouts. |
| [Chart Gallery](examples/chart-gallery) | Line, bar, doughnut, and pie charts with an interactive weekly range. |
| [Simple Video Editor](examples/simple-video-editor) | Non-destructive video editing, timeline narration, and MP4 export using FFmpeg, Workspace, and OpenAI. |
| [AI Author](examples/ai-author) | Project-based writing with author settings, AI-generated outlines and drafts, Markdown publishing, and project chat. |
| [OpenAI Chat](examples/openai-chat) | A chat app that uses the OpenAI plugin and saves threads in SQLite. |
| [Layouts](examples/layouts) | A full admin shell with a controller-specific Settings layout and workspace-backed preferences. |

## UI framework

[`@deskmvc/ui`](packages/ui/README.md) provides the dark theme, desktop shell, components, and layout primitives used by all examples. Use the [component registry](packages/ui/registry.json) and [AI generation guide](packages/ui/AI.md) when composing views.

## App structure

An example starts with `app.ts` for window options and package settings. Application code and optional styles live under `app/`.

```text
app.ts
app/
  controllers/
    index/
      index.controller.ts
      index.tsx
  models/
  Layout.tsx  # optional
  styles.css
```

The [shared Electron launcher](packages/mvc/desktop.ts) reads `app.ts`, discovers controllers, registers IPC, and opens the built renderer. The [shared renderer](packages/mvc/renderer.ts) discovers views and includes `app/styles.css` when present. [Vite](packages/mvc/vite.config.ts) builds the shared [HTML shell](packages/mvc/index.html) into each app’s `dist/index.html`, and the framework supplies the [TypeScript settings](packages/mvc/tsconfig.json).

Set `window.title` in `app.ts` to customize the title. Notes Workspace also sets `window.confirmUnsavedChanges` so Electron prompts when a view blocks closing via `beforeunload`.

### Secrets

Call `getSecret` from a desktop controller action or a model it calls:

```ts
import { getSecret } from "@deskmvc/mvc/secrets";

const token = await getSecret("api-token");
```

DeskMVC reads the secret from macOS Keychain, Windows Credential Manager, or a Linux Secret Service keyring. For a missing secret, it opens a masked prompt and resumes the action after saving. Closing or cancelling the prompt rejects with `SecretCancelledError`, which is exported from the same module. Use the value in main-process code and keep it out of view props, JSON responses, and logs.

By default, development apps use a keychain namespace tied to the checkout path and packaged apps use their Electron user-data path. Select **Global (use in all DeskMVC apps)** in the secret prompt to store the value in a shared keychain namespace. A global secret takes precedence over app-specific secrets with the same name, across development and packaged apps under the same OS user account. Linux requires a running Secret Service provider.

## Package settings

Declare overrides for the packages a project uses under `settings` in `app.ts`. Models read those overrides when opening storage. Paths beginning with `:project/` resolve from the project folder.

| Plugin | Default | Example override |
| --- | --- | --- |
| [Workspace](packages/plugins/workspace/src/settings.ts) | `:project/workspace` | Notes sets `settings.workspace.rootPath` to `:project/data`. |
| [SQLite](packages/plugins/db-sqlite/README.md) | `db.sqlite` inside the workspace | Todo sets `settings["db-sqlite"].filePath` to `:project/data/todo-db.sqlite`. |

Keep saved values separate from their definitions. Store secret values in the OS keychain.

### Database connections

Install the plugin for your database and call its `connect` function from a main-process model. Each plugin returns the driver's native pool, client, or connection after startup succeeds. Reuse it across requests and close it when the application shuts down.

| Database | Package | Connection input | Close |
| --- | --- | --- | --- |
| MySQL | `@deskmvc/db-mysql` | URI or `mysql2` pool options | `pool.end()` |
| MariaDB | `@deskmvc/db-mariadb` | URI or MariaDB Connector/Node.js pool config | `pool.end()` |
| PostgreSQL | `@deskmvc/db-postgres` | URI or `pg` pool config | `pool.end()` |
| MongoDB | `@deskmvc/db-mongodb` | URI and optional `MongoClientOptions` | `client.close()` |
| SQL Server | `@deskmvc/db-sqlserver` | Connection string or `mssql` config | `pool.close()` |
| Redis | `@deskmvc/db-redis` | URI or `ioredis` options | `client.quit()` |
| Valkey | `@deskmvc/db-valkey` | URI or `iovalkey` options | `client.quit()` |
| DuckDB | `@deskmvc/db-duckdb` | Optional file path and DuckDB options. Defaults to an in-memory database. | `connection.closeSync()` |
| Oracle Database | `@deskmvc/db-oracle` | `oracledb` pool attributes, including an Oracle connection string | `pool.close()` |

```ts
import { connect } from "@deskmvc/db-postgres";
import { getSecret } from "@deskmvc/mvc/secrets";

export async function openCustomerDatabase() {
  const pool = await connect(await getSecret("postgres-url"));
  pool.on("error", () => console.error("PostgreSQL pool error"));
  return pool;
}
```

Call `getSecret` from a desktop controller action or its model to read the database connection details from the system keychain. Use driver parameters for SQL values. PostgreSQL and SQL Server pools emit `error` events, so attach an application error listener when keeping a pool open.

### Firebase

Use `@deskmvc/firebase-web` in a desktop app with the Firebase web app configuration. It uses the Firebase JavaScript SDK for Authentication, Firestore, and Realtime Database. Database access is governed by Firebase Security Rules. The SDK supports Node.js and browser environments, with limitations such as popup and redirect authentication being unavailable in the main process.

```ts
import { connect, firestore } from "@deskmvc/firebase-web";

const firebase = connect(firebaseConfig);
const profile = await firestore.getDoc(firestore.doc(firebase.firestore, "profiles", userId));
```

Use `@deskmvc/firebase-admin` in a trusted Node.js backend. It uses the Firebase Admin SDK with Application Default Credentials or an explicitly supplied credential. Keep Admin credentials on the backend and call that backend from the desktop app.

```ts
import { applicationDefault, connect } from "@deskmvc/firebase-admin";

const firebase = connect({ credential: applicationDefault() });
const user = await firebase.auth.getUser(userId);
```

Both packages initialize services on first access. Initialization configures the SDK locally. The first service operation verifies connectivity and permissions. Call `await firebase.close()` when the app instance is no longer needed. Configure `databaseURL` to use Realtime Database.

### GitHub

Use `@deskmvc/github` from a main-process model to read a GitHub repository's commit history, pull requests, and issues. Pass the owner and repository to `connect`. The first request looks up the GitHub token in the system keychain and prompts if it is missing. See the [GitHub plugin documentation](packages/plugins/github/README.md) for setup and pagination.

### React Charts

Use `@deskmvc/ui-charts` in your React renderer for responsive Chart.js components. See the [charts plugin documentation](packages/plugins/ui-charts/README.md) for typed data, theme defaults, and accessibility examples.

### OpenAI

Use `@deskmvc/openai` in a main-process model for typed text generation and embeddings. See the [OpenAI plugin documentation](packages/plugins/openai/README.md) for keychain setup, controller integration, and credential handling in distributed apps.

## Models

Models handle application data and business logic. They return results that any caller can use. Models can access resources directly through packages such as `@deskmvc/workspace`.

In Greeting, `createGreeting()` in `app/models/greeting.ts` returns a string. The controller puts that string in the view's `message` prop.

## Controllers

Each controller is a default-exported class in a `<name>.controller.ts` file. Methods ending in `Action` handle routes. For example, `reportAction` on the index controller handles `/index/report`. The initial route `/` calls `indexAction` on the index controller. The shared Electron launcher discovers controllers in `app/controllers/<name>/<name>.controller.ts` at startup.

Actions receive `req` and `res`. The request contains `req.params` for query values and `req.body` for data supplied by the caller. Use `res.send(props)` to update a view. An action may send props repeatedly to stream updates.

API actions use `res.json(data)` to return a single JSON response. A view can call an API action with `requestJson(path, body)`. In Notes, the editor calls `requestJson("/index/save", { id, markdown })` and receives the saved note.

## Views

Each view is a default-exported React component in the same folder as its controller. DeskMVC pairs `indexAction` with `index.tsx` and `reportAction` with `report.tsx`. Views receive action data as props. Use local React state for interactions such as editing a form.

The shared renderer discovers views recursively in `app/controllers/`. Controller folders may be nested, so `app/controllers/screens/settings/settings.controller.ts` and its `index.tsx` resolve to `/screens/settings`. Actions in that controller use paths such as `/screens/settings/save`. An exact controller path takes precedence over a matching parent action. Group JSON-only controllers under `app/controllers/api/` when useful. Call `navigate(path)` to change screens. Navigation is held in memory, and `mountApp` starts at `/`.

To wrap views in a layout, default-export a React component that renders its `children` from a `Layout.tsx` file. For `/posts/edit`, the renderer looks in this order:

1. `app/controllers/posts/Layout.tsx`
2. `app/controllers/Layout.tsx`
3. `app/Layout.tsx`

For nested controllers, the renderer checks the controller's own layout and then each ancestor folder up to `app/controllers/`, followed by `app/Layout.tsx`. For example, `/screens/settings` inherits `app/controllers/screens/Layout.tsx` when it has no layout of its own. The renderer uses the first match and keeps it mounted while navigating between pages that share it. [Greeting](examples/greeting/app/Layout.tsx) uses an app-level layout to provide a theme and application shell.

## Agent skills

- [DeskMVC examples](.agents/skills/desk-mvc-examples/SKILL.md) covers startup, controller actions, IPC, navigation, and views.
- [DeskMVC storage](.agents/skills/desk-mvc-storage/SKILL.md) covers workspace paths, Markdown files, and SQLite persistence.

## Agents

Agents perform jobs using instructions, context, tools, and executable logic.

## Tools

Tools are reusable utility functions available throughout the application.
