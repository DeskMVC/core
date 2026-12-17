# PDF

A PDF is a page-oriented document format. This package uses PDF-Lib and PDFKit to create or edit files and PDF.js to read and render pages. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A completed report can keep its page layout when shared or printed. For existing reports, a preview or text extraction can help users review a file before opening it elsewhere.

## Install

```sh
npm install @deskmvc/pdf
```

## Usage

The sample creates one page and places text at a fixed PDF coordinate measured from the lower-left corner.

```ts
import { PDFDocument } from "@deskmvc/pdf";

const pdf = await PDFDocument.create();
const page = pdf.addPage();
page.drawText("Inventory report", { x: 50, y: 700 });
const bytes = await pdf.save();
```

Save the returned bytes to a file to open the one-page report. Use getDocument to read or render supported PDFs.
