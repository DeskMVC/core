import { createState } from "@deskmvc/state";
import { createElement, type ComponentType, type ReactNode } from "react";
import { createViewResolver, mountApp } from "./src/index.ts";
import { parseRoute } from "./src/route.ts";

import.meta.glob("@project/app/styles.css", { eager: true });

type LayoutComponent = ComponentType<{ children: ReactNode }>;

const [AppLayout] = Object.values(import.meta.glob<LayoutComponent>(
  "@project/app/Layout.tsx",
  { eager: true, import: "default" },
));
const [ControllersLayout] = Object.values(import.meta.glob<LayoutComponent>(
  "@project/app/controllers/Layout.tsx",
  { eager: true, import: "default" },
));
const controllerLayouts = new Map(Object.entries(import.meta.glob<LayoutComponent>(
  "@project/app/controllers/*/Layout.tsx",
  { eager: true, import: "default" },
)).map(([file, Layout]) => [file.split("/").at(-2), Layout]));

const views = import.meta.glob([
  "@project/app/controllers/*/*.tsx",
  "!@project/app/controllers/*/Layout.tsx",
], {
  eager: true,
  import: "default",
});

mountApp(document.getElementById("root")!, {
  state: createState(),
  initialPlatform: {},
  resolveView: createViewResolver(views),
  render({ path, status, view }) {
    const route = parseRoute(path);
    const Layout = route
      ? controllerLayouts.get(route.controller) ?? ControllersLayout ?? AppLayout
      : AppLayout;
    let content: ReactNode = view;
    if (status === "error") content = createElement("p", { role: "alert" }, "Could not load the page.");
    if (status === "not-found") content = createElement("p", null, "Page unavailable.");
    return Layout ? createElement(Layout, { children: content }) : content;
  },
});
