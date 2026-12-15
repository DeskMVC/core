---
name: deskmvc-mvc
description: Add or change DeskMVC routes, controller actions, models, and renderer-to-controller requests in this app.
---

# DeskMVC routes and data

- Put a default-exported controller class in `app/controllers/<name>/<name>.controller.ts`. The `/` route calls `IndexController.indexAction`. For example, `/notes/edit` calls `NotesController.editAction` and renders the default export from `app/controllers/notes/edit.tsx`.
- Use `res.send(props)` to deliver view props. For JSON requests, call `requestJson(path, body)` from the view and return `res.json(data)` from the action. Validate renderer input from `req.body` and route or query values from `req.params`.
- Keep file access and persistence in models called by controllers. In views, use type-only imports for model types and `navigate(path)` from `@deskmvc/mvc` for in-app navigation.
- Keep application configuration in `app.ts` and use the shared Electron entry point declared in `package.json`. Run `npm run build` to type-check the app and build the renderer.
