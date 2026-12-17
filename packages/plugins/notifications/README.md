# Notifications

Native notifications are short messages presented by the operating system, outside the app window. Electron exposes a notification class where the platform supports it. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A report exporter can tell the user that processing finished while they work in another window. Respect system notification settings, and keep notifications short enough to understand at a glance.

## Install

```sh
npm install @deskmvc/notifications
```

## Usage

Run after Electron is ready. The example checks support and then tries to show a test notification.

```ts
import { Notification } from "@deskmvc/notifications";

if (Notification.isSupported())
  new Notification({ title: "Inventory", body: "Report ready" }).show();
```

Run after Electron is ready. The system displays the message if the platform and app notification permissions allow it.
