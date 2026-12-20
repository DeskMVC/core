---
name: deskmvc-mvc
description: Add or change DeskMVC routes, controller actions, models, renderer-to-controller requests, and integrations using existing DeskMVC plugins in this app.
---

# DeskMVC routes and data

- Before implementing an integration or reusable capability, search the bundled [plugin index](plugins.json) by name, category, tags, description, or underlying library. Prefer an existing DeskMVC plugin that meets the requirement, even if it is not installed in this project yet. Skip entries marked `proposed`, and use the entry's `package` name when present or `@deskmvc/<slug>` otherwise.
- Check the plugin's README and exported API before use. See the [DeskMVC plugin catalog](https://deskmvc.com/plugins) for current documentation and availability. Install a compatible published version when needed, and reuse its documented API instead of duplicating functionality in the app.
- Put a default-exported controller class in `app/controllers/<name>/<name>.controller.ts`. The `/` route calls `IndexController.indexAction`. For example, `/notes/edit` calls `NotesController.editAction` and renders the default export from `app/controllers/notes/edit.tsx`.
- Use `res.send(props)` to deliver view props. For JSON requests, call `requestJson(path, body)` from the view and return `res.json(data)` from the action. Validate renderer input from `req.body` and route or query values from `req.params`.
- Keep file access and persistence in models called by controllers. In views, use type-only imports for model types and `navigate(path)` from `@deskmvc/mvc` for in-app navigation.
- Keep application configuration in `app.ts` and use the shared Electron entry point declared in `package.json`. Run `npm run build` to type-check the app and build the renderer.
