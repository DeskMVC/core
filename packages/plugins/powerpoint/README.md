# PowerPoint

PptxGenJS creates PowerPoint files from slides and editable objects such as text boxes, shapes, and tables. It produces the `.pptx` format. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A reporting app can export a slide deck that colleagues can revise in their presentation editor. This is useful for recurring reports that share a layout but take different data.

## Install

```sh
npm install @deskmvc/powerpoint
```

## Usage

Run the sample from a directory the app can write to. It places a title box on one slide and saves a new file.

```ts
import { Presentation } from "@deskmvc/powerpoint";

const presentation = new Presentation();
const slide = presentation.addSlide();
slide.addText("Inventory report", { x: 1, y: 1, w: 8, h: 1 });
await presentation.writeFile({ fileName: "inventory.pptx" });
```

The output is a one-slide presentation containing the report title.
