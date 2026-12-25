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
  /** Reading tab link preview via main (public http/https only, capped). Resolves {ok, kind, text|reason}. */
  fetchLinkPreview: (url) => ipcRenderer.invoke("reading:fetchPreview", url),
  /** MCP local server: real connect command for this device; boot check. */
  mcpGetConnectInfo: () => ipcRenderer.invoke("mcp:getConnectInfo"),
  mcpDoctor: () => ipcRenderer.invoke("mcp:doctor"),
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
  buildText: () => ipcRenderer.invoke("backup:buildText"),
  deleteSnapshots: (ownerId, ids) => ipcRenderer.invoke("backup:deleteSnapshots", ownerId, ids),
});

// Google Drive sync bridge: main window only in the main process; tokens never reach the renderer.
// Google account sign-in bridge: system browser account chooser in main;
// only the one-time ID token returns to the renderer for Firebase.
contextBridge.exposeInMainWorld("strideAuth", {
  googleSignIn: () => ipcRenderer.invoke("auth:googleSignIn"),
});

contextBridge.exposeInMainWorld("strideDrive", {
  status: () => ipcRenderer.invoke("drive:status"),
  connect: () => ipcRenderer.invoke("drive:connect"),
  disconnect: () => ipcRenderer.invoke("drive:disconnect"),
  uploadSync: (payload, extras) => ipcRenderer.invoke("drive:uploadSync", payload, extras),
  downloadSync: () => ipcRenderer.invoke("drive:downloadSync"),
  uploadAttachment: (name, mime, base64) => ipcRenderer.invoke("drive:uploadAttachment", name, mime, base64),
  uploadBackup: (name, text) => ipcRenderer.invoke("drive:uploadBackup", name, text),
  downloadAttachmentByHash: (hash) => ipcRenderer.invoke("drive:downloadAttachmentByHash", hash),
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

// stride:// deep links. Main validates the link against an allowlist and hands over the raw string; the renderer parses it with the shared
// parseDeepLink and asks the user before anything is saved. Cold start: call getPending() until it returns null, then listen with onLink.
contextBridge.exposeInMainWorld("strideDeepLinks", {
  getPending: () => ipcRenderer.invoke("app:getPendingDeepLink"),
  onLink: (cb) => { const l = (_e, url) => cb?.(url); ipcRenderer.on("app:deepLink", l); return () => ipcRenderer.removeListener("app:deepLink", l); },
});

// Global quick-add hotkey. Main only focuses the window and sends "open"; the renderer palette creates the task.
contextBridge.exposeInMainWorld("strideQuickAdd", {
  getStatus: () => ipcRenderer.invoke("quickadd:getStatus"),
  setShortcut: (accelerator) => ipcRenderer.invoke("quickadd:setShortcut", accelerator),
  setEnabled: (on) => ipcRenderer.invoke("quickadd:setEnabled", !!on),
  onOpen: (cb) => { const l = () => cb?.(); ipcRenderer.on("quickadd:open", l); return () => ipcRenderer.removeListener("quickadd:open", l); },
});

// Sticky notes. Device-local, kept in main (stride-sticky.json). The main window can act on any note; a sticky window only on its own id.
contextBridge.exposeInMainWorld("strideSticky", {
  list: () => ipcRenderer.invoke("sticky:list"),
  create: (opts) => ipcRenderer.invoke("sticky:create", opts || {}),
  getSelf: (id) => ipcRenderer.invoke("sticky:getSelf", id),
  update: (id, patch) => ipcRenderer.invoke("sticky:update", id, patch),
  setBounds: (id, bounds) => ipcRenderer.invoke("sticky:setBounds", id, bounds),
  setAlwaysOnTop: (id, on) => ipcRenderer.invoke("sticky:setAlwaysOnTop", id, !!on),
  close: (id) => ipcRenderer.invoke("sticky:close", id),
  remove: (id) => ipcRenderer.invoke("sticky:remove", id),
  open: (id) => ipcRenderer.invoke("sticky:open", id),
  onChanged: (cb) => { const l = (_e, list) => cb?.(list); ipcRenderer.on("sticky:changed", l); return () => ipcRenderer.removeListener("sticky:changed", l); },
});
