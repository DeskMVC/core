# TypeScript

The TypeScript compiler and ts-morph can read source code as a syntax tree. A syntax tree represents declarations, expressions, and statements as objects. The DeskMVC package makes these tools available to a main-process model.

## Why use it

A desktop code browser can locate exported names and help users navigate a project without evaluating its code. An in-memory project lets you try the same operations on text that has not been saved.

## Install

```sh
npm install @deskmvc/typescript
```

## Usage

The example creates an in-memory file with one constant and looks up its declaration by name.

```ts
import { Project } from "@deskmvc/typescript";

const project = new Project({ useInMemoryFileSystem: true });
const file = project.createSourceFile("model.ts", "export const count = 3");
console.log(file.getVariableDeclarationOrThrow("count").getName());
```

The output is count, the declaration name found in the syntax tree.
