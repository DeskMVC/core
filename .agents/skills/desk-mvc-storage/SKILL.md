---
name: desk-mvc-storage
description: Work on DeskMVC workspace files, SQLite persistence, or plugin path settings using the Notes Workspace, Todo DB SQLite, and Blog examples.
---

# DeskMVC storage examples

Keep filesystem and SQLite calls in main-process models. Controllers validate inputs and return view props or JSON. Read the relevant example model and plugin exports before changing persistence behavior.

## Workspace files

- Use `@deskmvc/workspace` and `resolveWorkspaceRoot(projectRoot, overrides)` from `@deskmvc/workspace/settings`. The default is `:project/workspace`. The `:project/` token resolves from the example directory regardless of the working directory.
- Put workspace overrides under `settings.workspace` in `app.ts`. Notes Workspace sets `rootPath: ":project/data"` and stores timestamped Markdown under `data/notes/`. Blog uses the default root and stores Markdown under `workspace/posts/`.
- Pass workspace-relative paths to the plugin's file methods. Validate generated identifiers before turning them into filenames. Notes and Blog write a temporary file and rename it over the destination.

## SQLite

- Use `@deskmvc/db-sqlite`. `openDatabase(workspace)` opens `db.sqlite` in that workspace. `openProjectDatabase(projectRoot, settings)` resolves a relative filename from the default workspace and a `:project/` filename from the project root.
- Todo DB SQLite sets `settings["db-sqlite"].filePath` to `:project/data/todo-db.sqlite`. Its model initializes the table once per connection and uses the plugin's CRUD methods. Use application-owned SQL for `schema.exec`. Supply filters for updates and deletes.
- Check whether a path change would leave existing data at the previous location. Treat data migrations as separate work unless requested. Verify writes and reopening with a temporary workspace from the terminal.
