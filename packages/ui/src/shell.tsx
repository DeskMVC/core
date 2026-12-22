import { useEffect, useState, type ReactNode } from "react";
import { SplitPane, type SplitPaneProps } from "./layout";
import { IconButton } from "./controls";

export type ApplicationShellProps = {
  children?: ReactNode;
  titleBar?: ReactNode;
  menuBar?: ReactNode;
  activityBar?: ReactNode;
  primarySidebar?: ReactNode;
  secondarySidebar?: ReactNode;
  tabBar?: ReactNode;
  breadcrumbs?: ReactNode;
  toolbar?: ReactNode;
  bottomPanel?: ReactNode;
  statusBar?: ReactNode;
  layoutKey?: string;
  layout?: ApplicationShellLayout;
  defaultLayout?: Partial<ApplicationShellLayout>;
  onLayoutChange?: (layout: ApplicationShellLayout) => void;
  persistence?: { load(): Partial<ApplicationShellLayout>; save(layout: ApplicationShellLayout): void };
  paneSizing?: Partial<Record<"primary" | "secondary" | "bottom", Pick<SplitPaneProps, "unit" | "min" | "max" | "sizedPane">>>;
};

const initialLayout = { primary: true, secondary: true, bottom: true, primarySize: 22, secondarySize: 76, bottomSize: 72 };
export type ApplicationShellLayout = typeof initialLayout;
type Layout = ApplicationShellLayout;
function loadLayout(key?: string, defaults?: Partial<Layout>, persistence?: ApplicationShellProps["persistence"]): Layout {
  const layout = { ...initialLayout, ...defaults };
  try {
    const saved = persistence ? persistence.load() : key && typeof localStorage !== "undefined" ? JSON.parse(localStorage.getItem(key) ?? "null") : null;
    for (const field of ["primary", "secondary", "bottom"] as const) {
      if (typeof saved?.[field] === "boolean") layout[field] = saved[field];
    }
    for (const field of ["primarySize", "secondarySize", "bottomSize"] as const) {
      if (typeof saved?.[field] === "number" && Number.isFinite(saved[field])) layout[field] = saved[field];
    }
    return layout;
  } catch {
    return layout;
  }
}

function Slot({ name, children }: { name: string; children?: ReactNode }) {
  return children == null ? null : <div className="ui-shell-slot" data-region={name}>{children}</div>;
}

/** An optional-region desktop shell with resizable, collapsible, persistent panes. */
export function ApplicationShell({ children, titleBar, menuBar, activityBar, primarySidebar, secondarySidebar,
  tabBar, breadcrumbs, toolbar, bottomPanel, statusBar, layoutKey, layout: controlledLayout, defaultLayout, onLayoutChange, persistence, paneSizing }: ApplicationShellProps) {
  const [localLayout, setLocalLayout] = useState(() => loadLayout(layoutKey, defaultLayout, persistence));
  const layout = controlledLayout ?? localLayout;
  function setLayout(update: (current: Layout) => Layout) {
    const next = update(layout);
    if (controlledLayout === undefined) setLocalLayout(next);
    onLayoutChange?.(next);
  }
  useEffect(() => {
    if (persistence) {
      try { persistence.save(layout); } catch { /* Persistence can be unavailable. */ }
    }
    else if (layoutKey) {
      try { localStorage.setItem(layoutKey, JSON.stringify(layout)); } catch { /* Storage can be disabled. */ }
    }
  }, [layout, layoutKey, persistence]);

  const controls = [
    { key: "primary", content: primarySidebar, name: "Primary sidebar" },
    { key: "secondary", content: secondarySidebar, name: "Secondary sidebar" },
    { key: "bottom", content: bottomPanel, name: "Bottom panel" },
  ] as const;

  const workspace = <main className="ui-workspace">
    <Slot name="tabs">{tabBar}</Slot><Slot name="breadcrumbs">{breadcrumbs}</Slot><Slot name="toolbar">{toolbar}</Slot>
    <div className="ui-workspace-content">{children}</div>
  </main>;
  const center = secondarySidebar && layout.secondary ? <SplitPane first={workspace}
    second={<aside className="ui-shell-aside" aria-label="Secondary sidebar">{secondarySidebar}</aside>}
    {...paneSizing?.secondary} label="Resize secondary sidebar" value={layout.secondarySize}
    onResize={secondarySize => setLayout(current => ({ ...current, secondarySize }))} /> : workspace;
  const sides = primarySidebar && layout.primary ? <SplitPane first={<aside className="ui-shell-aside" aria-label="Primary sidebar">
    {primarySidebar}</aside>} second={center} {...paneSizing?.primary} label="Resize primary sidebar" value={layout.primarySize}
    onResize={primarySize => setLayout(current => ({ ...current, primarySize }))} /> : center;
  const body = bottomPanel && layout.bottom ? <SplitPane orientation="vertical" first={sides}
    second={<section className="ui-shell-aside" aria-label="Bottom panel">{bottomPanel}</section>}
    {...paneSizing?.bottom} label="Resize bottom panel" value={layout.bottomSize}
    onResize={bottomSize => setLayout(current => ({ ...current, bottomSize }))} /> : sides;

  return <div className="ui-shell">
    <Slot name="title">{titleBar}</Slot><Slot name="menu">{menuBar}</Slot>
    <div className="ui-shell-body"><Slot name="activity">{activityBar}</Slot><div className="ui-shell-main">{body}</div></div>
    {(statusBar || controls.some(control => control.content)) && <div className="ui-shell-status">
      <div>{statusBar}</div>
      {controls.filter(control => control.content).map(({ key, name }) => <IconButton key={key}
        icon="panel" size="sm" label={`${layout[key] ? "Hide" : "Show"} ${name.toLowerCase()}`} selected={layout[key]}
        onClick={() => setLayout(current => ({ ...current, [key]: !current[key] }))} />)}
    </div>}
  </div>;
}
