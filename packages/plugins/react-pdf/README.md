# React PDF Viewer

React-PDF renders pages inside a React view using PDF.js and a companion worker. A PDF page retains its original layout as the view scales it. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A report screen can show the selected document before a user prints or exports it. Loading one page at a time can keep the preview usable for longer reports.

## Install

```sh
npm install @deskmvc/react-pdf
```

## Usage

Serve a sample PDF at `/inventory.pdf` and a matching PDF.js worker at `/pdf.worker.min.mjs`, or adjust both paths for your app.

```ts
import { Document, Page, pdfjs } from "@deskmvc/react-pdf";

import { createElement } from "react";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

export const Preview = () =>
  createElement(
    Document,
    { file: "/inventory.pdf" },
    createElement(Page, { pageNumber: 1, renderTextLayer: false, renderAnnotationLayer: false }),
  );
```

Serve the matching PDF.js worker and sample PDF with the app. For Vite, put `pdf.worker.min.mjs` from the PDF.js version reported by `pdfjs.version` in the renderer’s public assets, or adjust `workerSrc` to the URL where your app serves it. The preview renders the first page. Text selection and link annotations are disabled in this example.
