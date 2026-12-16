import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  BarChart, ChartJS, DoughnutChart, LineChart, PieChart,
} from "../packages/plugins/ui-charts/src/index.ts";

test("the charts plugin registers every supported chart and renders an accessible canvas", () => {
  for (const [type, component] of [
    ["bar", BarChart], ["line", LineChart], ["pie", PieChart], ["doughnut", DoughnutChart],
  ]) {
    assert.equal(ChartJS.registry.getController(type).id, type);
    const html = renderToStaticMarkup(createElement(component, {
      data: { labels: ["April"], datasets: [{ data: [7] }] },
      label: "April sales",
      description: "Seven sales in April.",
      height: 200,
    }));
    const descriptionId = html.match(/aria-describedby="([^"]+)"/)?.[1];
    assert.ok(descriptionId);
    assert.match(html, /<canvas[^>]*role="img"[^>]*aria-label="April sales"/);
    assert.ok(html.includes(`id="${descriptionId}">Seven sales in April.`));
    assert.match(html, /height:200px/);
  }
});
