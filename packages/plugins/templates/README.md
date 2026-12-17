# Templates

Handlebars and Nunjucks turn templates into text by filling named placeholders with data. Templates can also contain conditions, loops, and reusable fragments. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A report app can keep one layout and reuse it for different customers or reporting periods. Separating the layout from the data makes the report easier to update.

## Install

```sh
npm install @deskmvc/templates
```

## Usage

The example uses a trusted Handlebars HTML template and passes a name that contains an ampersand.

```ts
import { handlebars } from "@deskmvc/templates";

const render = handlebars.compile("<p>Hello, {{name}}</p>");
console.log(render({ name: "Taylor & Co" }));
```

The template inserts the name and escapes the ampersand for HTML. Run only templates you trust.
