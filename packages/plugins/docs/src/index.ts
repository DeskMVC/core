import { mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { Document, Packer, PatchType, TextRun, patchDocument } from "docx";
import mammoth from "mammoth";

export { Document, HeadingLevel, Paragraph, Table, TableCell, TableRow, TextRun } from "docx";

export async function readDocumentText(filePath: string): Promise<string> {
  const result = await mammoth.extractRawText({ path: filePath });
  return result.value;
}

export async function writeDocument(filePath: string, document: Document): Promise<void> {
  await saveDocument(filePath, await Packer.toBuffer(document));
}

export async function fillDocumentTemplate(
  templatePath: string,
  filePath: string,
  values: Readonly<Record<string, string>>,
): Promise<void> {
  const data = await readFile(templatePath);
  const patches = Object.fromEntries(Object.entries(values).map(([name, value]) => [
    name,
    { type: PatchType.PARAGRAPH, children: [new TextRun(value)] },
  ]));
  const contents = await patchDocument({ data, patches, outputType: "nodebuffer", keepOriginalStyles: true });
  await saveDocument(filePath, contents);
}

async function saveDocument(filePath: string, contents: Uint8Array): Promise<void> {
  const directory = await mkdtemp(join(dirname(filePath), ".deskmvc-docs-"));
  const temporaryPath = join(directory, "document.docx");

  try {
    await writeFile(temporaryPath, contents, { mode: 0o600 });
    await rename(temporaryPath, filePath);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
