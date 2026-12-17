# React 3D

React Three Fiber uses React components to describe a Three.js scene. A scene contains objects, a camera, and optionally controls for changing the viewpoint. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A product preview can let users examine a model from different angles. Start with a simple scene so you can verify the renderer and controls before loading large assets.

## Install

```sh
npm install @deskmvc/react-3d
```

## Usage

The example uses a cube with a normal-based material and orbit controls. Place it in a container with a visible size on a machine with WebGL support.

```ts
import { Canvas, OrbitControls } from "@deskmvc/react-3d";

import { createElement } from "react";
export const Scene = () =>
  createElement(
    Canvas,
    null,
    createElement("mesh", null, createElement("boxGeometry"), createElement("meshNormalMaterial")),
    createElement(OrbitControls),
  );
```

The view renders a colored cube and supports orbiting the camera.
