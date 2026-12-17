# React Mermaid

Mermaid turns text descriptions into diagrams. A flowchart definition names nodes and states which arrows connect them. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A project documentation view can display a workflow that users can update as text. This is convenient when diagrams live alongside Markdown or source files.

## Install

```sh
npm install @deskmvc/react-mermaid
```

## Usage

Run the example in the renderer after the document has loaded. Use a distinct diagram ID and keep strict mode for text users supply.

```ts
import { mermaid } from "@deskmvc/react-mermaid";

mermaid.initialize({ startOnLoad: false, securityLevel: "strict" });
const { svg } = await mermaid.render("inventory-flow", "flowchart LR\nA[Import] --> B[Review]");
```

The SVG represents two connected workflow steps. Run rendering in the browser with a unique diagram ID.
