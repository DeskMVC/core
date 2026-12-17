import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  Document,
  Paragraph,
  TextRun,
  fillDocumentTemplate,
  readDocumentText,
  writeDocument,
} from "../packages/plugins/docs/src/index.ts";

async function temporaryDirectory(t) {
  const directory = await mkdtemp(join(tmpdir(), "deskmvc-docs-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test("writes and reads a Word document and fills a split template placeholder", async t => {
  const directory = await temporaryDirectory(t);
  const templatePath = join(directory, "template.docx");
  const filePath = join(directory, "report.docx");
  await writeDocument(templatePath, new Document({
    sections: [{
      children: [
        new Paragraph("Project report"),
        new Paragraph({
          children: [new TextRun("For {{cli"), new TextRun({ text: "ent}}", bold: true })],
        }),
        new Paragraph("Reference {{reference}}"),
      ],
    }],
  }));

  assert.match(await readDocumentText(templatePath), /For \{\{client\}\}/);
  await fillDocumentTemplate(templatePath, filePath, { client: "A & B <Studio>" });
  assert.equal(
    (await readDocumentText(filePath)).trim(),
    "Project report\n\nFor A & B <Studio>\n\nReference {{reference}}",
  );
  assert.match(await readDocumentText(templatePath), /\{\{client\}\}/);

  await fillDocumentTemplate(filePath, filePath, { reference: "42" });
  assert.match(await readDocumentText(filePath), /Reference 42/);
});

test("rejects invalid documents and cleans up after a failed save", async t => {
  const directory = await temporaryDirectory(t);
  const filePath = join(directory, "invalid.docx");
  await assert.rejects(readDocumentText(filePath));
  await writeFile(filePath, "invalid DOCX");
  await assert.rejects(readDocumentText(filePath));

  const existingDirectory = join(directory, "folder.docx");
  await mkdir(existingDirectory);
  const document = new Document({ sections: [{ children: [new Paragraph("Report")] }] });
  await assert.rejects(writeDocument(existingDirectory, document));
  assert.deepEqual((await readdir(directory)).sort(), ["folder.docx", "invalid.docx"]);
});
