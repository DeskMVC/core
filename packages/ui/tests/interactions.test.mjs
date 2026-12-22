import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { act, createElement as h, useState } from "react";
import { UI } from "./load-ui.mjs";

const { window } = new JSDOM("<!doctype html>", { url: "https://deskmvc.test" });
const { document } = window;
Object.assign(globalThis, {
  window,
  document,
  localStorage: window.localStorage,
  FormData: window.FormData,
  IS_REACT_ACT_ENVIRONMENT: true,
});
const { createRoot } = await import("react-dom/client");

function mount(t, element) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  const render = next => act(() => root.render(next));
  t.after(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
  });
  render(element);
  return {
    render,
    one(selector) {
      const match = container.querySelector(selector);
      assert.ok(match, `Expected ${selector}`);
      return match;
    },
    all: selector => [...container.querySelectorAll(selector)],
  };
}

function emit(element, type, options = {}, EventClass = window.Event) {
  let accepted;
  act(() => {
    accepted = element.dispatchEvent(new EventClass(type, { bubbles: true, cancelable: true, ...options }));
  });
  return accepted;
}

function key(element, key, options = {}) {
  return emit(element, "keydown", { key, ...options }, window.KeyboardEvent);
}

function click(element) {
  act(() => element.click());
}

function enter(control, value) {
  // Set the native value so React's value tracker can observe the input event.
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), "value").set;
  act(() => {
    setter.call(control, value);
    control.dispatchEvent(new window.Event(control.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
  });
}

const options = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
  { value: "c", label: "Disabled", disabled: true },
];

test("controls emit typed values and preserve native form semantics", (t) => {
  const submitted = t.mock.fn();
  const changes = t.mock.fn();
  const choice = { options, value: "a", onChange: changes };
  const view = mount(t, h(UI.Form, { onSubmit: submitted },
    h(UI.FieldGroup, { title: "Profile" },
      h(UI.FormField, { label: "Name", description: "First and last name" },
        h(UI.Input, { name: "name", defaultValue: "Ada" })),
      h(UI.NumberInput, { name: "count", defaultValue: 2 }),
      h(UI.DateInput, { name: "date", defaultValue: "2026-01-02" }),
      h(UI.PasswordInput, { "aria-label": "Password", defaultValue: "example" }),
      h(UI.Toggle, { label: "Toggle", checked: false, onChange: changes }),
      h(UI.Checkbox, { label: "Checkbox", checked: true, onChange: changes }),
      h(UI.Switch, { label: "Switch", checked: false, onChange: changes }),
      h(UI.RadioGroup, { ...choice, label: "Radios" }),
      h(UI.SegmentedControl, { ...choice, label: "Segments" }),
      h(UI.FormField, { label: "Select choice", error: "Choose one" }, h(UI.Select, choice)),
      h(UI.FormField, { label: "Search choice" }, h(UI.Combobox, choice)),
      h(UI.Slider, { label: "Level", value: 1, max: 10, onChange: changes }),
      h(UI.ButtonGroup, null, h(UI.Button, { type: "submit" }, "Save")),
    )));
  const password = view.one('[aria-label="Password"]');
  click(view.all("button").find(button => button.textContent === "Show"));
  assert.equal(password.type, "text");
  click(view.all("button").find(button => button.textContent === "Hide"));
  assert.equal(password.type, "password");
  click(view.one('button[aria-pressed="false"]'));
  click(view.one('input[type="checkbox"]:not([role])'));
  click(view.one('[role="switch"]'));
  for (const field of view.all('input[type="radio"][value="b"]')) click(field);
  const select = view.one("select");
  assert.equal(select.getAttribute("aria-invalid"), "true");
  assert.equal(document.getElementById(select.getAttribute("aria-describedby")).textContent, "Choose one");
  enter(select, "b");
  enter(view.one("input[list]"), "custom");
  assert.deepEqual(view.all("datalist option").map(option => option.value), ["a", "b"]);
  enter(view.one('input[type="range"]'), "7");
  assert.deepEqual(changes.mock.calls.map(call => call.arguments[0]),
    [true, false, true, "b", "b", "b", "custom", 7]);
  assert.equal(emit(view.one("form"), "submit"), false);
  const data = submitted.mock.calls[0].arguments[0];
  assert.equal(data.get("name"), "Ada");
  assert.equal(data.get("count"), "2");
  assert.equal(data.get("date"), "2026-01-02");
});

test("tabs and menus navigate enabled items, wrap focus, and report selection", (t) => {
  const selected = t.mock.fn();
  const onSelect = t.mock.fn();
  const items = [
    { id: "one", label: "First", content: "First panel", onSelect: selected, icon: "file", shortcut: "A" },
    { id: "two", label: "Disabled", disabled: true, onSelect: assert.fail },
    { id: "three", label: "Last", content: "Last panel", onSelect: selected },
  ];
  const view = mount(t, h("div", null, h(UI.Tabs, { items, onChange: selected }), h(UI.Menu, { items, onSelect })));
  const [first, , last] = view.all('[role="tab"]');
  assert.equal(key(first, "ArrowLeft"), false);
  assert.ok(document.activeElement === last, "Expected focus on last");
  assert.equal(view.one('[role="tabpanel"]').textContent, "Last panel");
  key(last, "ArrowRight");
  key(first, "End");
  key(last, "Home");
  assert.equal(key(first, "Escape"), true);
  click(last);
  assert.deepEqual(selected.mock.calls.map(call => call.arguments[0]), ["three", "one", "three", "one", "three"]);

  const [firstAction, , lastAction] = view.all('[role="menuitem"]');
  key(firstAction, "ArrowUp");
  assert.ok(document.activeElement === lastAction, "Expected focus on lastAction");
  key(lastAction, "ArrowDown");
  assert.ok(document.activeElement === firstAction, "Expected focus on firstAction");
  key(firstAction, "End");
  key(lastAction, "ArrowUp");
  assert.ok(document.activeElement === firstAction, "Expected focus on firstAction");
  key(lastAction, "Home");
  assert.equal(key(firstAction, "Escape"), true);
  click(lastAction);
  assert.equal(onSelect.mock.callCount(), 1);

  view.render(h(UI.Menu, { items: [] }));
  assert.equal(key(view.one('[role="menu"]'), "ArrowDown"), true);
});

test("data grid sorts numerically and alphabetically, resets pages, and selects rows", (t) => {
  const selected = t.mock.fn();
  const rows = [{ name: "Zebra", rank: 2 }, { name: "Alpha", rank: 12 }, { name: "Beta", rank: 1 }];
  const columns = [
    { id: "name", label: "Name", cell: row => row.name, sortValue: row => row.name },
    { id: "rank", label: "Rank", cell: row => row.rank, sortValue: row => row.rank },
  ];
  const view = mount(t, h(UI.DataGrid, { rows, columns, rowKey: row => row.name, pageSize: 1, onSelect: selected }));
  const displayed = () => view.all("tbody td")[1].textContent;
  const button = text => view.all("button").find(button => button.textContent.startsWith(text));
  assert.equal(displayed(), "Zebra");
  click(button("Next"));
  assert.equal(displayed(), "Alpha");
  click(button("Rank"));
  assert.equal(displayed(), "Beta");
  assert.equal(view.one('[aria-sort]').getAttribute("aria-sort"), "ascending");
  click(button("Rank"));
  assert.equal(displayed(), "Alpha");
  click(view.one('input[type="radio"]'));
  assert.deepEqual(selected.mock.calls[0].arguments, [rows[1]]);
  click(button("Name"));
  click(button("Next"));
  click(button("Previous"));
  assert.equal(displayed(), "Alpha");

  view.render(h(UI.DataGrid, { rows: [], columns, rowKey: row => row.name, pageSize: Infinity }));
  assert.equal(view.all("tbody tr").length, 0);
  assert.match(view.one(".ui-data-grid").textContent, /No rows/);
});

function dialogMethods(t) {
  const prototype = window.HTMLDialogElement.prototype;
  Object.defineProperties(prototype, {
    showModal: { configurable: true, value() { this.open = true; } },
    close: { configurable: true, value() { this.open = false; } },
  });
  t.after(() => {
    delete prototype.showModal;
    delete prototype.close;
  });
}

test("dialogs handle Escape, close, cancel, and confirmation", (t) => {
  dialogMethods(t);
  const changed = t.mock.fn();
  const confirmed = t.mock.fn();
  const dialog = (Component, open, props) => h(Component, {
    title: "Changes", open, onOpenChange: changed, ...props,
  }, "Body");
  const view = mount(t, dialog(UI.Dialog, true));
  assert.equal(view.one("dialog").open, true);
  assert.equal(emit(view.one("dialog"), "cancel"), false);
  click(view.one("button"));
  view.render(dialog(UI.Dialog, false));
  assert.equal(view.one("dialog").open, false);
  view.render(dialog(UI.AlertDialog, true, { onConfirm: confirmed }));
  assert.equal(view.one('[role="alertdialog"]').open, true);
  const [cancel, confirm] = view.all("button");
  click(cancel);
  assert.equal(confirmed.mock.callCount(), 0);
  click(confirm);
  assert.equal(confirmed.mock.callCount(), 1);
  assert.deepEqual(changed.mock.calls.map(call => call.arguments), [[false], [false], [false], [false]]);
  view.render(dialog(UI.Drawer, false));
  assert.equal(view.one("dialog").classList.contains("ui-drawer"), true);
});

test("command palette opens by shortcut, filters actions, and runs a matching command", (t) => {
  dialogMethods(t);
  const run = t.mock.fn();
  const items = [
    { id: "disabled", label: "Export all", disabled: true, onSelect: assert.fail },
    { id: "export", label: "Export file", onSelect: run },
    { id: "new", label: "New file", onSelect: run },
  ];
  function Palette({ shortcut }) {
    const [open, setOpen] = useState(false);
    return h(UI.CommandPalette, { open, onOpenChange: setOpen, items, shortcut });
  }
  const view = mount(t, h(Palette));
  assert.equal(view.one("dialog").open, false);
  assert.equal(key(window, "k"), true);
  assert.equal(key(window, "K", { ctrlKey: true }), false);
  assert.equal(view.one("dialog").open, true);
  const search = view.one('input[type="search"]');
  enter(search, "no results");
  key(search, "Enter");
  assert.match(view.one("dialog").textContent, /No matching commands/);
  assert.equal(run.mock.callCount(), 0);
  enter(search, " EXPORT ");
  assert.equal(key(search, "Escape"), true);
  key(search, "Enter");
  assert.equal(view.one("dialog").open, false);
  assert.equal(run.mock.callCount(), 1);
  key(window, "k", { metaKey: true });
  click(view.all('[role="menuitem"]')[1]);
  assert.equal(run.mock.callCount(), 2);
  assert.equal(view.one("dialog").open, false);
  view.render(h(Palette, { shortcut: false }));
  assert.equal(key(window, "k", { ctrlKey: true }), true);
});

test("menu surfaces move focus into the menu and return it on selection", (t) => {
  const action = t.mock.fn();
  const items = [{ id: "action", label: "Copy", onSelect: action }];
  const view = mount(t, h("div", null,
    h(UI.MenuBar, { menus: [{ label: "Edit", items }] }),
    h(UI.ContextMenu, { items }, "Context target"),
    h(UI.Popover, { label: "Details" }, "Extra information"),
    h(UI.Tooltip, { text: "Hint" }, "Hover target")));
  const trigger = view.one('[aria-haspopup="menu"]');
  const dropdown = view.one(".ui-flyout:not(.ui-popover)");
  const hide = t.mock.fn();
  dropdown.hidePopover = hide;
  dropdown.removeAttribute("popover");
  emit(dropdown, "toggle", { newState: "open" }, window.ToggleEvent);
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  const dropdownAction = dropdown.querySelector("button");
  assert.ok(document.activeElement === dropdownAction, "Expected focus on dropdownAction");
  click(dropdownAction);
  assert.ok(document.activeElement === trigger, "Expected focus on trigger");
  assert.equal(hide.mock.callCount(), 1);
  emit(dropdown, "toggle", { newState: "closed" }, window.ToggleEvent);
  assert.equal(trigger.getAttribute("aria-expanded"), "false");

  const context = view.one(".ui-context");
  const menu = view.one(".ui-context-menu");
  menu.showPopover = t.mock.fn(() => menu.removeAttribute("popover"));
  menu.hidePopover = hide;
  context.getBoundingClientRect = () => ({ left: 30, bottom: 60 });
  assert.equal(key(context, "Enter"), true);
  assert.equal(key(context, "F10", { shiftKey: true }), false);
  assert.match(menu.style.left, /30px/);
  assert.match(menu.style.top, /60px/);
  assert.equal(emit(context, "contextmenu", { clientX: 50, clientY: 90 }, window.MouseEvent), false);
  assert.match(menu.style.left, /50px/);
  assert.equal(menu.showPopover.mock.callCount(), 2);
  Object.defineProperty(menu, "offsetHeight", { value: 90 });
  emit(context, "contextmenu", { clientX: 50, clientY: window.innerHeight - 35 }, window.MouseEvent);
  assert.equal(menu.style.top, `${window.innerHeight - 125}px`);
  click(menu.querySelector("button"));
  assert.ok(document.activeElement === context, "Expected focus on context");
  assert.equal(hide.mock.callCount(), 2);
  assert.equal(action.mock.callCount(), 2);
  assert.equal(view.one(".ui-popover").textContent, "Extra information");
  const tooltip = view.one('[role="tooltip"]');
  assert.equal(view.one(".ui-tooltip-anchor").getAttribute("aria-describedby"), tooltip.id);
});

test("toast auto-dismissal respects duration and cancels prior timers on unmount", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const dismiss = t.mock.fn();
  const view = mount(t, h("div", null,
    h(UI.Toast, { title: "Saved", duration: 10, onDismiss: dismiss }),
    h(UI.Alert, { tone: "danger", title: "Failure" }, "Try again"),
    h(UI.Notification, { title: "Notice" })));
  assert.equal(view.one('[role="alert"]').textContent, "FailureTry again");
  t.mock.timers.tick(9);
  assert.equal(dismiss.mock.callCount(), 0);
  t.mock.timers.tick(1);
  assert.equal(dismiss.mock.callCount(), 1);
  click(view.one(".ui-toast button"));
  assert.equal(dismiss.mock.callCount(), 2);

  view.render(h(UI.Toast, { duration: 10, onDismiss: dismiss }, "Pending"));
  view.render(h(UI.Toast, { duration: 0, onDismiss: dismiss }, "Persistent"));
  t.mock.timers.tick(100);
  assert.equal(dismiss.mock.callCount(), 2);
});

test("shell restores valid layout settings, resizes panes, and persists visibility", (t) => {
  localStorage.setItem("layout", JSON.stringify({ primary: false, secondarySize: 65, bottomSize: "invalid" }));
  const props = { layoutKey: "layout", primarySidebar: "Files", secondarySidebar: "Inspector", bottomPanel: "Output" };
  const view = mount(t, h(UI.ApplicationShell, props, "Main"));
  const separator = label => view.one(`[role="separator"][aria-label="${label}"]`);
  assert.equal(view.all('aside[aria-label="Primary sidebar"]').length, 0);
  assert.equal(separator("Resize secondary sidebar").getAttribute("aria-valuenow"), "65");
  assert.equal(separator("Resize bottom panel").getAttribute("aria-valuenow"), "72");
  click(view.one('[aria-label="Show primary sidebar"]'));
  key(separator("Resize primary sidebar"), "ArrowLeft", { shiftKey: true });
  key(separator("Resize secondary sidebar"), "End");
  key(separator("Resize bottom panel"), "ArrowDown");
  assert.deepEqual(JSON.parse(localStorage.getItem("layout")), {
    primary: true, primarySize: 12, secondary: true, secondarySize: 90, bottom: true, bottomSize: 74,
  });
  click(view.one('[aria-label="Hide bottom panel"]'));
  assert.equal(view.all('section[aria-label="Bottom panel"]').length, 0);

  localStorage.setItem("bad", "invalid JSON");
  view.render(h(UI.ApplicationShell, { key: "other", ...props, layoutKey: "bad" }));
  assert.equal(separator("Resize primary sidebar").getAttribute("aria-valuenow"), "22");
  t.mock.method(window.Storage.prototype, "setItem", () => { throw new Error("Storage unavailable"); });
  click(view.one('[aria-label="Hide primary sidebar"]'));
  assert.equal(view.all('aside[aria-label="Primary sidebar"]').length, 0);
});

test("split panes clamp keyboard and captured pointer resize for either orientation", (t) => {
  const changes = t.mock.fn();
  const props = { first: "First", second: "Second", initial: NaN, onResize: changes };
  const view = mount(t, h(UI.SplitPane, props));
  const sash = view.one('[role="separator"]');
  const percent = () => sash.getAttribute("aria-valuenow");
  assert.equal(percent(), "50");
  assert.equal(key(sash, "Escape"), true);
  key(sash, "Home");
  key(sash, "ArrowLeft");
  assert.equal(percent(), "10");
  key(sash, "ArrowRight");
  assert.equal(percent(), "12");
  const { PointerEvent } = window;
  sash.parentElement.getBoundingClientRect = () => ({ left: 20, top: 30, width: 100, height: 200 });
  const capture = t.mock.method(sash, "setPointerCapture", () => {});
  const hasCapture = t.mock.method(sash, "hasPointerCapture", () => false);
  emit(sash, "pointermove", { pointerId: 9, clientX: 75 }, PointerEvent);
  assert.equal(percent(), "12");
  emit(sash, "pointerdown", { pointerId: 9 }, PointerEvent);
  assert.deepEqual(capture.mock.calls[0].arguments, [9]);
  hasCapture.mock.mockImplementation(() => true);
  emit(sash, "pointermove", { pointerId: 9, clientX: 75 }, PointerEvent);
  assert.equal(percent(), "55");
  view.render(h(UI.SplitPane, { ...props, orientation: "vertical", value: 41 }));
  emit(sash, "pointermove", { pointerId: 9, clientY: 190 }, PointerEvent);
  assert.equal(changes.mock.calls.at(-1).arguments[0], 80);
  assert.equal(percent(), "41");
});

test("tree labels and chevron handles emit distinct events and both select the node", t => {
  const events = [];
  const items = [{ id: "parent", label: "Parent", children: [
    { id: "branch", label: "Branch", children: [{ id: "leaf", label: "Leaf" }] },
  ] }];
  const view = mount(t, h(UI.TreeView, {
    items, selected: "parent",
    onSelect: id => events.push(["select", id]),
    onLabelClick: id => events.push(["label", id]),
    onHandleClick: id => events.push(["handle", id]),
  }));
  const parent = view.one('[aria-current="page"]');
  const handle = view.one('[aria-label="Expand Parent"]');
  const children = view.one(".ui-tree .ui-tree");
  assert.equal(children.hidden, true);
  click(parent);
  assert.equal(children.hidden, true);
  click(handle);
  assert.equal(handle.getAttribute("aria-expanded"), "true");
  assert.equal(children.hidden, false);
  click(view.one('[aria-label="Expand Branch"]'));
  click(view.all(".ui-nav-item").find(button => button.textContent === "Leaf"));
  click(handle);
  assert.equal(children.hidden, true);
  click(handle);
  assert.equal(children.hidden, false);
  assert.equal(view.one('[aria-label="Collapse Branch"]').getAttribute("aria-expanded"), "true");
  assert.deepEqual(events, [
    ["label", "parent"], ["select", "parent"],
    ["handle", "parent"], ["select", "parent"],
    ["handle", "branch"], ["select", "branch"],
    ["label", "leaf"], ["select", "leaf"],
    ["handle", "parent"], ["select", "parent"],
    ["handle", "parent"], ["select", "parent"],
  ]);
});

test("collapsible sections support independent header actions and controlled or local expansion", t => {
  const changed = t.mock.fn();
  const added = t.mock.fn();
  const props = { title: "Sources", actions: h(UI.IconButton, { icon: "add", label: "Add source", onClick: added }),
    onOpenChange: changed };
  const content = h(UI.Input, { defaultValue: "Original" });
  const view = mount(t, h(UI.CollapsibleSection, props, content));
  const toggle = view.one("button[aria-expanded]");
  const body = view.one(".ui-collapsible-body");
  assert.equal(toggle.getAttribute("aria-controls"), body.id);
  assert.equal(body.hidden, false);
  enter(view.one("input"), "Edited");
  click(toggle);
  assert.equal(body.hidden, true);
  click(view.one('[aria-label="Add source"]'));
  assert.equal(body.hidden, true);
  assert.equal(added.mock.callCount(), 1);
  click(toggle);
  assert.equal(body.hidden, false);
  assert.equal(view.one("input").value, "Edited");
  assert.deepEqual(changed.mock.calls.map(call => call.arguments), [[false], [true]]);

  view.render(h(UI.CollapsibleSection, { ...props, key: "collapsed", defaultOpen: false }, content));
  assert.equal(view.one(".ui-collapsible-body").hidden, true);
  view.render(h(UI.CollapsibleSection, { ...props, open: false }, content));
  click(view.one("button[aria-expanded]"));
  assert.equal(view.one(".ui-collapsible-body").hidden, true);
  assert.deepEqual(changed.mock.calls.at(-1).arguments, [true]);
  view.render(h(UI.CollapsibleSection, { ...props, open: true }, content));
  assert.equal(view.one(".ui-collapsible-body").hidden, false);
});

test("chat appends the latest messages in order and scrolls the transcript to the end", t => {
  const history = [{ id: "one", role: "assistant", content: "Earlier answer" }];
  const view = mount(t, h(UI.Chat, { messages: history }));
  const log = view.one('[role="log"]');
  Object.defineProperty(log, "scrollHeight", { configurable: true, value: 500 });
  const withUser = [...history, { id: "two", role: "user", content: "Latest question" }];
  view.render(h(UI.Chat, { messages: withUser }));
  assert.deepEqual(view.all(".ui-message").map(message => message.textContent), ["Earlier answer", "Latest question"]);
  assert.equal(log.scrollTop, 500);
  Object.defineProperty(log, "scrollHeight", { configurable: true, value: 600 });
  view.render(h(UI.Chat, { messages: [...withUser, { id: "three", role: "assistant", content: "Latest answer" }] }));
  assert.deepEqual(view.all(".ui-message").map(message => message.textContent), ["Earlier answer", "Latest question", "Latest answer"]);
  assert.equal(log.scrollTop, 600);
});

test("workspace tools edit properties, select files, and accept dropped files", (t) => {
  const changed = t.mock.fn();
  const selected = t.mock.fn();
  const added = t.mock.fn();
  const view = mount(t, h("div", null,
    h(UI.PropertyEditor, { onChange: changed, properties: [
      { id: "title", label: "Title", type: "text", value: "Report" },
      { id: "pin", label: "Pinned", type: "boolean", value: false },
      { id: "kind", label: "Kind", type: "select", value: "a", options },
    ] }),
    h(UI.FileExplorer, {
      items: [{ id: "report", label: "report.md" }], onSelect: selected, onDropFiles: added,
    })));
  enter(view.one('input[type="text"]'), "Summary");
  click(view.one('input[type="checkbox"]'));
  enter(view.one("select"), "b");
  assert.deepEqual(changed.mock.calls.map(call => call.arguments),
    [["title", "Summary"], ["pin", true], ["kind", "b"]]);
  click(view.one(".ui-nav-item"));
  assert.deepEqual(selected.mock.calls[0].arguments, ["report"]);

  const explorer = view.one(".ui-file-explorer");
  const file = new window.File(["data"], "report.md");
  const drop = new window.Event("drop", { bubbles: true, cancelable: true });
  Object.defineProperty(drop, "dataTransfer", { value: { files: [file] } });
  assert.equal(emit(explorer, "dragover"), false);
  act(() => explorer.dispatchEvent(drop));
  assert.equal(drop.defaultPrevented, true);

  const chooser = view.one('input[type="file"]');
  Object.defineProperty(chooser, "files", { value: [file] });
  emit(chooser, "change");
  assert.deepEqual(added.mock.calls.map(call => call.arguments[0].map(item => item.name)),
    [["report.md"], ["report.md"]]);
  view.render(h(UI.FileExplorer, { items: [] }));
  assert.equal(emit(view.one(".ui-file-explorer"), "dragover"), true);
  assert.equal(emit(view.one(".ui-file-explorer"), "drop"), true);
});

test("code editor indents a selection and synchronizes line-number scrolling", (t) => {
  const changes = t.mock.fn();
  const schedule = t.mock.fn(callback => callback());
  const original = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = schedule;
  t.after(() => {
    if (original) globalThis.requestAnimationFrame = original;
    else delete globalThis.requestAnimationFrame;
  });

  const value = "start\nvalue";
  function Editor() {
    const [text, setText] = useState(value);
    return h(UI.CodeEditor, { value: text, onChange: next => { changes(next); setText(next); } });
  }
  const view = mount(t, h(Editor));
  const textarea = view.one("textarea");
  textarea.setSelectionRange(6, 8);
  assert.equal(key(textarea, "Tab", { shiftKey: true }), true);
  assert.equal(key(textarea, "Tab", { altKey: true }), true);
  assert.equal(key(textarea, "Tab"), false);
  assert.equal(textarea.value, "start\n  lue");
  assert.equal(schedule.mock.callCount(), 1);
  enter(textarea, "updated");
  assert.deepEqual(changes.mock.calls.map(call => call.arguments[0]), ["start\n  lue", "updated"]);
  textarea.scrollTop = 120;
  emit(textarea, "scroll");
  assert.equal(view.one("pre").scrollTop, 120);
  view.render(h(UI.CodeEditor, { value, readOnly: true, onChange: assert.fail }));
  assert.equal(key(view.one("textarea"), "Tab"), true);
});

test("terminal, logs, and prompt handle input and apply their action guards", (t) => {
  const command = t.mock.fn();
  const submit = t.mock.fn();
  function Prompt({ disabled, loading }) {
    const [value, setValue] = useState(" ");
    return h(UI.PromptInput, { value, onChange: setValue, onSubmit: submit, disabled, loading });
  }
  const entries = [
    { id: "1", message: "Started", level: "info", time: "09:00" },
    { id: "2", message: "Slow", level: "warning" },
    { id: "3", message: "Failed", level: "error" },
  ];
  const view = mount(t, h("div", null,
    h(UI.Terminal, { onCommand: command, lines: ["Ready", "Waiting"] }),
    h(UI.LogViewer, { entries }),
    h(Prompt)));
  const terminal = view.one(".ui-terminal form");
  const commandInput = view.one('[aria-label="Command"]');
  emit(terminal, "submit");
  assert.equal(command.mock.callCount(), 0);
  enter(commandInput, "  list");
  emit(terminal, "submit");
  assert.deepEqual(command.mock.calls[0].arguments, ["  list"]);
  assert.equal(commandInput.value, "");

  const log = view.one('[aria-label="Log entries"]');
  assert.deepEqual([...log.children].map(row => row.dataset.tone), ["neutral", "warning", "danger"]);
  enter(view.one('[aria-label="Log level"]'), "error");
  assert.equal(log.textContent, "Failed");

  const prompt = view.one("textarea");
  assert.equal(key(prompt, "Enter"), false);
  assert.equal(submit.mock.callCount(), 0);
  enter(prompt, "Run a report");
  assert.equal(key(prompt, "Enter", { shiftKey: true }), true);
  assert.equal(key(prompt, "Enter", { isComposing: true }), true);
  assert.equal(key(prompt, "Enter"), false);
  emit(view.one(".ui-prompt"), "submit");
  assert.deepEqual(submit.mock.calls.map(call => call.arguments), [["Run a report"], ["Run a report"]]);
  for (const props of [{ loading: true }, { disabled: true }, { readOnly: true }]) {
    view.render(h(UI.PromptInput, { ...props, value: "Blocked", onSubmit: assert.fail, onChange() {} }));
    emit(view.one(".ui-prompt"), "submit");
  }
});

test("avatar keeps its initials when the image fails to load", (t) => {
  const view = mount(t, h(UI.Avatar, { name: "  Ada Lovelace  ", src: "/avatar.png" }));
  const image = view.one("img");
  assert.equal(view.one('[role="img"]').textContent, "AL");
  emit(image, "error");
  assert.equal(image.hidden, true);
});

test("toolbar arrow navigation skips disabled commands and wraps", (t) => {
  const original = globalThis.HTMLButtonElement;
  globalThis.HTMLButtonElement = window.HTMLButtonElement;
  t.after(() => {
    if (original) globalThis.HTMLButtonElement = original;
    else delete globalThis.HTMLButtonElement;
  });
  const view = mount(t, h(UI.Toolbar, null,
    h(UI.Button, null, "First"), h(UI.Button, { disabled: true }, "Disabled"), h(UI.Button, null, "Last")));
  const [first, , last] = view.all("button");
  assert.equal(key(view.one('[role="toolbar"]'), "ArrowLeft"), true);
  assert.equal(key(first, "ArrowRight"), false);
  assert.ok(document.activeElement === last);
  key(last, "ArrowRight");
  assert.ok(document.activeElement === first);
  key(first, "ArrowLeft");
  assert.ok(document.activeElement === last);
});

test("controlled shell state and pixel pane sizing are exposed through props", t => {
  const changes = t.mock.fn();
  const layout = { primary: true, secondary: false, bottom: false, primarySize: 220, secondarySize: 76, bottomSize: 72 };
  const props = { primarySidebar: "Projects", children: "Editor", layout, onLayoutChange: changes,
    paneSizing: { primary: { unit: "px", min: 180, max: 400 } } };
  const view = mount(t, h(UI.ApplicationShell, props));
  const sash = view.one('[aria-label="Resize primary sidebar"]');
  assert.equal(sash.getAttribute("aria-valuenow"), "220");
  key(sash, "ArrowRight");
  assert.equal(changes.mock.calls.at(-1).arguments[0].primarySize, 230);
  click(view.one('[aria-label="Hide primary sidebar"]'));
  assert.equal(changes.mock.calls.at(-1).arguments[0].primary, false);
  assert.equal(view.all('aside[aria-label="Primary sidebar"]').length, 1);
  view.render(h(UI.ApplicationShell, { ...props, layout: { ...layout, primary: false } }));
  assert.equal(view.all('aside[aria-label="Primary sidebar"]').length, 0);
});
