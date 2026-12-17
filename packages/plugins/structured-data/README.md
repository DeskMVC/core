# Structured Data

YAML, TOML, and INI are text formats for storing named configuration settings. This package exposes readers and writers for all three. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An app can accept settings exported by other tools and present them in one form. The conversion works on settings values. Comments and file layout can require separate handling if you need to preserve them.

## Install

```sh
npm install @deskmvc/structured-data
```

## Usage

The input is a YAML setting called `theme`. Parse it into JavaScript and serialize it as TOML.

```ts
import { parseYAML, stringifyTOML } from "@deskmvc/structured-data";

console.log(stringifyTOML(parseYAML("theme: dark")));
```

The output is a TOML assignment for the same theme setting.
