import type { Json } from "./dispatch.ts";

export type DeskMVCEvent<Data = Json> = { cursor: number; data: Data };
export type EventSnapshot<Data = Json> = { cursor: number; data: Data };
export type LogEntry = { id: string; message: string; level: "info" | "warning" | "error"; time: string };
