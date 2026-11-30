const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("strideDesktop", {
  /** True in packaged/dev Electron renderer (not the browser). */
  isDesktopApp: true,
  getVersion: () => ipcRenderer.invoke("app:getVersion"),
  getFontBase64: (fileName) => ipcRenderer.invoke("app:getFontBase64", fileName),
  savePdf: (html, suggestedName, options = {}) => ipcRenderer.invoke("app:savePdf", { html, suggestedName, ...options }),
  notify: (payload) => ipcRenderer.invoke("notify", payload),
  /** Read-only Google Calendar ICS text via main (calendar.google.com over https only). Resolves {ok, text|reason}. */
  fetchIcs: (url) => ipcRenderer.invoke("calendar:fetchIcs", url),
  onNotificationsStop: (cb) => {
    const listener = () => cb?.();
    ipcRenderer.on("notifications:stop", listener);
    return () => ipcRenderer.removeListener("notifications:stop", listener);
  },
});

contextBridge.exposeInMainWorld("electron", {
  getDesktopSources: (options) => ipcRenderer.invoke("get-desktop-sources", options),
  sendRecordingStatus: (isRecording) => ipcRenderer.send("update-recording-status", isRecording),
  windowControls: {
    minimize: () => ipcRenderer.send("window:minimize"),
    toggleMaximize: () => ipcRenderer.send("window:toggleMaximize"),
    close: () => ipcRenderer.send("window:close"),
    onMaximizedChange: (cb) => {
      const listener = (e, val) => cb(val);
      ipcRenderer.on("window-maximized-change", listener);
      return () => ipcRenderer.removeListener("window-maximized-change", listener);
    }
  }
});

contextBridge.exposeInMainWorld("deviceBackup", {
  getConfig: () => ipcRenderer.invoke("backup:getConfig"),
  setConfig: (cfg) => ipcRenderer.invoke("backup:setConfig", cfg),
  runNow: () => ipcRenderer.invoke("backup:runNow"),
  chooseFile: () => ipcRenderer.invoke("backup:chooseFile"),
  listSnapshots: (ownerId) => ipcRenderer.invoke("backup:listSnapshots", ownerId),
  readSnapshot: (ownerId, id) => ipcRenderer.invoke("backup:readSnapshot", ownerId, id),
  writeSnapshot: (ownerId, opts) => ipcRenderer.invoke("backup:writeSnapshot", ownerId, opts),
  deleteSnapshots: (ownerId, ids) => ipcRenderer.invoke("backup:deleteSnapshots", ownerId, ids),
});

contextBridge.exposeInMainWorld("storage", {
  get: (key) => ipcRenderer.invoke("storage:get", key),
  set: (key, value) => ipcRenderer.invoke("storage:set", key, value),
  status: () => ipcRenderer.invoke("storage:status"),
  list: () => ipcRenderer.invoke("storage:list"),
  delete: (key) => ipcRenderer.invoke("storage:delete", key),
  setMany: (expectedRev, entries) => ipcRenderer.invoke("storage:setMany", expectedRev, entries),
});

// Quick Capture bridge. The capture window uses submit/open/hide/getStatus/onShown; the main window uses rendererReady/onApply/ack/setShortcut.
// The capture window never writes the app store: main queues the capture first, then the main window applies it and acks.
contextBridge.exposeInMainWorld("strideCapture", {
  submit: (payload) => ipcRenderer.invoke("capture:submit", payload),
  open: () => ipcRenderer.invoke("capture:open"),
  hide: () => ipcRenderer.invoke("capture:hide"),
  getStatus: () => ipcRenderer.invoke("capture:getStatus"),
  setShortcut: (accelerator) => ipcRenderer.invoke("capture:setShortcut", accelerator),
  setEnabled: (on) => ipcRenderer.invoke("capture:setEnabled", !!on),
  rendererReady: () => ipcRenderer.invoke("capture:rendererReady"),
  ack: (id) => ipcRenderer.invoke("capture:ack", id),
  setContext: (ctx) => ipcRenderer.invoke("capture:setContext", ctx),
  getContext: () => ipcRenderer.invoke("capture:getContext"),
  onContext: (cb) => { const l = (_e, ctx) => cb?.(ctx); ipcRenderer.on("capture:context", l); return () => ipcRenderer.removeListener("capture:context", l); },
  onApply: (cb) => { const l = (_e, entries) => cb?.(entries); ipcRenderer.on("capture:apply", l); return () => ipcRenderer.removeListener("capture:apply", l); },
  onShown: (cb) => { const l = () => cb?.(); ipcRenderer.on("capture:shown", l); return () => ipcRenderer.removeListener("capture:shown", l); },
});
