const { contextBridge, ipcRenderer } = require("electron");

let nextId = 0;
const subscriptions = new Map();
contextBridge.exposeInMainWorld("deskMVC", {
  rendererReady(status) { ipcRenderer.send("desk-mvc:renderer-ready", status); },
  onCommand(callback) {
    const receive = (_event, command) => callback(command);
    ipcRenderer.on("desk-mvc:command", receive);
    return () => ipcRenderer.removeListener("desk-mvc:command", receive);
  },
  setCommandState(state) { return ipcRenderer.invoke("desk-mvc:command-state", state); },
  subscribe(name, callback, snapshot) {
    let group = subscriptions.get(name);
    if (!group) {
      group = new Set();
      subscriptions.set(name, group);
    }
    let active = true;
    let cursor = -1;
    const pending = [];
    const receive = (_event, channel, update) => {
      if (channel !== name || !active) return;
      if (cursor < 0) pending.push(update);
      else if (update.cursor > cursor) { cursor = update.cursor; callback(update); }
    };
    group.add(receive);
    ipcRenderer.on("desk-mvc:event", receive);
    const ready = ipcRenderer.invoke("desk-mvc:subscribe", name).then(initial => {
      if (!active) return;
      cursor = initial.cursor;
      snapshot(initial);
      for (const update of pending) receive(null, name, update);
      pending.length = 0;
    });
    const unsubscribe = () => {
      if (!active) return;
      active = false;
      group.delete(receive);
      ipcRenderer.removeListener("desk-mvc:event", receive);
      if (!group.size) {
        subscriptions.delete(name);
        void ipcRenderer.invoke("desk-mvc:unsubscribe", name).catch(() => {});
      }
    };
    return { ready: ready.catch(error => { unsubscribe(); throw error; }), unsubscribe };
  },
  async dispatch(route, body, onData) {
    const id = ++nextId;
    let revision = 0;

    function deliver(update) {
      if (update?.result.kind === "view" && update.revision > revision) {
        revision = update.revision;
        onData(update.result.props);
      }
    }

    function receive(_event, requestId, update) {
      if (requestId === id) deliver(update);
    }

    if (onData) ipcRenderer.on("desk-mvc:props", receive);
    try {
      const latest = await ipcRenderer.invoke("desk-mvc:dispatch", id, route, body);
      if (onData) deliver(latest);
      return latest?.result;
    } finally {
      if (onData) ipcRenderer.removeListener("desk-mvc:props", receive);
    }
  },
});
