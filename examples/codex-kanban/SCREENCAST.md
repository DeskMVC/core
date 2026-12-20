# Screencast — Building with Codex Kanban and DeskMVC

**Target length:** 10–12 minutes, excluding time spent waiting for live agent responses.

**Audience:** Developers interested in building desktop applications with DeskMVC, using Codex to implement features, and integrating reusable plugins.

**Recording format:** Alternate between the running desktop app, the Task List browser window, and an editor showing the example's source. Use the spoken passages as narration and the action lists as recording cues.

## Before recording

- Open the repository in your editor with `examples/codex-kanban/` visible in the file explorer.
- Install the workspace dependencies and make sure the Codex CLI is authenticated and available on your PATH. Have a working Playwright Chromium installation for page captures.
- Launch the example from the repository root.

  ```sh
  pnpm install --frozen-lockfile
  pnpm --filter @deskmvc/codex-kanban dev
  ```

- Select `demo-tasks`. The initial Task List app has two sample tasks and five seeded backlog issues. For a fresh recording, use Reset example only after confirming that the selected demo project can be reset. Reset replaces its source and clears its board, chat, feature, and skill changes.
- Have the desktop app and browser comfortably sized for recording. In the app, open Servers and check that App starts correctly, its log shows the intended source directory, and its generated localhost link opens the Task List page.
- Rehearse implementation of the first issue, **Mark tasks complete**, and the subsequent Testing checklist. Agent run times and generated responses vary. Record the initial starter state and a completed Testing card as separate takes if needed.

## 1. Introduce the application (0:00–0:45)

**On screen** — Show the Workflow page with the project selector, four columns, chat panel, and transport controls visible.

**Narration**

> This is Codex Kanban, an example desktop app built with DeskMVC. It uses a Kanban board to coordinate a coding agent and a developer's review of the resulting work.
>
> We've got Backlog, Dev, Testing, and Done. Each card represents a change to a real application. Codex can implement an issue, report its progress, and prepare a testing checklist. I can review the result, give feedback, or send the issue back for another implementation pass.
>
> I'll show the application developing a small React Task List project, then walk through the MVC structure and the plugins that make it possible.

## 2. Show the project and its running server (0:45–1:45)

**On screen**

1. Point out the selected `demo-tasks` project and the five initial issues.
2. Click the **Servers** control at the bottom left. Start **App** if it is stopped.
3. Expand **Logs** and point to the working directory and actual assigned localhost port.
4. Open the server URL to show the starting Task List app. Add a temporary task and refresh to illustrate the starter's available behavior if the demo is fresh.
5. Return to Codex Kanban and click **Back**.

**Narration**

> Every project has its own source directory, board, conversation history, settings, and development servers. The demo project starts with a small React application that we are going to improve.
>
> This server screen uses DeskMVC's development server plugins. It can start, stop, and restart the configured application. The terminal output shows the actual working directory and assigned port, so I can see exactly which project is running.
>
> Ports are allocated automatically by default. The link always uses the active port for this server, and the footer gives me a live count of running servers.

## 3. Plan work and add a feature (1:45–2:45)

**On screen**

1. Open **Planner**.
2. Enter the following feature request and click **Generate issues**.

   ```text
   Let users rename an existing task. Provide a way to save or cancel the rename, and reject blank task names. Keep the existing Task List styling. Break this feature into small issues with any necessary prerequisites.
   ```

3. Show the generated title, individual issue drafts, and any dependencies that Codex identifies.
4. Click **Add all to Backlog** and switch to **Workflow**. Locate the new cards.

**Narration**

> The Planner is where I can describe a feature in natural language. Codex proposes implementation issues and identifies dependencies. I can review each draft and choose which ones belong on the board.
>
> Once I add a draft, it is linked to its actual backlog card. The Planner keeps following that card as it moves through the workflow. A dependent issue can begin once its prerequisite has reached Testing or Done.

**Recording note** — The exact plan is generated live. Describe the drafts and dependencies that appear on screen. Trim the wait before the response if necessary.

## 4. Watch Codex implement an issue (2:45–4:15)

**On screen**

1. Open the initial **Mark tasks complete** issue (`KB-1`) and show its acceptance criteria. Close the editor.
2. Click **Play**. Point to the eligible issues promoted into Dev, the Developing indicator, and the queued cards.
3. Open the active issue's chat tab. Expand a command or file-change entry to show its detail and output. Use **More** if additional activity is available.
4. Click **Pause** while the first implementation runs, to let it finish while keeping the rest of the demo focused on one issue. Leave the agent running during the beginning of the code tour if needed.
5. Return to the board after the implementation has completed and point to the issue in Testing.

**Narration**

> Pressing Play fills the development queue with eligible issues. Codex works on one implementation at a time for this project. The active card has its own conversation, where I can follow commands, file changes, and agent messages.
>
> A Dev run works against a disposable copy of the project. Once Codex reports completion, the app checks for conflicting source changes and applies the result to the live project. The card then moves to Testing.
>
> Pause lets the current run finish. Stop requests cancellation. If Codex needs a decision, the card moves into the Blocked section within Dev, and eligible independent work can continue. I can answer the pending question in the issue's conversation to resume it.

**Optional take** — If an actual clarification appears during the recording, show the warning on the issue tab, answer the question, and explain the card's new queue position. Otherwise, keep the explanation brief. Capture a genuine clarification in a separate take if you want to demonstrate that feature visually.

## 5. Review the implementation and testing evidence (4:15–5:45)

**On screen**

1. Open **Testing** and locate the completed `KB-1` issue.
2. Wait for the generated checklist to become available. Read its actual test actions and expected results.
3. If page evidence is available, open the screenshot and expand **Rendered text** and **Rendered HTML**. Show the screenshot caption and captured URL.
4. Open the test link or return to the browser and refresh the Task List. Check a task, show its completed styling, and uncheck it. Follow the precise checklist the agent generated.
5. Return to Testing and check each item after observing its expected result. The issue moves to Done after all checklist items are checked.
6. Point out **View thread** and **Add feedback** on a remaining Testing card, if available. Feedback sends a card back to Dev.

**Narration**

> The Testing agent prepares a checklist with actions and expected results. If a browser check is relevant, it can request a page capture from the configured development server.
>
> The Browser Automation plugin uses Playwright to capture a screenshot, rendered text, and the DOM HTML after JavaScript executes. The observations are available to the Testing agent when it prepares the final checklist, and the saved evidence is visible on the card and in its conversation.
>
> Now I'm checking the actual behavior in the browser. The task completion checkbox works, the title is struck through, and unchecking restores it. I'll mark each checklist item as verified. Once all items are checked, the issue moves to Done. If something needs fixing, I can record feedback and send the issue back to Dev.

**Recording note** — Page evidence is requested when appropriate. If capture fails or is omitted, show the actual checklist and browser result, or use an earlier successful capture for the evidence demonstration. Narrate only the behavior you have observed.

## 6. Show project chat and agent settings (5:45–6:30)

**On screen**

1. Return to **Workflow** and select the general **Chat** tab.
2. Send the following request. Wait for the result and locate the resulting backlog card if created.

   ```text
   Add a button that clears completed tasks from the Task List. Require confirmation before removing them.
   ```

3. Click the Settings gear after the playback controls. Show the stage dropdown and the Dev and Testing skill instructions. Click **Back**.

**Narration**

> The pinned Chat tab is useful for directly requesting changes to the project. Codex can propose board actions, and the application validates and applies those actions through the same models used by the regular controls.
>
> Each project also has editable agent skills. Here I can change the Markdown instructions for a workflow stage, which allows me to adapt the workflow to the needs of different projects.

## 7. Tour the MVC structure (6:30–8:15)

**On screen** — Switch to the editor. Expand the application's folder structure and open the files in this section in order.

### Application configuration and controllers

Open [app.ts](app.ts), then [app/controllers/index/index.controller.ts](app/controllers/index/index.controller.ts).

Highlight the window and workspace configuration, then `IndexController.indexAction`, `stateAction`, and `changeAction`.

**Narration**

> The application begins with this small app configuration. DeskMVC provides the shared Electron launcher, window setup, route dispatcher, and React renderer. Here I specify the window and where the project workspaces belong.
>
> Under app/controllers, each page has its own controller class and view. The framework discovers the controller files and maps action methods to routes. This index action gets the selected project's manager and sends the board state to the React view through `res.send`. JSON actions return data through `res.json`. This keeps the renderer and main-process models connected through a consistent MVC interface.

### Views and layouts

Show [app/controllers/index/index.tsx](app/controllers/index/index.tsx), [app/views/kanban/board.tsx](app/views/kanban/board.tsx), and [app/Layout.tsx](app/Layout.tsx). In the file explorer, expand `controllers/screens/` and `controllers/api/`.

**Narration**

> The React page composes components for the board, cards, chat, and controls. The shared application layout provides the project selector, navigation, toolbar, and footer. The Settings and Servers screens inherit their own minimal layout, with a title and a single Back button. Chat and Projects have JSON-only controllers under api.
>
> The code is divided into ordinary model classes, controllers, page views, and smaller components. That makes it easy to find the code responsible for any particular part of the app.

### Model responsibilities

Open [app/models/board.ts](app/models/board.ts) and highlight the class docblock and `saveIssue`. Then open [app/models/manager.ts](app/models/manager.ts) and scroll to its domain fields and `open` method.

**Narration**

> The Board model owns issues and their edits. It has standard class methods, with docblocks describing their purposes and contracts. The Manager coordinates the Board, Development, Testing, Features, Chat, Settings, and server models. Each project gets its own manager.
>
> Persistence belongs to the main process. BoardStore saves issues and feature links together, and the project workspace stores settings, conversations, source, logs, and captured evidence.

**Editor cue** — Briefly show [app/models/board-store.ts](app/models/board-store.ts), [app/models/projects.ts](app/models/projects.ts), and the demo project directory in the file explorer. A project directory contains files such as `board.json`, `settings.json`, `chat.jsonl`, `servers.json`, and the `task-list/` source directory. Some files are created only after the corresponding feature has been used.

## 8. Explain the agent workflow and plugins (8:15–10:30)

### Implementation lifecycle

Open [app/models/development.ts](app/models/development.ts) and highlight `readyDevQueue`, `startDevelopment`, and `finishDevelopment`. Then open [app/models/project.ts](app/models/project.ts) and show `stage`, `apply`, and `rollback`.

**Narration**

> This Development class is responsible for the development queue. It considers issue dependencies and pending clarifications, starts the next eligible implementation, and handles its outcome. The Project class owns the staged working directory and the changes that may be applied back into the live source.
>
> The project model detects conflicting changes before applying the implementation. If recording the Testing transition fails after the source has been updated, the previous file contents are available for rollback. The per-project WorkflowSession also coordinates model mutations so separate agent responses cannot simultaneously overwrite the board.

### Codex and the testing agent

Open [app/models/codex.ts](app/models/codex.ts). Show `developIssue`, `askCodex`, `planFeature`, and `writeTestScript`, focusing on the structured response schemas and project context. Then open [app/models/testing.ts](app/models/testing.ts) and [app/models/screenshots.ts](app/models/screenshots.ts).

**Narration**

> The Codex model builds requests for the different tasks in the application. The DeskMVC Codex plugin runs the CLI with structured response schemas, and the app validates the returned data before using it.
>
> Development receives the selected issue, the Dev instructions, and the staged directory. Chat receives the current board and thread context. Planning returns feature drafts. Testing prepares the checklist and can request actual HTTP observations and captures from a configured server.
>
> The Screenshots model uses the reusable browser plugin to collect rendered page evidence. The Testing model associates the saved capture with the appropriate issue and the conversation.

### Reusable plugin integration

Show the dependencies in [package.json](package.json), then [app/models/servers.ts](app/models/servers.ts) and [app/controllers/screens/servers/index.tsx](app/controllers/screens/servers/index.tsx).

**Narration**

> DeskMVC plugins supply the reusable pieces of the application. The Codex plugin handles CLI execution and streaming. Workspace provides project file operations. Chat provides the conversation interface. Dev Server manages local processes and assigns ports, and Dev Server UI provides the management screen with terminal output. Browser Automation provides the rendered page capture functionality through Playwright.
>
> The example contains the project-specific behavior, such as its queue rules, issue transitions, and feature planning. The plugins can be reused in other DeskMVC applications.

## 9. Closing (10:30–11:00)

**On screen** — Return to the Workflow page and briefly show the Done card, outstanding backlog, and live server status. Finish on the working Task List browser window or the board.

**Narration**

> We've gone from a starter application and a list of requirements to a Codex implementation, a live browser test, and a verified issue on the board.
>
> Codex Kanban demonstrates how a DeskMVC desktop app can use standard MVC structure and reusable plugins to orchestrate a real development workflow. You can find the example in the repository under `examples/codex-kanban` and run it yourself using the example launcher or with pnpm.

## Quick reference for the code tour

| File | What to show |
| --- | --- |
| [app.ts](app.ts) | Desktop window and workspace settings |
| [index.controller.ts](app/controllers/index/index.controller.ts) | MVC view and JSON actions |
| [Workflow view](app/controllers/index/index.tsx) | React composition and project requests |
| [Board](app/models/board.ts) | Conventional class and issue operations |
| [Manager](app/models/manager.ts) | Coordination of per-project models |
| [Development](app/models/development.ts) | Queue, implementation, clarification, completion |
| [Project](app/models/project.ts) | Staged source, apply, conflict detection, rollback |
| [Features](app/models/feature.ts) | Feature drafts, dependencies, linked issues |
| [Codex](app/models/codex.ts) | Agent prompts and structured responses |
| [Testing](app/models/testing.ts) | Manual checklists and outcome recording |
| [Screenshots](app/models/screenshots.ts) | Captured page evidence |
| [Servers](app/models/servers.ts) | Automatic port configuration |
| [package.json](package.json) | Reusable plugin dependencies |
