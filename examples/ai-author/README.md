# AI Author

A project-based writing workspace powered by GPT-6 Luna.

Run from the repository root after installing workspace dependencies:

```sh
pnpm --filter @deskmvc/ai-author dev
```

Create a project in the sidebar and work through four screens:

- **Author** records author rules, instructions, and writing skills as editable text.
- **Outline** contains the content brief and editable Markdown outline. Generate an outline with Luna or write your own.
- **Draft** generates a full draft from the outline and author settings. Edit the Markdown directly.
- **Publish** previews the draft and exports it as Markdown into `data/published/<project-id>.md`. Publishing again updates that project's export.

The collapsible project chat retains a conversation for each project and uses the current author settings, brief, outline, and draft as context. Generating, chatting, publishing, or switching projects saves pending edits automatically. Project files are stored in `data/projects/`.

Generation uses the OpenAI plugin with model `gpt-6-luna`. Set `OPENAI_API_KEY` before launch or enter the API key in the DeskMVC keychain prompt. Model access is required. Local editing and Markdown export work without an API key.
