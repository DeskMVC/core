# React Code Editor

Monaco is a source editor with syntax highlighting and language features. Its React wrapper mounts the editor in a view and gives it inputs such as a language and starting text. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A desktop config editor can show source formatting and feedback while users change structured settings. A local Monaco bundle keeps the feature usable in an app that cannot load assets from a CDN.

## Install

```sh
npm install @deskmvc/react-code-editor
```

## Usage

The example mounts a 300-pixel-high editor with an empty JSON object. Configure the loader's asset location when packaging the editor.

```ts
import { Editor } from "@deskmvc/react-code-editor";

import { createElement } from "react";
export const ConfigEditor = () =>
  createElement(Editor, { height: 300, defaultLanguage: "json", defaultValue: "{}" });
```

The example renders a JSON editor. Configure the loader with local Monaco assets when the app runs offline.
