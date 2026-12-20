import { stripVTControlCharacters } from "node:util";
import type { CodexEvent } from "@deskmvc/codex";

/** A displayable Codex activity item and its current status. */
export type Activity = {
  id: string;
  label: string;
  status: "Running" | "Done" | "Failed";
  detail: string;
  output?: string;
};

/** Activity representations of Codex runtime events. */
export class ActivityEvents {
  /**
   * Converts a Codex event into an activity item.
   *
   * @param event - The incoming Codex event.
   * @returns The displayable activity, or undefined for an unsupported event.
   */
  static activityFromEvent(event: CodexEvent): Activity | undefined {
    if (!["item.started", "item.updated", "item.completed"].includes(event.type) ||
        !event.item || typeof event.item !== "object") return;

    const item = event.item as Record<string, unknown>;
    if (typeof item.id !== "string") return;
    const status = item.status === "failed" || (typeof item.exit_code === "number" && item.exit_code !== 0)
      ? "Failed" : event.type === "item.completed" || item.status === "completed" ? "Done" : "Running";
    const base = { id: item.id, status } as const;

    switch (item.type) {
      case "command_execution":
        if (typeof item.command !== "string") return;
        return {
          ...base,
          label: "Command",
          detail: item.command,
          output: typeof item.aggregated_output === "string" ? stripVTControlCharacters(item.aggregated_output).slice(-8_000) : undefined,
        };
      case "file_change": {
        const files = Array.isArray(item.changes) ? item.changes.flatMap(change => {
          if (typeof change?.path !== "string") return [];
          return [typeof change.kind === "string" ? `${change.kind} ${change.path}` : change.path];
        }) : [];
        return { ...base, label: "File changes", detail: files.join("\n") };
      }
      case "todo_list": {
        const steps = Array.isArray(item.items) ? item.items.flatMap(step => typeof step?.text === "string"
          ? [`${step.completed ? "✓" : "○"} ${step.text}`] : []) : [];
        return { ...base, label: "Plan", detail: steps.join("\n") };
      }
      case "agent_message":
        if (typeof item.text !== "string" || !item.text.trim() || item.text.trimStart().startsWith("{")) return;
        return { ...base, label: "Codex update", detail: item.text };
      default:
        return;
    }
  }
}
