# Notes Workspace

From the repository root, run:

```sh
pnpm install
pnpm cli example
```

Select `notes-workspace` from the menu.

Choose **New note**, write Markdown, and select **Save**. Select a saved note to edit it. The first nonempty line is used as the title in the list.

This example sets `settings.workspace.rootPath` to `:project/data` in `app.ts`. Notes are stored in `examples/notes-workspace/data/notes/`. Each note is a separate `.md` file. The `date` field in its YAML front matter records the creation time in UTC and stays the same when the note is edited.
