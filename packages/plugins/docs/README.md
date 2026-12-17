# Word

A Word document is useful when your app needs to hand users a report or letter that they can open and edit. Use this plugin from a DeskMVC main-process model to create a formatted `.docx`, extract text from one, or fill placeholders in a reusable template. For example, generate a project report from the same template for each client.

## Why use it

A reporting app can fill the same Word template for each client while preserving its headings and layout. Word output is useful when recipients need to revise the report in an editor. Plain-text extraction serves a different need, such as indexing a document for search.

## Install

```sh
pnpm add @deskmvc/docs
```

## Usage

Call the plugin from an Electron main-process model or controller. Pass filesystem paths and create the destination directory before saving.

```ts
import {
  Document,
  HeadingLevel,
  Paragraph,
  fillDocumentTemplate,
  readDocumentText,
  writeDocument,
} from "@deskmvc/docs";

const template = new Document({
  sections: [{
    children: [
      new Paragraph({ text: "Project report", heading: HeadingLevel.HEADING_1 }),
      new Paragraph("Prepared for {{client}}"),
    ],
  }],
});

await writeDocument("report-template.docx", template);
await fillDocumentTemplate("report-template.docx", "report.docx", {
  client: "Cabin Tree",
});
const text = await readDocumentText("report.docx");
```

The output is a separate Word document that says “Prepared for Cabin Tree.” Reading it returns that text and the heading as plain text.

## Document API

- `readDocumentText(path)` extracts plain text and paragraph breaks using [Mammoth](https://github.com/mwilliamson/mammoth.js#readme).
- `writeDocument(path, document)` saves a [docx](https://docx.js.org/) document. Use paragraphs, text runs, headings, and tables to build formatted content.
- `fillDocumentTemplate(templatePath, outputPath, values)` replaces `{{key}}` placeholders with plain text using the template's existing styling. Each placeholder should be within a single paragraph. Unmapped placeholders stay in the document.

The plugin works with modern Word .docx files. Reading extracts text without formatting. Editing existing files is limited to template placeholders. Saves replace the destination after the new document has been written successfully.
