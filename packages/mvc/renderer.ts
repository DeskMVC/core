import { createState } from "@deskmvc/state";
import { createElement, type ComponentType, type ReactNode } from "react";
import { createViewResolver, mountApp } from "./src/index.ts";
import { controllerDirectory, parseRoute } from "./src/route.ts";

import.meta.glob("@project/app/styles.css", { eager: true });

type LayoutComponent = ComponentType<{ children: ReactNode }>;

const [AppLayout] = Object.values(import.meta.glob<LayoutComponent>(
  "@project/app/Layout.tsx",
  { eager: true, import: "default" },
));
const controllerLayouts = new Map(Object.entries(import.meta.glob<LayoutComponent>(
  "@project/app/controllers/**/Layout.tsx",
  { eager: true, import: "default" },
)).map(([file, Layout]) => [controllerDirectory(file), Layout]));

const views = import.meta.glob([
  "@project/app/controllers/**/*.tsx",
  "!@project/app/controllers/**/Layout.tsx",
], {
  eager: true,
  import: "default",
});
const viewControllers = new Set(Object.keys(views).map(controllerDirectory));

function closestLayout(controller: string) {
  const directories = controller.split("/");
  while (directories.length) {
    const layout = controllerLayouts.get(directories.join("/"));
    if (layout) return layout;
    directories.pop();
  }
  return controllerLayouts.get("") ?? AppLayout;
}

mountApp(document.getElementById("root")!, {
  state: createState(),
  initialPlatform: {},
  resolveView: createViewResolver(views),
  render({ path, status, view }) {
    const route = parseRoute(path, name => viewControllers.has(name));
    const Layout = route ? closestLayout(route.controller) : AppLayout;
    let content: ReactNode = view;
    if (status === "error") content = createElement("p", { role: "alert" }, "Could not load the page.");
    if (status === "not-found") content = createElement("p", null, "Page unavailable.");
    return Layout ? createElement(Layout, { children: content }) : content;
  },
});
