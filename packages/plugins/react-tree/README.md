# React Tree

React Arborist displays nested data as an interactive tree. Each entry has an ID, and children form the next level of the hierarchy. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A project sidebar can show folders and files while keeping nested records in the app's model. Stable IDs let the app track which item the user selected.

## Install

```sh
npm install @deskmvc/react-tree
```

## Usage

The example supplies one parent called Reports and one child called Daily.

```ts
import { Tree } from "@deskmvc/react-tree";

import { createElement } from "react";
export const Folders = () =>
  createElement(Tree, {
    data: [{ id: "root", name: "Reports", children: [{ id: "daily", name: "Daily" }] }],
  });
```

The view shows the Reports hierarchy with Daily as a child.
