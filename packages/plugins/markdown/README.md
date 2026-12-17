# Markdown

Markdown is plain text with conventions for headings, lists, and other formatting. Remark parses it into a document tree, and React Markdown renders it in a renderer. Parse Markdown in a model or use the Markdown component to display it in a React renderer.

## Why use it

A notes app can keep editable text on disk and show a formatted preview beside the editor. Parsing also lets the app inspect headings, task lists, or links for navigation.

## Install

```sh
npm install @deskmvc/markdown
```

## Usage

The example enables GitHub-flavored Markdown so the source can include task-list syntax.

```ts
import { remark, remarkGfm } from "@deskmvc/markdown";

const tree = remark().use(remarkGfm).parse("- [x] Recount stock");
console.log(tree.children[0]?.type);
```

The parsed document begins with a list. Use the renderer component when you want to display Markdown in a React view.
