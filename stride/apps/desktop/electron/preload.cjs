const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("strideDesktop", {
  /** True in packaged/dev Electron renderer (not the browser). */
  isDesktopApp: true,
  getVersion: () => ipcRenderer.invoke("app:getVersion"),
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
