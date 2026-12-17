# Parquet

Parquet stores a typed dataset by column in a file. Analytical tools use it to exchange data efficiently and often read only selected columns. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop data viewer can open an exported dataset without connecting to a database. Keeping the file format intact can preserve column types when you send the dataset to another tool.

## Install

```sh
npm install @deskmvc/parquet
```

## Usage

Set `filePath` to a supported Parquet file. The sample slices the decoded rows for display after reading them. For larger files, configure bounded reads instead.

```ts
import { asyncBufferFromFile, parquetReadObjects } from "@deskmvc/parquet";

const file = await asyncBufferFromFile(filePath);
console.log((await parquetReadObjects({ file })).slice(0, 5));
```

Pass a path to a supported Parquet file. The example prints up to five records decoded from this column-based data format.
