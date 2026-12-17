# Data Frames

Arquero represents a dataset as a table with named columns. Its operations create filtered, transformed, or grouped views of the source data. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Use it after loading a spreadsheet or CSV to prepare a summary table for a dashboard. Keeping the original records lets the user change filters without importing the file again.

## Install

```sh
npm install @deskmvc/dataframe
```

## Usage

The sample makes a table from two records and filters on the numeric count.

```ts
import { from } from "@deskmvc/dataframe";

const data = from([{ count: 4 }, { count: 1 }]);
console.log(data.filter((row) => row.count > 2).objects());
```

The output contains the first record only. A table supports transforming and grouping many records without mutating the input array.
