import { fileURLToPath } from "node:url";
import { devServerPresets, openServers as openDevServers, terminateAllServers } from "@deskmvc/devserver";
import type { ProjectInfo } from "./project-info.ts";

/** The reusable server manager's renderer-facing state and references. */
export type { ServerReferences, ServersState } from "@deskmvc/devserver";

if (process.versions.electron) {
  void import("electron").then(({ app }) => app.once("will-quit", terminateAllServers));
}

/** The Kanban project's development server configuration. */
export class Servers {
  /**
   * Opens the project's development server manager.
   *
   * @param root - The project workspace root.
   * @param project - The project metadata and source directory.
   * @returns The initialized server manager.
   */
  static open(root: string, project: ProjectInfo) {
    return openDevServers(root, {
      defaultPortMode: "auto",
      defaults: [{ id: "web", name: "App", directory: project.sourceDirectory, command: "vite", args: [...devServerPresets[0].args], port: 5173, portMode: "auto" }],
      additionalBinDirectories: [fileURLToPath(new URL("../../node_modules/.bin", import.meta.url))],
    });
  }
}
