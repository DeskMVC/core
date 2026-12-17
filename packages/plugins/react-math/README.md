# React Math

KaTeX converts mathematical notation written in TeX syntax into typeset content. The React wrappers render equations inline or as separate blocks. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A technical report preview can display formulas using the same source notation users store in notes. Local styles and fonts keep the rendering consistent in packaged apps.

## Install

```sh
npm install @deskmvc/react-math
```

## Usage

Load `@deskmvc/react-math/styles.css`. The example renders a short equation on its own line.

```ts
import { BlockMath } from "@deskmvc/react-math";

import { createElement } from "react";
export const Formula = () => createElement(BlockMath, { math: "x^2+y^2=z^2" });
```

Load @deskmvc/react-math/styles.css for the accompanying fonts and layout styles. The view displays the expression as block math.
