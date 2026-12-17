# React Spreadsheet

React Spreadsheet displays a two-dimensional array as editable cells. The app supplies the initial cell data and decides what to do when users edit it. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A small stock-count sheet can support quick entry across rows and columns. Keep saving and validation in the app so editing a cell can be handled consistently with other forms.

## Install

```sh
npm install @deskmvc/react-spreadsheet
```

## Usage

The example creates one row with a label and a numeric value, represented by individual cell objects.

```ts
import { Spreadsheet } from "@deskmvc/react-spreadsheet";

import { createElement } from "react";
export const Inventory = () =>
  createElement(Spreadsheet, { data: [[{ value: "Notebook" }, { value: 4 }]] });
```

The view displays two editable cells. Use onChange to persist edits in your model.
