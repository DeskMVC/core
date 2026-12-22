import { navigate } from "@deskmvc/mvc";
import { useEffect, useState } from "react";
import type { ServersState } from "@deskmvc/devserver";
import type { AppPage } from "../page-layout.tsx";
import { projectRequest, screenRoute } from "../project-route.ts";

/** A development server process status. */
type ServerStatus = ServersState[number]["status"];

/**
 * The project's server status indicator and navigation control.
 *
 * Displays the running server count and combined process status.
 */
export default function ServerControl({ projectId, page, disabled }: { projectId: string; page: AppPage; disabled: boolean }) {
  const [statuses, setStatuses] = useState<ServerStatus[]>();
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let mounted = true;
    let timer: ReturnType<typeof setTimeout>;
    /** Requests the current project server statuses. */
    async function refresh() {
      try {
        const next = await projectRequest<ServersState>(projectId, "/screens/servers/state");
        if (mounted) { setStatuses(next.map(server => server.status)); setUnavailable(false); }
      } catch {
        if (mounted) setUnavailable(true);
      } finally {
        if (mounted) timer = setTimeout(refresh, 750);
      }
    }
    void refresh();
    return () => { mounted = false; clearTimeout(timer); };
  }, [projectId]);

  const running = statuses?.filter(status => status === "Running").length ?? 0;
  const remaining = (["Failed", "Starting", "Stopping", "Stopped"] as const).flatMap(status => {
    const count = statuses?.filter(item => item === status).length ?? 0;
    return count ? [`${count} ${status.toLowerCase()}`] : [];
  });
  const summary = unavailable ? "Status unavailable" : statuses === undefined ? "Loading…"
    : [`${running}/${statuses.length} running`, ...remaining].join(" · ");
  const tone = unavailable || statuses?.includes("Failed") ? "failed"
    : statuses?.some(status => status === "Starting" || status === "Stopping") ? "changing"
    : running && running === statuses?.length ? "running" : running ? "mixed" : "idle";

  return <button className="server-control" disabled={disabled}
    title="Manage development servers" onClick={() => navigate(screenRoute("servers", projectId, page))}>
    <span className="status-dot" data-server-status={tone} aria-hidden="true" />
    <span>Servers</span>
    <span className="server-summary">{summary}</span>
  </button>;
}
