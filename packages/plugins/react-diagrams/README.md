# React Diagrams

React Flow draws graphs with movable nodes and connecting edges. Each node has an ID, a position, and data used by the view. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A workflow editor can show the relationship between an import step and later validation steps. Node IDs let the model save and restore relationships without relying on where the user dragged each node.

## Install

```sh
npm install @deskmvc/react-diagrams
```

## Usage

Load `@deskmvc/react-diagrams/styles.css` and give the container a height. The sample places one node at the origin and provides no edges.

```ts
import { ReactFlow } from "@deskmvc/react-diagrams";

import { createElement } from "react";
export const Flow = () =>
  createElement(
    "div",
    { style: { height: 300 } },
    createElement(ReactFlow, {
      nodes: [{ id: "start", position: { x: 0, y: 0 }, data: { label: "Import" } }],
      edges: [],
    }),
  );
```

Load @deskmvc/react-diagrams/styles.css. The view shows a single Import node on a canvas.
