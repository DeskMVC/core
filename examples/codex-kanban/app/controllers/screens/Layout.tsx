import { navigate } from "@deskmvc/mvc";
import { createContext, useContext, useLayoutEffect, useState, type ReactNode } from "react";
import type { AppPage } from "../../views/page-layout.tsx";
import { pagePaths, projectRoute } from "../../views/project-route.ts";

/** The standalone screen's title, project identity, and originating board page. */
type ScreenInfo = { title: string; projectId: string; returnPage: AppPage };
/** The active standalone screen's metadata registration context. */
const ScreenContext = createContext<((info: ScreenInfo) => void) | undefined>(undefined);

/**
 * Registers the current standalone screen with its shared layout.
 *
 * @param title - The screen title.
 * @param projectId - The associated project ID.
 * @param returnPage - The board page that opened the screen.
 */
export function useScreenLayout(title: string, projectId: string, returnPage: AppPage) {
  const setScreen = useContext(ScreenContext);
  useLayoutEffect(() => {
    setScreen?.({ title, projectId, returnPage });
  }, [setScreen, title, projectId, returnPage]);
}

/**
 * The shared layout for standalone Settings and Servers pages.
 *
 * Contains the screen title and Back navigation.
 */
export default function ScreenLayout({ children }: { children: ReactNode }) {
  const [screen, setScreen] = useState<ScreenInfo>();

  return <ScreenContext.Provider value={setScreen}>
    <div className="app-shell screen-layout">
      <header className="toolbar screen-toolbar">
        <button type="button" className="back-button" aria-label="Back" title="Back"
          onClick={() => navigate(screen ? projectRoute(pagePaths[screen.returnPage], screen.projectId) : "/")}>
          <span aria-hidden="true">←</span>
        </button>
        {screen && <h1>{screen.title}</h1>}
      </header>
      {children}
    </div>
  </ScreenContext.Provider>;
}
