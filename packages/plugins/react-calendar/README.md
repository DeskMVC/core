# React Calendar

FullCalendar displays events in calendar views. Plugins define available views and behavior, such as a month grid or time slots. The DeskMVC package makes these tools available to a React renderer.

## Why use it

A scheduling screen can show upcoming appointments, stock counts, or maintenance tasks from the same app model. The view's time-zone policy matters when events come from several locations.

## Install

```sh
npm install @deskmvc/react-calendar
```

## Usage

The sample loads the month-grid plugin and supplies an explicit initial date and one event.

```ts
import { Calendar, dayGrid } from "@deskmvc/react-calendar";

import { createElement } from "react";
export const Schedule = () =>
  createElement(Calendar, {
    plugins: [dayGrid],
    initialView: "dayGridMonth",
    initialDate: "2026-12-01",
    events: [{ title: "Stock count", start: "2026-12-04" }],
  });
```

The calendar opens in December 2026 and shows a stock count on the fourth.
