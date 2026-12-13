import { createContext, createElement, useContext, type ReactNode } from "react";

export type ReadonlyData<T> = { readonly [K in keyof T]: ReadonlyData<T[K]> };

export type Platform = Record<string, never>;

export type PlatformAccess<State extends object = Platform> = {
  get(): ReadonlyData<State>;
  update(update: (state: ReadonlyData<State>) => ReadonlyData<State>): void;
};

export function createState<State extends object = Platform>() {
  const PlatformContext = createContext<ReadonlyData<State> | undefined>(undefined);
  const ActionContext = createContext<object | undefined>(undefined);

  function usePlatform(): ReadonlyData<State> {
    const state = useContext(PlatformContext);
    if (state === undefined) throw new Error("usePlatform requires a mounted state scope.");
    return state;
  }

  function useAction<Props extends object>(): ReadonlyData<Props> {
    const data = useContext(ActionContext);
    if (data === undefined) throw new Error("useAction requires an active action view.");
    return data as ReadonlyData<Props>;
  }

  function createScope(initialPlatform: ReadonlyData<State>, onPlatformChange: () => void) {
    let platformData = initialPlatform;
    let actionData: object | undefined;
    let disposed = false;

    const platform: PlatformAccess<State> = {
      get: () => platformData,
      update(update) {
        if (disposed) return;
        platformData = update(platformData);
        onPlatformChange();
      },
    };

    return {
      platform,
      setAction(data: object | undefined) {
        actionData = data;
      },
      provide(children: ReactNode) {
        return createElement(
          PlatformContext.Provider,
          { value: platformData },
          createElement(ActionContext.Provider, { value: actionData }, children),
        );
      },
      dispose() {
        disposed = true;
        actionData = undefined;
      },
    };
  }

  return { createScope, usePlatform, useAction };
}
