# Archives

ZIP and TAR bundle named files into an archive. Gzip compresses a byte stream and is commonly combined with TAR. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An export feature can collect related reports into one download. When importing an archive, inspect entries and keep extracted paths inside the destination directory chosen by the user.

## Install

```sh
npm install @deskmvc/archive
```

## Usage

The sample builds a ZIP in memory from one named text entry.

```ts
import { zipSync, strToU8 } from "@deskmvc/archive";

const bytes = zipSync({ "notes.txt": strToU8("Four notebooks.") });
```

Save the bytes to a ZIP file containing notes.txt. Use tar's file APIs for TAR archives and Node streams for gzip.
