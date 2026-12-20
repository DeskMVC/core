import type { Stage } from "./issue.ts";

/** The board operations available to the chat agent. */
export type BoardAction =
  | { tool: "create"; title: string; details: string; stage: Stage }
  | { tool: "edit"; id: string; title: string | null; details: string | null }
  | { tool: "move"; id: string; stage: Stage }
  | { tool: "mark_done"; id: string }
  | { tool: "feedback"; id: string; feedback: string }
  | { tool: "answer_dev"; id: string; questionId: string; answer: string };

