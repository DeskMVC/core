# Mathematics

Math.js provides numeric operations and units of measurement. A unit value carries a quantity and its unit so it can be converted to another compatible unit. The DeskMVC package makes these tools available to a main-process model.

## Why use it

An inventory form can let users enter dimensions in inches while saving centimeters for comparison. A shared conversion keeps the displayed and stored measurements consistent.

## Install

```sh
npm install @deskmvc/math
```

## Usage

The example converts a two-inch measurement to centimeters. Keep currency and rounding rules explicit in calculations involving money.

```ts
import { unit } from "@deskmvc/math";

console.log(unit(2, "inch").toNumber("cm"));
```

The conversion returns 5.08 centimeters.
