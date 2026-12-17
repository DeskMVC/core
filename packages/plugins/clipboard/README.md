# Clipboard

The operating-system clipboard holds data that users copy between or within apps. Electron can read and write common formats such as text and images. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop report can offer a Copy summary action that other apps can paste. Tie reads and writes to deliberate user actions so the app doesn't replace or ingest clipboard data unexpectedly.

## Install

```sh
npm install @deskmvc/clipboard
```

## Usage

Run after a user chooses the test copy action. The example replaces the current clipboard text with a short report heading and reads it back.

```ts
import { clipboard } from "@deskmvc/clipboard";

clipboard.writeText("Inventory report");
console.log(clipboard.readText());
```

Run in Electron after the user's copy or paste action. The example copies and reads back plain text.
