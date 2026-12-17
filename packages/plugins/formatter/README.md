# Code Formatting

Prettier parses structured text and prints it using consistent formatting rules. Its parser choice depends on the language or the filename supplied. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A JSON settings editor can format saved text consistently so collaborators can focus on what changed. The separate check function is useful for reporting formatting without replacing text.

## Install

```sh
npm install @deskmvc/formatter
```

## Usage

Pass a JSON string and select the JSON parser. The function returns a new string.

```ts
import { format } from "@deskmvc/formatter";

console.log(await format('{"name":"DeskMVC"}', { parser: "json" }));
```

The output is formatted JSON with spacing and a trailing newline. A parser must be specified or inferred from a file path.
