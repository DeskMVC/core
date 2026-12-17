# Geospatial

Turf measures and analyzes geographic features expressed in GeoJSON. Proj4 converts coordinates between coordinate systems. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An asset map can estimate travel-independent distance from a site to nearby records. Ensure the input points use the expected coordinate system before comparing them.

## Install

```sh
npm install @deskmvc/geospatial
```

## Usage

The sample uses longitude and latitude for two points near San Francisco. Their west-to-east separation is one tenth of a degree of longitude.

```ts
import { point, distance } from "@deskmvc/geospatial";

const west = point([-122.4, 37.8]);
const east = point([-122.3, 37.8]);
console.log(distance(west, east, { units: "kilometers" }));
```

The result is approximately 8.8 kilometers. Longitude comes before latitude in the input arrays.
