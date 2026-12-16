# OpenAI Chat

Chat with a text model and reopen saved conversations from the sidebar. DeskMVC sends messages from the main process through `@deskmvc/openai`. SQLite stores completed exchanges in `data/chat.sqlite` inside the example directory. Only recent messages from the active thread are sent as context. Messages support Markdown, including lists, tables, and fenced code blocks. Links appear as copyable text.

From the Core checkout:

```sh
pnpm install
pnpm --filter @deskmvc/openai-chat dev
```

You can also select `openai-chat` from `pnpm cli example`. The app uses `gpt-6.3-astra` by default. Set `OPENAI_TEXT_MODEL` before launch to use another text model available to your OpenAI project.

On the first send, the plugin uses `OPENAI_API_KEY` from the environment if set. Otherwise it opens DeskMVC's masked prompt and saves your personal API key to the system keychain. API calls are billed to the project associated with the key. The key is separate from the SQLite database.

Select **New chat** to start another conversation. After a reply arrives, the thread appears in the sidebar. Restart the app and select the thread to reopen it. This example stores message text locally in SQLite without database encryption.

Build without launching Electron with `pnpm --filter @deskmvc/openai-chat build`.
