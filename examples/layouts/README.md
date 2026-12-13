# Layouts

Run `pnpm cli example` from the repository root and select `layouts`.

Dashboard, Members, and Activity use [the app layout](app/Layout.tsx). It includes the desktop shell regions, resizable panes, saved pane preferences, and a command palette. The admin views use sample data. Use **Workspace settings** in the toolbar to open Settings.

Settings uses [its controller's layout](app/controllers/settings/Layout.tsx), with a title bar and a single content area. Save a workspace name or change the session log preference. The controller writes these values to `workspace/settings.json`. Both settings apply when you return to the dashboard.
