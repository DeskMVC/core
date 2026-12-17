# Printing

Electron can list OS printers and send the contents of a window to its print workflow. The plugin wraps those operations so models can use a Promise for print success or failure. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop invoice or report view can let users select a device before printing. Listing printers first lets the UI handle an empty device list without attempting a print job.

## Install

```sh
npm install @deskmvc/printing
```

## Usage

Call the example with a ready Electron `appWindow` in the main process. It lists devices without submitting a job.

```ts
import { listPrinters } from "@deskmvc/printing";

console.log((await listPrinters(appWindow.webContents)).map((printer) => printer.name));
```

Pass an existing Electron BrowserWindow from the main process after it is ready. The result lists names known to the OS.
