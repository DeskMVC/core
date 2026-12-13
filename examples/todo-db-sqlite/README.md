# Todo DB SQLite

Run `pnpm cli example` from the repository root and choose `todo-db-sqlite`, or run `pnpm dev` in this folder.

Add tasks, mark them complete, or delete them. The example creates `data/todo-db.sqlite` on first launch and keeps tasks between launches. The model uses `@deskmvc/db-sqlite` to create the schema and read and write rows.
