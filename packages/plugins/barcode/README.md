# Barcodes and QR Codes

A barcode encodes an identifier as a pattern a scanner can read. This package can generate several barcode types and includes a decoder for supported formats. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop inventory app can print a label for a record and later identify the same record by scanning the label. Store a short, stable identifier so the label continues to work when the record name changes.

## Install

```sh
npm install @deskmvc/barcode
```

## Usage

The example encodes an inventory item ID in a QR code and creates a PNG in memory.

```ts
import { QRCode } from "@deskmvc/barcode";

const png = await QRCode.toBuffer("inventory:item-4");
```

The result contains PNG bytes for a QR code encoding the inventory item ID.
