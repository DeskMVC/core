# React Data Grid

React Data Grid is a ready-made table component with columns, row navigation, and optional cell editors. The view receives the rows as React props. The DeskMVC package makes these tools available to a React renderer.

## Why use it

Use it when an inventory screen needs spreadsheet-like navigation but keeps its records in your own controller and model. Define an explicit column set so users see the fields they need.

## Install

```sh
npm install @deskmvc/react-data-grid
```

## Usage

Load `@deskmvc/react-data-grid/styles.css` in the renderer. The example renders a single record with a visible Name column.

```ts
import { DataGrid } from "@deskmvc/react-data-grid";

import { createElement } from "react";
const columns = [{ key: "name", name: "Name" }];
const rows = [{ id: 1, name: "Notebook" }];
export const InventoryGrid = () => createElement(DataGrid, { columns, rows });
```

The grid displays one inventory row. Load @deskmvc/react-data-grid/styles.css and provide onRowsChange when enabling editors.
