# React Charts

Charts make trends and comparisons visible at a glance. Use this plugin in a DeskMVC React renderer to plot information such as monthly revenue or the share of tasks in each status. It provides line, bar, pie, and doughnut charts backed by Chart.js.

## Why use it

A report with monthly figures becomes easier to scan when a chart shows the trend directly. The same React view can retain a textual description or data table for readers who cannot use the canvas.

## Install

```sh
npm install @deskmvc/ui-charts
```

## Usage

Set a chart height and place the component inside your DeskMVC theme. Provide a short accessible label and an optional description, such as a data summary or a table.

```ts
import { createElement } from "react";
import { BarChart, type ChartData } from "@deskmvc/ui-charts";

const revenue: ChartData<"bar"> = {
  labels: ["January", "February", "March"],
  datasets: [{ label: "Revenue", data: [18, 24, 30] }],
};

export function RevenueChart() {
  return createElement(BarChart, {
    data: revenue,
    label: "Revenue by month",
    description: "Monthly revenue increased from 18 in January to 30 in March.",
    height: 240,
    options: { scales: { y: { beginAtZero: true } } },
  });
}
```

The example displays three bars with heights of 18, 24, and 30. The accessible label and description explain the same trend to users who cannot see the canvas.

`LineChart`, `BarChart`, `PieChart`, and `DoughnutChart` accept Chart.js data and options typed for their respective chart types. Keep data fetching and transformations in your app. Pass updated data and options as React props.

By default the chart fills a dedicated container and uses the DeskMVC `--ui-text` and `--ui-border` tokens for canvas text and borders. Use the Chart.js `options` and dataset colors to customize the rendering. The plugin registers the controllers, elements, scales, legend, tooltip, and default colors for the four supported types. You don't need to import `chart.js/auto`; if you need an additional Chart.js feature, register it selectively using the plugin’s `ChartJS` export.
