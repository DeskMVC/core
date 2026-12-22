# Codex Kanban

From the repository root, run `pnpm install --frozen-lockfile`, then:

```sh
pnpm --filter @deskmvc/codex-kanban dev
```

The [DeskMVC Codex plugin](../../packages/plugins/codex) runs the column agents. For Codex features, install the Codex CLI, sign in with `codex login`, and launch the app from a shell where `codex` is on the PATH. You can also set `DESKMVC_CODEX_BIN` to the absolute path to the executable.

The board starts with five Backlog issues for **Task List**, a small React app in the same workspace. It starts with two tasks and a form to add more. The issues cover completion, removal, persistence, filtering, and a task count.

Run Task List from the repository root:

```sh
pnpm --filter @deskmvc/codex-kanban task-list
```

The shipped demo project is **demo-tasks**, with source at `projects/demo-tasks/task-list/`. The project selector comes after the brand and before the navigation. Choose **+ New project** to create a project with an empty board and an `app/` source directory. Use **+** at the top of Backlog to add an issue. Click an issue to record progress or move it yourself. The board layout offers **Planner**, **Workflow**, and **Testing**. Settings (`/screens/settings`) and Servers (`/screens/servers`) have separate controllers and index views in `app/controllers/screens/settings/` and `app/controllers/screens/servers/`. Both inherit `app/controllers/screens/Layout.tsx`, with a title and a Back icon button that returns to the previous board page. Each column scrolls independently. The cog at the right of the toolbar, after the playback controls, opens Settings, where you can edit each agent’s Markdown skill.

The board opens paused. **Play** fills Dev with up to three eligible cards and runs the top card first. Each completed implementation is applied from a disposable copy of Task List and moves to Testing. The next queued card starts automatically.

When Codex needs clarification, the card stays in the **Blocked** section at the bottom of Dev and another card can start. Reply in chat to return the card to the queue. **Pause** lets the current run finish. **Stop** cancels the current run and discards its working copy.

In **Planner**, describe a feature and choose **Generate issues**. Add drafts to Backlog individually or with **Add all to Backlog**. Adding a dependent draft also adds its planned prerequisites. Codex starts dependent work once each prerequisite reaches Testing or Done. A foundation flagged **Blocks Dev queue** takes priority until its implementation reaches Testing. If the foundation or one of its prerequisites needs clarification, independent issues can enter Dev while dependent issues wait. Human QA can proceed in parallel. The sidebar opens saved features with their original description and linked issues. A feature becomes **Done** when every planned issue has been added and reaches Done.

Workflow cards show a four-line issue preview. The dedicated **Testing** page shows the full issue alongside its checklist. **View thread** opens the issue’s Codex messages. Checking the last item moves the card to Done. **Add feedback** sends the issue back to Dev.

The [DeskMVC Chat plugin](../../packages/plugins/chat) provides the conversation panel. The **Chat** tab stays pinned for board requests. Active Dev runs have issue-ID tabs, and a warning marks issues waiting for a reply. Each issue thread shows the three latest steps during its Codex run. Use **More** to see earlier steps or expand a step to read its output. The steps disappear when the final reply arrives. Requests to change Task List become Backlog cards. To manage the Kanban board through chat, name the card or column you want to change. The app validates each action and reports the outcome in chat.

Each project directory contains its own `board.json`, `settings.json`, `chat.jsonl`, and source files. Models own individual domains in `app/models/`: Board and Issue manage cards, Features manages planning, Settings persists agent skills, Development runs the Dev queue, Testing manages QA, Chat manages threads, and Screenshots stores page evidence. Manager coordinates operations across these models. BoardStore writes issues and feature links together so they stay consistent. The selected project is remembered in `projects/projects.json`. Switching projects keeps the other project's in-progress work in its own manager. On first launch, the old `data/` directory is moved to `projects/demo-tasks/` when present.

**Reset example** applies to the selected project. For demo-tasks it restores the starter code, five Backlog cards, and default skills. For new projects it restores an empty source directory and board. Reset clears that project's features and chat history.

Workflow, Planner, Testing, Settings, and Servers have separate controllers. Chat and Projects are JSON-only controllers under `app/controllers/api/`. The Chat controller provides `/api/chat/state` for messages and live activity, `/api/chat/send` for prompts, `/api/chat/answer` for replies to a Dev question, and `/api/chat/thread` for an issue thread. Board and issue messages are saved in the selected project’s `chat.jsonl`. Live command activity is kept in memory. Reset clears the conversations.

[OpenAI documentation for non-interactive Codex](https://developers.openai.com/codex/noninteractive)

The bottom-left server control displays the selected project's running server count and combined process status. Click it to open **Servers**, which uses the [Dev Server](../../packages/plugins/devserver) and [Dev Server UI](../../packages/plugins/devserver-ui) plugins. Choose from preset commands for common development stacks or configure your own. Each project starts with an App server configured to run Vite in its source directory. Servers automatically receive an available localhost port on startup, including existing definitions migrated from the old port settings. Choose Fixed when a particular port is required. Add other servers by specifying a project-relative directory, a command, and its arguments. Use Start, Stop, and Restart to manage processes independently. The server manager cleans up its managed processes when the app quits. Vite binds to localhost; custom commands must honor the assigned PORT environment variable or a `{port}` argument.

Server definitions are saved in each project's `servers.json`, and process output is appended to `logs/servers/<server-id>.log`. Expand Logs to inspect the working directory, assigned port, and recent output. Codex receives the selected project's server definitions, commands, arguments, relative directories, URLs, and process status during development, chat, and checklist generation. For browser or HTTP QA, the Testing agent can request up to two local URL checks and, for suitable visual or rendered-text changes, up to two page captures. The server manager starts the requested configured server if needed, waits for an HTTP response, and returns the actual status or startup failure to Codex before it writes the checklist. The [Browser Automation](../../packages/plugins/browser) plugin captures a PNG, visible text, and rendered DOM HTML after JavaScript executes. The Testing agent receives the text and HTML observations before writing the final checklist. The captures are saved under `screenshots/<capture-id>/` in the project, and the Testing card and issue thread display them with expandable text and HTML. A screenshot capture failure is reported in the issue thread and leaves the manual checklist available. The server remains available for manual testing. The checklist stores server IDs and routes and resolves the latest assigned port when a test link is opened. A stopped automatic server starts before opening its link. HTTP checks establish availability. The manual checklist still verifies browser behavior and the issue's acceptance criteria.
