# React Maps

MapLibre GL draws interactive maps from a style definition and map data. The React wrapper passes map settings and overlays through React components. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A desktop asset tracker can place equipment or deliveries on a map while leaving the underlying records in the app's model. The chosen style determines which tile sources the map requests.

## Install

```sh
npm install @deskmvc/react-maps
```

## Usage

Load `@deskmvc/react-maps/styles.css` and serve a valid MapLibre style at `/map-style.json` with accessible tile sources.

```ts
import { Map } from "@deskmvc/react-maps";

import { createElement } from "react";
export const InventoryMap = () =>
  createElement(Map, {
    initialViewState: { longitude: -122.4, latitude: 37.8, zoom: 10 },
    mapStyle: "/map-style.json",
    style: { height: 400 },
  });
```

Host an authorized MapLibre style and tiles and load @deskmvc/react-maps/styles.css. The map starts centered on the specified coordinates.
