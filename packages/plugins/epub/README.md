# EPUB

EPUB packages a book's chapters and metadata into a portable ebook file. The writing API creates that file, and the browser-oriented reading library can display it. Create books from a main-process model and mount the EPUB reader in a renderer.

## Why use it

A desktop publishing app can turn a set of notes into an ebook that readers can open in their preferred EPUB viewer. Chapter headings and structured HTML make the output easier to navigate.

## Install

```sh
npm install @deskmvc/epub
```

## Usage

The sample supplies a title, an author, and one HTML chapter, then produces bytes for an ebook file.

```ts
import { createEpub } from "@deskmvc/epub";

const bytes = await createEpub({ title: "Field notes", author: "Taylor" }, [
  { title: "Inventory", content: "<p>Four notebooks.</p>" },
]);
```

Save the bytes to an .epub file. Call openBook in a renderer when displaying an existing ebook.
