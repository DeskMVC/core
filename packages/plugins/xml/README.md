# XML

XML represents structured information with nested elements and attributes. This package parses XML into JavaScript, checks syntax, and builds XML from data. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop importer can read a vendor's XML export and map its fields to the app's own records. Keeping entity processing off is appropriate when the file only contains literal values.

## Install

```sh
npm install @deskmvc/xml
```

## Usage

The sample contains one item with a nested name. The parser exposes that name as a property.

```ts
import { XMLParser } from "@deskmvc/xml";

const parser = new XMLParser({ processEntities: false });
console.log(parser.parse("<item><name>Notebook</name></item>").item.name);
```

The output is Notebook. Use XMLValidator.validate when you need to check document syntax.
