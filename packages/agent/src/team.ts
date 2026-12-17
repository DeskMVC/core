import { dijkstra } from "./agents/dijkstra.ts";
import { engelbart } from "./agents/engelbart.ts";
import { hopper } from "./agents/hopper.ts";
import { knuth } from "./agents/knuth.ts";
import { lovelace } from "./agents/lovelace.ts";
import { torvalds } from "./agents/torvalds.ts";
import { turing } from "./agents/turing.ts";

export { dijkstra, engelbart, hopper, knuth, lovelace, torvalds, turing };

export const teamAgents = [lovelace, torvalds, hopper, knuth, turing, dijkstra, engelbart] as const;
export type AgentId = (typeof teamAgents)[number]["id"];

export function getAgent(id: string) {
  return teamAgents.find(agent => agent.id === id);
}
