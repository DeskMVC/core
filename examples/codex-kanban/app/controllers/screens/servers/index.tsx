import { useEffect, useState } from "react";
import { ServerManager } from "@deskmvc/devserver-ui";
import "@deskmvc/devserver-ui/styles.css";
import type { ProjectInfo } from "../../../models/project-info.ts";
import type { ServersState } from "@deskmvc/devserver";
import type { AppPage } from "../../../views/page-layout.tsx";
import { useScreenLayout } from "../Layout.tsx";
import { projectRequest } from "../../../views/project-route.ts";

/**
 * The project's Servers screen.
 *
 * Provides server configuration, process controls, local links, and terminal output.
 */
export default function ServersPage({ initial, project, returnPage }: { initial: ServersState; project: ProjectInfo; returnPage: AppPage }) {
  useScreenLayout("Servers", project.id, returnPage);
  const [servers, setServers] = useState(initial);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const poll = setInterval(() => {
      void projectRequest<ServersState>(project.id, "/screens/servers/state").then(
        state => { if (active) { setServers(state); setError(""); } },
        () => { if (active) setError("Could not refresh servers."); },
      );
    }, 750);
    return () => { active = false; clearInterval(poll); };
  }, [project.id]);

  /** Submits a server configuration or control request. */
  async function change(path: string, body: object) {
    setServers(await projectRequest<ServersState>(project.id, path, body));
  }

  return <main className="kanban servers-page">
    {error && <p className="error" role="alert">{error}</p>}
    <ServerManager key={project.id} servers={servers} defaultDirectory={project.sourceDirectory} showTitle={false}
      onSave={config => change("/screens/servers/save", config)} onControl={(id, action) => change("/screens/servers/control", { id, action })}
      onOpen={(serverId, path) => projectRequest(project.id, "/screens/servers/open", { serverId, path })} />
  </main>;
}
