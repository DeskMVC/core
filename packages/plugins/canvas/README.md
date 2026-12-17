# Canvas

A canvas is a pixel surface for drawing shapes, text, and images. This package runs a Canvas API in the main process without an HTML view. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop job can generate a thumbnail or watermark before a renderer ever opens. The output can be saved or passed to another image-processing step as bytes.

## Install

```sh
npm install @deskmvc/canvas
```

## Usage

The sample creates a 320-by-160 surface and fills it with a solid color before encoding the surface as PNG.

```ts
import { createCanvas } from "@deskmvc/canvas";

const canvas = createCanvas(320, 160);
const context = canvas.getContext("2d");
context.fillStyle = "#224466";
context.fillRect(0, 0, 320, 160);
const image = await canvas.encode("png");
```

Save the returned bytes as a 320-by-160 PNG. This native canvas can draw outside a browser view.
