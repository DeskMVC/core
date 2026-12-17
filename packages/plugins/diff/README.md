# Diff

A diff describes changes between two inputs, such as lines inserted into a note or properties changed in a JSON object. This package offers text diffs and structured JSON diffs. The DeskMVC package makes these tools available to a main-process model.

## Why use it

Use a diff to show users what an import or an editor save would change before they accept it. Comparing JSON objects directly is useful when formatting differences are irrelevant.

## Install

```sh
npm install @deskmvc/diff
```

## Usage

The sample compares two one-line status messages. Each string includes a trailing newline.

```ts
import { diffLines } from "@deskmvc/diff";

console.log(diffLines("Open\n", "Closed\n"));
```

The result describes one removed line and one added line.
