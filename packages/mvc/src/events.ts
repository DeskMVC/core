import type { IpcMain, IpcMainInvokeEvent, WebContents } from "electron";
import { pathToFileURL } from "node:url";
import type { Json } from "./dispatch.ts";

import type { LogEntry } from "./event-types.ts";
export type { DeskMVCEvent, EventSnapshot, LogEntry } from "./event-types.ts";

export type EventChannelOptions = { authorize?: (sender: WebContents) => boolean };
type Channel = { cursor: number; snapshot: () => Json; listeners: Map<WebContents, () => void>; authorize: (sender: WebContents) => boolean };
const channels = new Map<string, Channel>();

/** Register an application event channel before publishing its updates. */
export function createEventChannel<Data extends Json, Snapshot extends Json = Data>(name: string, snapshot: () => Snapshot, { authorize = () => true }: EventChannelOptions = {}) {
  if (!/^[a-zA-Z0-9._:-]+$/.test(name) || channels.has(name)) throw new Error("Invalid or duplicate event channel.");
  const channel: Channel = { cursor: 0, snapshot, listeners: new Map(), authorize };
  channels.set(name, channel);
  return {
    publish(data: Data) {
      const update = { cursor: ++channel.cursor, data };
      for (const [listener, cleanup] of channel.listeners) {
        if (listener.isDestroyed() || !channel.authorize(listener)) cleanup();
        else listener.send("desk-mvc:event", name, update);
      }
    },
  };
}

export function registerEvents(ipc: IpcMain, renderer: string) {
  const url = pathToFileURL(renderer).href;
  function authorize(event: IpcMainInvokeEvent) {
    if (!event.senderFrame || event.senderFrame.parent || event.senderFrame.url.split("#")[0] !== url) throw new Error("Unrecognized DeskMVC renderer.");
  }
  ipc.handle("desk-mvc:subscribe", (event, name: string) => {
    authorize(event);
    const channel = channels.get(name);
    if (!channel) throw new Error("Unknown event channel.");
    const sender = event.sender;
    if (!channel.authorize(sender)) throw new Error("Event channel access denied.");
    if (!channel.listeners.has(sender)) {
      const cleanup = () => {
        channel.listeners.delete(sender);
        sender.removeListener("destroyed", cleanup);
        sender.removeListener("did-navigate", cleanup);
      };
      channel.listeners.set(sender, cleanup);
      sender.once("destroyed", cleanup);
      sender.once("did-navigate", cleanup);
    }
    return { cursor: channel.cursor, data: channel.snapshot() };
  });
  ipc.handle("desk-mvc:unsubscribe", (event, name: string) => {
    authorize(event);
    channels.get(name)?.listeners.get(event.sender)?.();
  });
}

/** Keep bounded log history available to newly connected renderers. */
export function createLogChannel(name: string, limit = 1000, options?: EventChannelOptions) {
  if (!Number.isSafeInteger(limit) || limit < 1) throw new Error("Expected a positive log history limit.");
  const entries: LogEntry[] = [];
  let nextId = 0;
  const channel = createEventChannel<LogEntry, LogEntry[]>(name, () => [...entries], options);
  return {
    append(message: string, level: LogEntry["level"] = "info") {
      const entry = { id: String(++nextId), message, level, time: new Date().toISOString() };
      entries.push(entry);
      if (entries.length > limit) entries.shift();
      channel.publish(entry);
      return entry;
    },
  };
}
