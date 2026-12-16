# Chart Gallery

The dashboard shows four charts for a sample support team. Use the sidebar to switch between the dashboard and dedicated Line, Bar, Doughnut, and Pie pages. Change **Weekly range** to update the line and bar charts. The doughnut and pie charts show the May breakdown.

From the Core checkout, install workspace dependencies and run:

```sh
pnpm install
pnpm --filter @deskmvc/chart-gallery dev
```

You can also select `chart-gallery` from `pnpm cli example`. Run `pnpm --filter @deskmvc/chart-gallery build` to build without launching Electron.

The controller reads sample data from the model and sends it to the React view. The view owns the range control and passes typed chart data to [`@deskmvc/ui-charts`](../../packages/plugins/ui-charts/README.md).
