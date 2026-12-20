import type { createState, ReadonlyData } from "@deskmvc/state";
import {
  createElement,
  Fragment,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";

import type { ActionResult } from "./dispatch.ts";
import { controllerDirectory, controllerRelativeFile, parseRoute } from "./route.ts";

export type { Json, Request, Response } from "./dispatch.ts";

declare global {
  interface Window {
    deskMVC: {
      dispatch(
        route: string,
        body?: unknown,
        onData?: (props: object) => void,
      ): Promise<ActionResult | undefined>;
    };
  }
}

export async function requestJson<Data>(path: string, body?: unknown): Promise<Data> {
  const response = await window.deskMVC.dispatch(path, body);
  if (response?.kind !== "json") throw new Error(`Expected a JSON response from ${path}.`);
  return response.data as Data;
}

const navigation = new EventTarget();

export function navigate(path: string) {
  navigation.dispatchEvent(new CustomEvent("navigate", { detail: path }));
}

export function createViewResolver(modules: Record<string, unknown>) {
  const views = new Map(Object.entries(modules).map(([file, View]) => [
    controllerRelativeFile(file).slice(0, -".tsx".length),
    View as ComponentType<object>,
  ]));
  const controllers = new Set(Object.keys(modules).map(controllerDirectory));

  return (path: string) => {
    const target = parseRoute(path, name => controllers.has(name));
    if (target) return views.get(`${target.controller}/${target.action}`);
  };
}

type Route = {
  path: string;
  status: "loading" | "ready" | "not-found" | "error";
  view?: ReactElement;
};

type AppOptions<State extends object> = {
  state: Pick<ReturnType<typeof createState<State>>, "createScope">;
  initialPlatform: ReadonlyData<State>;
  resolveView: ReturnType<typeof createViewResolver>;
  render: (route: Readonly<Route>) => ReactNode;
};

export function mountApp<State extends object>(
  container: HTMLElement,
  { state, initialPlatform, resolveView, render }: AppOptions<State>,
) {
  const root = createRoot(container);
  const browser = container.ownerDocument.defaultView!;
  let route: Route;
  let generation = 0;
  const scope = state.createScope(initialPlatform, renderApp);

  function renderApp() {
    root.render(scope.provide(render(route)));
  }

  async function dispatch(path: string) {
    const id = ++generation;
    const isActive = () => generation === id;
    const View = resolveView(path);
    scope.setAction(undefined);
    route = { path, status: View ? "loading" : "not-found" };
    renderApp();

    if (!View) return;

    try {
      const response = await browser.deskMVC.dispatch(path, undefined, props => {
        if (!isActive()) return;
        scope.setAction(props);
        const view = createElement(Fragment, { key: id }, createElement(View, props));
        route = { path, status: "ready", view };
        renderApp();
      });
      if (response?.kind !== "view" && isActive()) {
        route = { path, status: "not-found" };
        renderApp();
      }
    } catch (error) {
      if (!isActive()) return;
      console.error("Controller action failed", error);
      scope.setAction(undefined);
      route = { path, status: "error" };
      renderApp();
    }
  }

  function onNavigate(event: Event) {
    void dispatch((event as CustomEvent<string>).detail);
  }

  navigation.addEventListener("navigate", onNavigate);
  void dispatch("/");
  return () => {
    scope.dispose();
    generation++;
    navigation.removeEventListener("navigate", onNavigate);
    root.unmount();
  };
}
