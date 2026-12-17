# Apache Arrow

Apache Arrow stores tabular values by column, with types for integers, text, and other data. Its IPC format lets tools exchange those typed columns. The DeskMVC package makes these tools available to a main-process model.

## Why use it

If a data pipeline already emits Arrow files, a DeskMVC viewer can preserve column types when loading the data. Column-based storage suits operations that work across one field at a time.

## Install

```sh
npm install @deskmvc/apache-arrow
```

## Usage

Create a two-row table from a typed integer array, serialize it to Arrow IPC bytes, and read those bytes back.

```ts
import { tableFromArrays, tableFromIPC, tableToIPC } from "@deskmvc/apache-arrow";

const table = tableFromArrays({ qty: Int32Array.of(2, 5) });
const restored = tableFromIPC(tableToIPC(table));
console.log(restored.numRows);
```

The result is 2. Arrow stores values together by column and can exchange that data through its IPC format.
