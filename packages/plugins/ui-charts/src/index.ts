import { createElement, useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart as ChartJS, Colors,
  DoughnutController, Legend, LinearScale, LineController, LineElement, PieController,
  PointElement, Tooltip, type ChartData, type ChartOptions,
} from "chart.js";
import { Chart } from "react-chartjs-2";

ChartJS.register(
  ArcElement, BarController, BarElement, CategoryScale, Colors, DoughnutController,
  Legend, LinearScale, LineController, LineElement, PieController, PointElement, Tooltip,
);

export { ChartJS };
export type { ChartData, ChartOptions } from "chart.js";
type SupportedChart = "line" | "bar" | "pie" | "doughnut";

export interface ChartProps<T extends SupportedChart> {
  data: ChartData<T>;
  options?: ChartOptions<T>;
  label: string;
  description?: ReactNode;
  height?: number | string;
  className?: string;
}

function ChartView<T extends SupportedChart>({
  type, data, options, label, description, height = 280, className,
}: ChartProps<T> & { type: T }) {
  const container = useRef<HTMLDivElement>(null);
  const descriptionId = useId();
  const [theme, setTheme] = useState<{ color?: string; borderColor?: string }>({});

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const view = element.ownerDocument.defaultView;
    if (!view) return;

    const syncTheme = () => {
      const styles = view.getComputedStyle(element);
      const color = styles.getPropertyValue("--ui-text").trim() || styles.color;
      const borderColor = styles.getPropertyValue("--ui-border").trim() || undefined;
      setTheme(previous => previous.color === color && previous.borderColor === borderColor
        ? previous : { color, borderColor });
    };

    syncTheme();
    const observer = new MutationObserver(syncTheme);
    for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
      observer.observe(ancestor, { attributes: true });
    }
    const preference = view.matchMedia("(prefers-color-scheme: dark)");
    preference.addEventListener("change", syncTheme);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", syncTheme);
    };
  }, []);

  const chartOptions = {
    ...theme,
    responsive: true,
    maintainAspectRatio: false,
    ...options,
  } as ChartOptions<T>;

  if (type === "line" || type === "bar") {
    const cartesian = chartOptions as NonNullable<ChartOptions<"line" | "bar">>;
    const scales = cartesian.scales ?? {};
    cartesian.scales = Object.fromEntries(
      [...new Set(["x", "y", ...Object.keys(scales)])].map(axis => {
        const scale = scales[axis];
        return [axis, {
          ...scale,
          ticks: { color: theme.color, ...scale?.ticks },
          grid: { color: theme.borderColor, ...scale?.grid },
        }];
      }),
    );
  }
  const hasDescription = description != null && description !== false;
  return createElement("div", { className },
    createElement("div", { ref: container, style: { position: "relative", minWidth: 0, height } },
      createElement(Chart<T>, {
        type,
        data,
        options: chartOptions,
        role: "img",
        "aria-label": label,
        "aria-describedby": hasDescription ? descriptionId : undefined,
      }),
    ),
    hasDescription ? createElement("div", { id: descriptionId }, description) : null,
  );
}

export function LineChart(props: ChartProps<"line">) {
  return createElement(ChartView<"line">, { ...props, type: "line" });
}

export function BarChart(props: ChartProps<"bar">) {
  return createElement(ChartView<"bar">, { ...props, type: "bar" });
}

export function PieChart(props: ChartProps<"pie">) {
  return createElement(ChartView<"pie">, { ...props, type: "pie" });
}

export function DoughnutChart(props: ChartProps<"doughnut">) {
  return createElement(ChartView<"doughnut">, { ...props, type: "doughnut" });
}
