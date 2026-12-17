# Optical Character Recognition

Optical character recognition turns visible text in an image into characters. Tesseract uses a language model and a worker to recognize text without tying up the caller. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A scan importer can make paper documents searchable or prefill fields for users to check. Accuracy depends on image quality, language, and layout.

## Install

```sh
npm install @deskmvc/ocr
```

## Usage

Set `imagePath` to a clear scan of printed English text. The worker may need to load language data on first use.

```ts
import { createWorker } from "@deskmvc/ocr";

const worker = await createWorker("eng");
try {
  console.log((await worker.recognize(imagePath)).data.text);
} finally {
  await worker.terminate();
}
```

Pass a path to an image of printed English text. Language data may download the first time.
