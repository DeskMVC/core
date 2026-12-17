# React Rich Text Editor

Tiptap is a document editor that stores structured content and exposes commands to change it. StarterKit provides common elements such as paragraphs, headings, and lists. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A desktop note tool can offer bold text and lists while persisting the document structure in its model. Keeping structured editor data makes reloading and editing predictable.

## Install

```sh
npm install @deskmvc/react-rich-text
```

## Usage

The sample uses StarterKit and opens with one paragraph. Add your own formatting buttons or toolbar to invoke editor commands.

```ts
import { useEditor, EditorContent, StarterKit } from "@deskmvc/react-rich-text";

import { createElement } from "react";
export function NoteEditor() {
  const editor = useEditor({ extensions: [StarterKit], content: "<p>Draft note</p>" });
  return createElement(EditorContent, { editor });
}
```

The view displays an editable paragraph. Read the editor's JSON to persist the note and sanitize HTML before displaying imported markup.
