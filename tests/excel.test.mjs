import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createWorkbook, readWorkbook, writeWorkbook } from "../packages/plugins/excel/src/index.ts";

async function temporaryDirectory(t) {
  const directory = await mkdtemp(join(tmpdir(), "deskmvc-excel-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test("creates, reads, and updates an XLSX workbook", async t => {
  const file = join(await temporaryDirectory(t), "inventory.xlsx");
  const workbook = createWorkbook();
  const sheet = workbook.addWorksheet("Inventory");
  const date = new Date("2026-12-16T00:00:00.000Z");
  sheet.addRow(["Notebook", 4, true, date]);
  sheet.getCell("A1").font = { bold: true };
  sheet.getCell("B2").value = { formula: "B1*2", result: 8 };
  workbook.addWorksheet("Notes").getCell("A1").value = "Initial stock";
  await writeWorkbook(file, workbook);

  const loaded = await readWorkbook(file);
  const inventory = loaded.getWorksheet("Inventory");
  assert.deepEqual(inventory.getRow(1).values.slice(1), ["Notebook", 4, true, date]);
  assert.equal(inventory.getCell("A1").font.bold, true);
  assert.deepEqual(inventory.getCell("B2").value, { formula: "B1*2", result: 8 });

  inventory.getCell("B1").value = 5;
  inventory.getCell("B2").value = { formula: "B1*2", result: 10 };
  await writeWorkbook(file, loaded);
  const updated = await readWorkbook(file);
  assert.equal(updated.getWorksheet("Inventory").getCell("B1").value, 5);
  assert.equal(updated.getWorksheet("Notes").getCell("A1").value, "Initial stock");
});

test("failed saves leave the existing destination and clean up temporary files", async t => {
  const directory = await temporaryDirectory(t);
  const file = join(directory, "inventory.xlsx");
  const workbook = createWorkbook();
  workbook.addWorksheet("Inventory").getCell("A1").value = 4;
  await writeWorkbook(file, workbook);
  const original = await readFile(file);

  const failure = new Error("Cannot serialize");
  workbook.xlsx.writeBuffer = async () => { throw failure; };
  await assert.rejects(writeWorkbook(file, workbook), failure);
  assert.deepEqual(await readFile(file), original);
  assert.deepEqual(await readdir(directory), ["inventory.xlsx"]);

  const existingDirectory = join(directory, "folder.xlsx");
  await mkdir(existingDirectory);
  await assert.rejects(writeWorkbook(existingDirectory, await readWorkbook(file)));
  assert.deepEqual((await readdir(directory)).sort(), ["folder.xlsx", "inventory.xlsx"]);
});

test("rejects missing and invalid workbook files", async t => {
  const file = join(await temporaryDirectory(t), "invalid.xlsx");
  await assert.rejects(readWorkbook(file));
  await writeFile(file, "invalid XLSX");
  await assert.rejects(readWorkbook(file));
});
