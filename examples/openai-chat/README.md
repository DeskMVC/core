# OpenAI Chat

Chat with a text model and reopen saved conversations from the sidebar. DeskMVC sends messages from the main process through `@deskmvc/openai`. SQLite stores completed exchanges in `data/chat.sqlite` inside the example directory. Only recent messages from the active thread are sent as context. Messages support Markdown, including lists, tables, and fenced code blocks. Links appear as copyable text.

From the Core checkout:

```sh
pnpm install
pnpm --filter @deskmvc/openai-chat dev
```

You can also select `openai-chat` from `pnpm cli example`. The app starts with GPT-6 Luna (`gpt-6-luna`). Use the **Model** and **Reasoning effort** selectors to change the next request. **Model default** uses the API's default effort, and the effort menu only shows values supported by the selected model. Set `OPENAI_TEXT_MODEL` before launch to override the initial model; a custom model uses its API default effort.

On the first send, the plugin uses `OPENAI_API_KEY` from the environment if set. Otherwise it opens DeskMVC's masked prompt and saves your personal API key to the system keychain. API calls are billed to the project associated with the key. The key is separate from the SQLite database.

Select **New chat** to start another conversation. After a reply arrives, the thread appears in the sidebar. Restart the app and select the thread to reopen it. Hover over a saved thread or tab to its action menu to summarize the conversation or delete it. Summaries use the selected model and effort and open in a dialog without changing the thread. This example stores message text locally in SQLite without database encryption.

Build without launching Electron with `pnpm --filter @deskmvc/openai-chat build`.
