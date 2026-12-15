---
name: deskmvc-ui
description: Build or edit DeskMVC React views, layouts, and application shell UI using the installed @deskmvc/ui components.
---

# DeskMVC views and layout

- Start with `app/Layout.tsx` for changes that apply across routes. The starter already wraps its views in `Theme`, `ApplicationShell`, and `Container`. Use a controller-specific `Layout.tsx` beside its views when only that controller needs a different layout.
- Reuse components from `@deskmvc/ui`. Consult the installed package's `registry.json` for component names and `AI.md` for composition guidance as needed. Keep app-specific styling in `app/styles.css`, which imports the framework stylesheet.
- Keep internal navigation in DeskMVC with `navigate(path)`. For a link that should open in the user's browser, add its URL to `window.externalLinks` in `app.ts`. The shared launcher handles those URLs.
- Run `npm run build` after updating the views or layout.
