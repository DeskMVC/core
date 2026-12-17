# HTML

Cheerio queries an HTML document using CSS selectors. The package also exposes JSDOM for DOM-style processing and sanitize-html for restricting allowed markup. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An importer can extract headings from stored pages or remove script tags before reusing markup in a view. Choose allowable elements and attributes based on what your UI needs.

## Install

```sh
npm install @deskmvc/html
```

## Usage

The sample starts with one heading and one script. Sanitize first, then locate the heading with a selector.

```ts
import { load, sanitizeHtml } from "@deskmvc/html";

const clean = sanitizeHtml("<h2>Inventory</h2><script>bad()</script>", {
  allowedTags: ["h2"],
  allowedAttributes: {},
});
const query = load(clean);
console.log(query("h2").text());
```

The output is Inventory. The sanitizer removed the script before parsing the heading.
