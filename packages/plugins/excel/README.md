# Excel

An Excel workbook organizes data into worksheets with rows, columns, and cells. Use this plugin from a DeskMVC main-process model to turn app data into a workbook users can open in Excel, or load a workbook and change specific cells. For example, export inventory counts and update the saved quantities as stock changes.

## Why use it

An inventory app can export counts in a format coworkers already use, then open a workbook later to update selected cells. A workbook can keep separate worksheets for different groups without splitting them into separate files.

## Install

```sh
pnpm add @deskmvc/excel
```

## Usage

Use the plugin in an Electron main-process model or controller. Pass a filesystem path, such as one selected in an Open or Save dialog. The destination directory must already exist.

```ts
import { createWorkbook, readWorkbook, writeWorkbook } from "@deskmvc/excel";

const workbook = createWorkbook();
const sheet = workbook.addWorksheet("Inventory");
sheet.addRows([
  ["Item", "Quantity"],
  ["Notebook", 4],
]);
await writeWorkbook("inventory.xlsx", workbook);

const existing = await readWorkbook("inventory.xlsx");
const inventory = existing.getWorksheet("Inventory");
if (!inventory) throw new Error("Inventory worksheet is missing");

inventory.getCell("B2").value = 5;
await writeWorkbook("inventory.xlsx", existing);
```

The example creates an Inventory sheet with a quantity of 4, then opens the file and changes that quantity to 5. The workbook can be reopened in Excel with the updated cell.

## Workbook API

The plugin returns an [ExcelJS workbook](https://github.com/exceljs/exceljs#interface) with access to worksheets, typed cell values, styles, and formulas. ExcelJS stores formulas and their cached results. Formula recalculation is left to spreadsheet software.

Both file operations use the modern .xlsx format. Legacy .xls files and macro-enabled workbooks are outside the plugin's supported formats. Workbooks are loaded in memory. Saving replaces the destination after the new workbook has been written successfully.
