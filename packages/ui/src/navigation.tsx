import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon, type IconName } from "./content";
import { Button, SearchInput } from "./controls";
import { Dialog } from "./feedback";
import { bottomClearance, opensUp } from "./popup-position.ts";

type Children = { children?: ReactNode };
/** A scrollable navigation region with an optional heading. */
export function Sidebar({ title, children, label }: Children & { title?: string; label?: string }) {
  return <nav className="ui-sidebar" aria-label={label ?? title ?? "Sidebar"}>
    {title && <h2>{title}</h2>}{children}
  </nav>;
}
/** A labeled collection of navigation items. */
export function NavigationList({ children, label }: Children & { label?: string }) {
  return <div className="ui-navigation" role="group" aria-label={label}>{children}</div>;
}
/** An action for navigating or selecting a destination. */
export function NavigationItem({ children, selected, disabled, icon, onClick, actions }: Children &
  { selected?: boolean; disabled?: boolean; icon?: IconName; onClick?: () => void; actions?: ReactNode }) {
  const item = <button className="ui-nav-item" type="button" aria-current={selected ? "page" : undefined}
    disabled={disabled} onClick={onClick}>{icon && <Icon name={icon} />}<span>{children}</span></button>;
  return actions == null ? item : <div className="ui-navigation-row">{item}<div className="ui-navigation-actions">{actions}</div></div>;
}

export type TreeItem = { id: string; label: string; icon?: IconName; children?: readonly TreeItem[] };
/** A hierarchy with independently selectable labels and keyboard-operable chevron handles. */
export function TreeView({ items, label = "Tree", selected, onSelect, onLabelClick, onHandleClick }: {
  items: readonly TreeItem[]; label?: string; selected?: string; onSelect?: (id: string) => void;
  onLabelClick?: (id: string) => void; onHandleClick?: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());

  function toggle(id: string) {
    setExpanded(previous => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
    onHandleClick?.(id);
    onSelect?.(id);
  }

  function branch(nodes: readonly TreeItem[], hidden = false) {
    return <ul className="ui-tree" hidden={hidden}>{nodes.map(node => {
      const open = expanded.has(node.id);
      return <li key={node.id}>
        <div className="ui-tree-row">
          {node.children ? <button className="ui-icon-button ui-tree-handle" type="button" aria-expanded={open}
            aria-label={`${open ? "Collapse" : "Expand"} ${node.label}`} title={`${open ? "Collapse" : "Expand"} ${node.label}`}
            onClick={() => toggle(node.id)}><Icon name="chevron" size="sm" /></button>
            : <span className="ui-tree-handle" aria-hidden="true" />}
          <NavigationItem icon={node.icon ?? (node.children ? "folder" : undefined)} selected={selected === node.id}
            onClick={() => { onLabelClick?.(node.id); onSelect?.(node.id); }}>{node.label}</NavigationItem>
        </div>
        {node.children && branch(node.children, !open)}
      </li>;
    })}</ul>;
  }
  return <div role="group" aria-label={label}>{branch(items)}</div>;
}

export type TabItem = { id: string; label: string; content?: ReactNode; disabled?: boolean };
/** An accessible tab strip and optional selected panel. */
export function Tabs({ items, value, onChange, label = "Tabs" }:
  { items: readonly TabItem[]; value?: string; onChange?: (value: string) => void; label?: string }) {
  const id = useId();
  const [current, setCurrent] = useState<string>();
  const enabled = items.filter(item => !item.disabled);
  const selected = enabled.find(item => item.id === (value ?? current)) ?? enabled[0];
  function choose(next: string) { if (value === undefined) setCurrent(next); onChange?.(next); }
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    const index = enabled.findIndex(item => item.id === selected?.id);
    const last = enabled.length - 1;
    const next = event.key === "ArrowRight" ? (index + 1) % enabled.length
      : event.key === "ArrowLeft" ? (index + last) % enabled.length
      : event.key === "Home" ? 0 : event.key === "End" ? last : -1;
    if (!enabled[next]) return;
    event.preventDefault();
    choose(enabled[next].id);
    event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")[next]?.focus();
  }
  return <div className="ui-tabs">
    <div className="ui-tab-list" role="tablist" aria-label={label} onKeyDown={keys}>
      {items.map(item => <button className="ui-tab" type="button" key={item.id} id={`${id}-${item.id}`} role="tab"
        disabled={item.disabled} aria-selected={selected?.id === item.id} tabIndex={selected?.id === item.id ? 0 : -1}
        aria-controls={item.content === undefined ? undefined : `${id}-panel-${item.id}`}
        onClick={() => choose(item.id)}>{item.label}</button>)}
    </div>
    {selected && selected.content !== undefined && <div className="ui-tab-panel" role="tabpanel"
      id={`${id}-panel-${selected.id}`} aria-labelledby={`${id}-${selected.id}`} tabIndex={0}>{selected.content}</div>}
  </div>;
}
/** Shows the hierarchy leading to the current location. */
export function Breadcrumbs({ items }: { items: readonly { label: string; onClick?: () => void }[] }) {
  return <nav className="ui-breadcrumbs" aria-label="Breadcrumbs"><ol>
    {items.map((item, index) => <li key={index}>
      {index > 0 && <Icon name="chevron" size="sm" />}
      {item.onClick && index < items.length - 1
        ? <button type="button" onClick={item.onClick}>{item.label}</button>
        : <span aria-current={index === items.length - 1 ? "page" : undefined}>{item.label}</span>}
    </li>)}</ol></nav>;
}

export type MenuItem = { id: string; label: string; shortcut?: string; icon?: IconName; disabled?: boolean; onSelect: () => void };
/** An action menu with directional keyboard navigation. */
export function Menu({ items, label = "Actions", onSelect }: {
  items: readonly MenuItem[]; label?: string; onSelect?: () => void;
}) {
  function key(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    if (!buttons.length) return;
    event.preventDefault();
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
      : event.key === "ArrowDown" ? (index + 1) % buttons.length : (index <= 0 ? buttons.length - 1 : index - 1);
    buttons[next]?.focus();
  }
  return <div className="ui-menu" role="menu" aria-label={label} onKeyDown={key}>
    {items.map(item => <button key={item.id} className="ui-nav-item" role="menuitem" type="button" disabled={item.disabled}
      onClick={() => { item.onSelect(); onSelect?.(); }}>
      {item.icon && <Icon name={item.icon} />}<span>{item.label}</span>{item.shortcut && <kbd>{item.shortcut}</kbd>}
    </button>)}
  </div>;
}
/** Opens an action menu from a button. */
export function DropdownMenu({ label, items, icon, disabled, showLabel = false }: {
  label: string; items: readonly MenuItem[]; icon?: IconName; disabled?: boolean; showLabel?: boolean;
}) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return <div className="ui-dropdown">
    <button className={icon && !showLabel ? "ui-icon-button" : "ui-button"} ref={trigger} type="button"
      disabled={disabled} popoverTarget={id} aria-haspopup="menu" aria-expanded={open}
      aria-label={icon ? label : undefined} title={icon ? label : undefined}>
      {icon && <Icon name={icon} />}{(!icon || showLabel) && label}
    </button>
    <div ref={menu} className="ui-flyout" id={id} popover="auto" onBeforeToggle={event => {
      if (event.newState === "open" && trigger.current) {
        event.currentTarget.toggleAttribute("data-open-up", opensUp(trigger.current));
      }
    }} onToggle={event => {
      setOpen(event.newState === "open");
      if (event.newState === "open") menu.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
    }}>
      <Menu items={items} label={label} onSelect={() => { menu.current?.hidePopover(); trigger.current?.focus(); }} />
    </div>
  </div>;
}
/** Opens actions at the pointer or keyboard context-menu location. */
export function ContextMenu({ children, items, label = "Context menu" }: Children & { items: readonly MenuItem[]; label?: string }) {
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLDivElement>(null);
  function open(x: number, y: number) {
    const element = menu.current;
    if (!element) return;
    const viewportHeight = element.ownerDocument.defaultView!.innerHeight;
    element.style.left = `clamp(0px, ${x}px, calc(100vw - min(220px, 100vw)))`;
    element.showPopover();
    const height = element.offsetHeight;
    const below = viewportHeight - y;
    const openAbove = y > below && (below <= bottomClearance || below < height);
    const top = openAbove ? y - height : Math.min(y, viewportHeight - height);
    element.style.top = `${Math.max(0, top)}px`;
    element.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus();
  }
  return <div ref={trigger} tabIndex={0} className="ui-context" aria-label={label}
    onContextMenu={event => { event.preventDefault(); open(event.clientX, event.clientY); }}
    onKeyDown={event => {
      if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
      event.preventDefault();
      const bounds = event.currentTarget.getBoundingClientRect();
      open(bounds.left, bounds.bottom);
    }}>
    {children}<div ref={menu} className="ui-context-menu" popover="auto">
      <Menu items={items} label={label} onSelect={() => { menu.current?.hidePopover(); trigger.current?.focus(); }} />
    </div>
  </div>;
}
/** A searchable action launcher with an optional Ctrl/Cmd+K shortcut. */
export function CommandPalette({ items, open, onOpenChange, shortcut = true }: {
  items: readonly MenuItem[]; open: boolean; onOpenChange: (open: boolean) => void; shortcut?: boolean;
}) {
  const [query, setQuery] = useState("");
  const filtered = items.filter(item => item.label.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    if (!shortcut) return;
    function key(event: globalThis.KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      event.preventDefault();
      onOpenChange(!open);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, onOpenChange, shortcut]);
  return <Dialog title="Commands" open={open} onOpenChange={onOpenChange}>
    <SearchInput aria-label="Search commands" autoFocus value={query} onChange={event => setQuery(event.target.value)}
      onKeyDown={event => {
        if (event.key !== "Enter") return;
        const item = filtered.find(item => !item.disabled);
        if (item) { item.onSelect(); onOpenChange(false); }
      }} />
    {filtered.length ? <Menu items={filtered} label="Matching commands" onSelect={() => onOpenChange(false)} />
      : <p>No matching commands.</p>}
  </Dialog>;
}

/** A group of named desktop menus. */
export function MenuBar({ menus }: { menus: readonly { label: string; items: readonly MenuItem[] }[] }) {
  return <nav className="ui-menu-bar" aria-label="Application menu">
    {menus.map(menu => <DropdownMenu key={menu.label} {...menu} />)}
  </nav>;
}
/** A vertical strip of primary workspace actions. */
export function ActivityBar({ children, label = "Activity" }: Children & { label?: string }) {
  return <nav className="ui-activity" aria-label={label}>{children}</nav>;
}
/** A top row for the name of a window or workspace. */
export function TitleBar({ title, children }: Children & { title: string }) {
  return <header className="ui-title-bar"><strong>{title}</strong>{children}</header>;
}
/** A compact bottom row for workspace status. */
export function StatusBar({ children }: Children) {
  return <div className="ui-status-bar" role="status">{children}</div>;
}
/** A button that opens the command palette. */
export function CommandButton({ onClick }: { onClick: () => void }) {
  return <Button size="sm" variant="quiet" onClick={onClick}>Commands <kbd>Ctrl/⌘ K</kbd></Button>;
}
