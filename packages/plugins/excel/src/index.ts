import { mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import ExcelJS from "exceljs";
import type { Workbook } from "exceljs";

export type { CellValue, Workbook, Worksheet } from "exceljs";

export function createWorkbook(): Workbook {
  return new ExcelJS.Workbook();
}

export async function readWorkbook(filePath: string): Promise<Workbook> {
  const workbook = createWorkbook();
  await workbook.xlsx.readFile(filePath);
  return workbook;
}

export async function writeWorkbook(filePath: string, workbook: Workbook): Promise<void> {
  const directory = await mkdtemp(join(dirname(filePath), ".deskmvc-excel-"));
  const temporaryPath = join(directory, "workbook.xlsx");

  try {
    const contents = await workbook.xlsx.writeBuffer();
    await writeFile(temporaryPath, Buffer.from(contents), { mode: 0o600 });
    await rename(temporaryPath, filePath);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
