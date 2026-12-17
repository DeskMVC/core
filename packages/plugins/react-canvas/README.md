# React Canvas

Konva draws shapes onto a browser canvas. React Konva lets the view express the stage, layers, and shapes as React components. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A planning or design tool can render and later update overlays such as annotations. The model can store shape positions and colors independently of the rendered canvas.

## Install

```sh
npm install @deskmvc/react-canvas
```

## Usage

The sample uses a fixed-size stage, a single layer, and one filled rectangle.

```ts
import { Stage, Layer, Rect } from "@deskmvc/react-canvas";

import { createElement } from "react";
export const Drawing = () =>
  createElement(
    Stage,
    { width: 320, height: 160 },
    createElement(
      Layer,
      null,
      createElement(Rect, { x: 20, y: 20, width: 80, height: 60, fill: "steelblue" }),
    ),
  );
```

The canvas displays a blue rectangle inside a stage.
