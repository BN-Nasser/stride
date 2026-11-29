const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("strideDesktop", {
  /** True in packaged/dev Electron renderer (not the browser). */
  isDesktopApp: true,
  getVersion: () => ipcRenderer.invoke("app:getVersion"),
  getFontBase64: (fileName) => ipcRenderer.invoke("app:getFontBase64", fileName),
  savePdf: (html, suggestedName, options = {}) => ipcRenderer.invoke("app:savePdf", { html, suggestedName, ...options }),
  notify: (payload) => ipcRenderer.invoke("notify", payload),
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
});

contextBridge.exposeInMainWorld("storage", {
  get: (key) => ipcRenderer.invoke("storage:get", key),
  set: (key, value) => ipcRenderer.invoke("storage:set", key, value),
  status: () => ipcRenderer.invoke("storage:status"),
  list: () => ipcRenderer.invoke("storage:list"),
  delete: (key) => ipcRenderer.invoke("storage:delete", key),
  setMany: (expectedRev, entries) => ipcRenderer.invoke("storage:setMany", expectedRev, entries),
});

