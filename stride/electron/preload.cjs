const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("electron", {
  getDesktopSources: (options) => ipcRenderer.invoke("get-desktop-sources", options),
  sendRecordingStatus: (isRecording) => ipcRenderer.send("update-recording-status", isRecording),
});
