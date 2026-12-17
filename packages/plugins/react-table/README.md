# React Table

TanStack Table manages table state and leaves the HTML and styling to your React view. TanStack Virtual calculates which rows should be rendered within a scroll area. The DeskMVC package makes these tools available to a React renderer.

## Why use it

This combination suits a custom table that must follow the app's design and still handle many rows. A virtual list renders only the visible portion, reducing the number of DOM elements React must update.

## Install

```sh
npm install @deskmvc/react-table
```

## Usage

Call this hook from a React table component with the total row count and the element that scrolls. The sample estimates each row at 32 pixels.

```ts
import { useVirtualizer } from "@deskmvc/react-table";

export function useInventoryRows(count: number, element: HTMLElement | null) {
  return useVirtualizer({ count, getScrollElement: () => element, estimateSize: () => 32 });
}
```

Use the returned virtual items to render just the visible rows inside a scroll container. The table namespace supplies the underlying data-table tools.
