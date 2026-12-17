import index from "../team.json" with { type: "json" };
import type { AgentDefinition } from "./types.ts";

export function defineTeamAgent<Id extends string>(id: Id): AgentDefinition & { readonly id: Id } {
  const entry = index.find(agent => agent.id === id);
  if (!entry) throw new Error(`Missing DeskMVC team index entry for ${id}`);
  return { ...entry, id };
}
