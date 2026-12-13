---
name: desk-mvc-examples
description: Build or modify DeskMVC Electron MVC examples, including app startup, controller actions, navigation, and React views. Use for changes under examples/ or to shared MVC behavior demonstrated by those apps.
---

# DeskMVC example apps

Read the repository README and the closest working example before changing framework conventions.

- Use Greeting for the smallest model, controller, and view. Use Blog for multiple controllers and create/edit flows. Notes Workspace and Todo DB SQLite demonstrate persistence and JSON actions.
- Use the shared launcher, renderer, HTML shell, Vite config, and TypeScript checker in `packages/mvc/`. Keep the example's title, window options, and plugin overrides in its root `app.ts`. Put optional CSS in `app/styles.css`.
- Add a default-exported controller class at `app/controllers/<name>/<name>.controller.ts`. Electron discovers it from the filename. Implement `indexAction` for the controller's default route and suffix other action methods with `Action`. The initial `/` route calls `IndexController.indexAction`.
- Place each default-exported view beside its controller. For instance, `PostsController.editAction` maps `/posts/edit` to `app/controllers/posts/edit.tsx`. Use `navigate(path)` for in-memory navigation.
- Use `res.send(props)` for views. Repeated sends update the active view. Use `requestJson(path, body)` in a view for an API action that returns `res.json(data)`. Validate `req.body` and query values from `req.params` in main-process code. Blog's create and edit actions return a form when no body is supplied and JSON when submitted.
- Keep models and persistence in the main process. Import model types with `import type` in React views. Keep form and other transient UI state local to the view.

Build with `pnpm --filter @deskmvc/<example> run build`. For controller smoke checks, import the controller and call the framework dispatcher from a terminal. Launch an Electron window only when the user explicitly asks for GUI testing.
