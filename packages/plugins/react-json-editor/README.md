# React JSON Editor

Vanilla JSONEditor mounts an editor into a DOM element. It presents structured JSON as navigable data that can be inspected and modified. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A desktop settings app can expose nested configuration as editable properties and validate it before saving. Mount the editor when the React container is available and release it when the view closes.

## Install

```sh
npm install @deskmvc/react-json-editor
```

## Usage

Set `container` to an existing DOM element, such as a React ref after mount. The sample supplies a JavaScript object as its initial content.

```ts
import { createJSONEditor } from "@deskmvc/react-json-editor";

const editor = createJSONEditor({ target: container, props: { content: { json: { count: 4 } } } });
```

The editor attaches to a rendered DOM container and displays the count. Destroy it when the owning React view unmounts.
