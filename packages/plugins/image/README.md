# Image Processing

Sharp processes raster images such as JPEG and PNG using native image libraries. It can resize, convert, and apply operations such as orientation correction. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A photo browser can generate smaller previews for thumbnails while retaining the original file for export or editing. Resizing without enlargement avoids creating an unnecessarily large preview from a small source.

## Install

```sh
npm install @deskmvc/image
```

## Usage

Set `inputPath` to a local image and `outputPath` to a different path ending in `.webp`. Ensure the output directory exists.

```ts
import { image } from "@deskmvc/image";

await image(inputPath)
  .rotate()
  .resize({ width: 400, withoutEnlargement: true })
  .webp()
  .toFile(outputPath);
```

Use distinct input and output paths. The output is a WebP thumbnail up to 400 pixels wide.
