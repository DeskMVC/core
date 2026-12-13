const { contextBridge, ipcRenderer } = require("electron");

let nextId = 0;
contextBridge.exposeInMainWorld("deskMVC", {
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
