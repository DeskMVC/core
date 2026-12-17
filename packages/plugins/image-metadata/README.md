# Image Metadata

Photographs can carry metadata such as capture time and camera model alongside their pixels. This package exposes exifr for reading common tags and ExifTool for more extensive metadata operations. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A photo importer can sort images by capture time even after files have been copied. Metadata availability depends on what the device saved and what later software retained.

## Install

```sh
npm install @deskmvc/image-metadata
```

## Usage

Set `photoPath` to a JPEG or other supported photo containing a capture-date tag.

```ts
import { exifr } from "@deskmvc/image-metadata";

const metadata = await exifr.parse(photoPath);
console.log(metadata?.DateTimeOriginal);
```

The output is the original capture date for an image with that tag. Call exiftool.end() at shutdown if you use the ExifTool process.
