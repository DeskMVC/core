import { useId, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

export type Size = "sm" | "md" | "lg";
export type Space = "none" | "xs" | "sm" | "md" | "lg" | "xl";
type Align = "start" | "center" | "end" | "stretch";
type Children = { children?: ReactNode };
type LayoutProps = Children & {
  gap?: Space;
  padding?: Space;
  align?: Align;
  justify?: "start" | "center" | "end" | "between";
  overflow?: "auto" | "hidden" | "visible";
  grow?: boolean;
};

const alignment = { start: "flex-start", center: "center", end: "flex-end", stretch: "stretch" };
function Layout({ kind, children, gap = "md", padding, align, justify, overflow, grow, columns, wrap }:
  LayoutProps & { kind: string; columns?: 1 | 2 | 3 | 4; wrap?: boolean }) {
  const style = {
    "--ui-gap": `var(--ui-space-${gap})`,
    "--ui-pad": padding && `var(--ui-space-${padding})`,
    "--ui-columns": columns,
    alignItems: align && alignment[align],
    justifyContent: justify === "between" ? "space-between" : justify && alignment[justify],
    overflow,
    flex: grow ? "1 1 0" : undefined,
    flexWrap: wrap ? "wrap" : undefined,
  } as CSSProperties;
  return <div className={`ui-layout ui-${kind}`} style={style}>{children}</div>;
}

/** A generic container with token-based padding. */
export function Box(props: LayoutProps) { return <Layout {...props} kind="box" />; }
/** A vertical stack of related content. */
export function Stack(props: LayoutProps) { return <Layout {...props} kind="column" />; }
/** A horizontal arrangement with optional wrapping. */
export function Row(props: LayoutProps & { wrap?: boolean }) { return <Layout {...props} kind="row" />; }
/** A vertical layout for a region. */
export function Column(props: LayoutProps) { return <Layout {...props} kind="column" />; }
/** An equal-column grid that reduces columns in narrow containers. */
export function Grid({ columns = 2, ...props }: LayoutProps & { columns?: 1 | 2 | 3 | 4 }) {
  return <Layout {...props} kind="grid" columns={columns} />;
}
/** An independently scrollable, keyboard-focusable region. */
export function ScrollArea({ children, label = "Scrollable content", header }: Children & { label?: string; header?: ReactNode }) {
  return <div className="ui-scroll" tabIndex={0} role="region" aria-label={label}>
    {header != null && <div className="ui-scroll-header">{header}</div>}{children}
  </div>;
}
/** A padded content area with a readable maximum width. */
export function Container({ children, width = "wide" }: Children & { width?: "reading" | "wide" | "full" }) {
  return <div className="ui-container" data-width={width}>{children}</div>;
}
/** A titled section for related content. */
export function Section({ title, children }: Children & { title?: string }) {
  const id = useId();
  return <section className="ui-section" aria-labelledby={title ? id : undefined}>
    {title && <h2 id={id}>{title}</h2>}{children}
  </section>;
}
/** Flexible space that separates groups in a row or stack. */
export function Spacer() { return <span className="ui-spacer" aria-hidden="true" />; }
/** A horizontal or vertical separator. */
export function Divider({ orientation = "horizontal" }: { orientation?: "horizontal" | "vertical" }) {
  return <div className="ui-divider" role="separator" aria-orientation={orientation} data-orientation={orientation} />;
}

export type SplitPaneProps = {
  first: ReactNode;
  second: ReactNode;
  orientation?: "horizontal" | "vertical";
  initial?: number;
  label?: string;
  value?: number;
  onResize?: (size: number) => void;
  unit?: "percent" | "px";
  min?: number;
  max?: number;
  collapsed?: "first" | "second";
  sizedPane?: "first" | "second";
};



/** A split with a pointer-draggable and keyboard-operated divider. */
export function SplitPane({ first, second, orientation = "horizontal", initial = 50,
  label = "Resize panes", value, onResize, unit = "percent", min = unit === "px" ? 0 : 10,
  max = unit === "px" ? 2000 : 90, collapsed, sizedPane = "first" }: SplitPaneProps) {
  function clamp(value: number) { return Math.round(Math.min(max, Math.max(min, Number.isFinite(value) ? value : 50))); }
  const [position, setPosition] = useState(clamp(initial));
  const percent = clamp(value ?? position);
  const horizontal = orientation === "horizontal";
  function update(next: number) {
    const result = clamp(next);
    if (value === undefined) setPosition(result);
    onResize?.(result);
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const bounds = event.currentTarget.parentElement!.getBoundingClientRect();
    const total = horizontal ? bounds.width : bounds.height;
    const start = horizontal ? event.clientX - bounds.left : event.clientY - bounds.top;
    const offset = sizedPane === "first" ? start : total - start;
    if (total > 0) update(unit === "px" ? offset : offset / total * 100);
  }
  function key(event: KeyboardEvent<HTMLDivElement>) {
    const decrement = horizontal ? "ArrowLeft" : "ArrowUp";
    const increment = horizontal ? "ArrowRight" : "ArrowDown";
    if (![decrement, increment, "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const step = (event.shiftKey ? 10 : 2) * (unit === "px" ? 5 : 1);
    update(event.key === "Home" ? min : event.key === "End" ? max : percent + (event.key === decrement ? -step : step) * (sizedPane === "first" ? 1 : -1));
  }
  return <div className="ui-split" data-orientation={orientation} data-collapsed={collapsed} data-sized-pane={sizedPane} style={{ "--ui-split": `${percent}${unit === "px" ? "px" : "%"}` } as CSSProperties}>
    <div className="ui-pane">{first}</div>
    <div className="ui-sash" role="separator" aria-label={label} aria-orientation={horizontal ? "vertical" : "horizontal"}
      aria-valuenow={percent} aria-valuemin={min} aria-valuemax={max} tabIndex={0}
      onKeyDown={key} onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
      onPointerMove={move} />
    <div className="ui-pane">{second}</div>
  </div>;
}
