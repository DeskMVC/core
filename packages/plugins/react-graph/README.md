# React Graph

Cytoscape renders relationship graphs made of nodes and edges. Its React wrapper mounts the graph in a view and accepts graph data from the app. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A dependency explorer can show which records connect to one another and let users select a node. Use unique IDs so edges can refer to endpoints even if display labels are repeated.

## Install

```sh
npm install @deskmvc/react-graph
```

## Usage

The sample starts with one Inventory node and a fixed-size display area.

```ts
import { CytoscapeComponent } from "@deskmvc/react-graph";

import { createElement } from "react";
export const Network = () =>
  createElement(CytoscapeComponent, {
    elements: [{ data: { id: "a", label: "Inventory" } }],
    style: { width: 400, height: 300 },
  });
```

The diagram displays a single node. Add edges with source and target IDs to model relationships.
