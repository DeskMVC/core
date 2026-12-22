import type { createState, ReadonlyData } from "@deskmvc/state";
import {
  createElement,
  Fragment,
  useEffect,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";

import type { DeskMVCEvent, EventSnapshot, LogEntry } from "./event-types.ts";
export type { DeskMVCEvent, EventSnapshot, LogEntry } from "./event-types.ts";
import type { ActionResult } from "./dispatch.ts";
import { controllerDirectory, controllerRelativeFile, parseRoute } from "./route.ts";

export type { Json, Request, Response } from "./dispatch.ts";

declare global {
  interface Window {
    deskMVC: {
      rendererReady?(status: "ready" | "not-found" | "error"): void;
      onCommand?(callback: (command: string) => void): () => void;
      setCommandState?(state: Record<string, boolean>): Promise<void>;
      subscribe?<Data, Snapshot = Data>(name: string, callback: (event: DeskMVCEvent<Data>) => void,
        snapshot: (event: EventSnapshot<Snapshot>) => void): { ready: Promise<void>; unsubscribe(): void };
      dispatch(
        route: string,
        body?: unknown,
        onData?: (props: object) => void,
      ): Promise<ActionResult | undefined>;
    };
  }
}

export function onDesktopCommand(callback: (command: string) => void) {
  return window.deskMVC.onCommand?.(callback) ?? (() => {});
}

export function setDesktopCommandState(state: Record<string, boolean>) {
  return window.deskMVC.setCommandState?.(state);
}

export function subscribeEvents<Data, Snapshot = Data>(name: string, callback: (event: DeskMVCEvent<Data>) => void,
  snapshot: (event: EventSnapshot<Snapshot>) => void) {
  if (!window.deskMVC.subscribe) throw new Error("Event subscriptions are unavailable.");
  return window.deskMVC.subscribe(name, callback, snapshot);
}

/** Subscribe to a log channel and expose entries for the UI LogViewer. */
export function useLogEntries(name: string, limit = 1000) {
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [error, setError] = useState<unknown>();
  useEffect(() => {
    let active = true;
    setEntries([]);
    setError(undefined);
    if (!window.deskMVC.subscribe) { setError(new Error("Event subscriptions are unavailable.")); return; }
    const subscription = subscribeEvents<LogEntry, LogEntry[]>(name,
      ({ data }) => setEntries(current => [...current, data].slice(-limit)),
      ({ data }) => setEntries(data.slice(-limit)));
    void subscription.ready.catch(failure => { if (active) setError(failure); });
    return () => { active = false; subscription.unsubscribe(); };
  }, [name, limit]);
  return { entries, error };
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

  function ReadyNotification({ children, status }: { children: ReactNode; status: Route["status"] }) {
    useEffect(() => {
      if (status !== "loading") browser.deskMVC.rendererReady?.(status);
    }, [status]);
    return children;
  }
  function renderApp() {
    const content = scope.provide(render(route));
    root.render(browser.deskMVC.rendererReady ? createElement(ReadyNotification, { status: route.status, children: content }) : content);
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
