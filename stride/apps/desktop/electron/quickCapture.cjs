// Quick Capture (main process): global shortcut, hidden always-on-top capture window, queue hand-off to the main window.
// The capture window NEVER writes the app store. It sends the capture here; the queue file is written first, then the main window (alive in
// the tray, see win.on('close') in main.cjs) applies it with the normal note/course operations and acks. Electron objects are injected so the
// logic runs under plain Node tests.
const DEFAULT_ACCELERATORS = {
  win32: ["Control+Alt+N", "Control+Shift+Space", "Control+Alt+Q"],
  linux: ["Control+Alt+N", "Control+Shift+Space", "Control+Alt+Q"],
  darwin: ["Command+Shift+Space", "Command+Option+N"],
};
const WINDOW_SIZE = { width: 440, height: 560 };

/** Call BEFORE app ready on Linux: routes globalShortcut through the XDG GlobalShortcuts portal (needed on Wayland) and sets the portal identity. */
function prepareLinuxShortcuts(app, platform = process.platform) {
  if (platform !== "linux") return { applied: false };
  try { app.commandLine.appendSwitch("enable-features", "GlobalShortcutsPortal"); } catch { /* switch is a hint only */ }
  try { if (typeof app.setDesktopName === "function") app.setDesktopName("stride.desktop"); } catch { /* identity is a hint only */ }
  return { applied: true };
}

function createQuickCapture({ electron, fs, path, platform = process.platform, env = process.env, queue, configFile, preload, getMainWindow, log = () => {} }) {
  const { BrowserWindow, globalShortcut, ipcMain, screen } = electron;
  let appUrl = "";
  let captureWin = null;
  let rendererReady = false;
  let quitting = false;
  let attachedMain = null;
  let captureContext = null; // latest folders/courses/notes/rules snapshot published by the main window (read-only data for the picker)
  let started = false;
  let registeredAcc = null; // only this accelerator is ever unregistered here; other features (quick-add) own their own global shortcuts
  const wayland = platform === "linux" && (env.XDG_SESSION_TYPE === "wayland" || !!env.WAYLAND_DISPLAY);
  let status = { registered: false, accelerator: null, tried: [], reason: "not-started", wayland };

  function readConfig() {
    try { const c = JSON.parse(fs.readFileSync(configFile, "utf8")); return { accelerator: typeof c.accelerator === "string" && c.accelerator ? c.accelerator : null, enabled: c.enabled !== false }; } catch { return { accelerator: null, enabled: true }; }
  }
  function writeConfig(cfg) {
    try { const tmp = configFile + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(cfg)); fs.renameSync(tmp, configFile); return true; } catch { return false; }
  }

  function registerShortcut() {
    try { if (registeredAcc) globalShortcut.unregister(registeredAcc); } catch { /* nothing registered */ }
    registeredAcc = null;
    const cfg = readConfig();
    if (!cfg.enabled) { status = { registered: false, accelerator: null, tried: [], reason: "disabled", wayland }; return status; }
    const cands = [...(cfg.accelerator ? [cfg.accelerator] : []), ...(DEFAULT_ACCELERATORS[platform] || DEFAULT_ACCELERATORS.linux)].filter((a, i, all) => all.indexOf(a) === i);
    const tried = [];
    for (const acc of cands) {
      let ok = false;
      try { ok = !!globalShortcut.register(acc, () => toggle()); } catch { ok = false; }
      tried.push({ accelerator: acc, ok });
      if (ok) { registeredAcc = acc; status = { registered: true, accelerator: acc, tried, reason: "ok", wayland }; return status; }
    }
    status = { registered: false, accelerator: null, tried, reason: wayland ? "wayland-portal-refused" : "all-taken", wayland };
    log("quick capture: no global shortcut registered", status.reason);
    return status;
  }

  function ensureWindow() {
    if (captureWin && !captureWin.isDestroyed()) return captureWin;
    const win = new BrowserWindow({
      ...WINDOW_SIZE, show: false, frame: false, resizable: false, skipTaskbar: true, alwaysOnTop: true, fullscreenable: false,
      minimizable: false, maximizable: false, title: "Stride Quick Capture", backgroundColor: "#080b14",
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: false, preload },
    });
    try { win.setAlwaysOnTop(true, "screen-saver"); } catch { /* level is a hint (not honored by every Linux compositor) */ }
    win.on("close", (e) => { if (!quitting) { e.preventDefault(); win.hide(); } });
    captureWin = win;
    if (appUrl) win.loadURL(appUrl.replace(/#.*$/, "") + "#/capture").catch((err) => log("quick capture window load failed", String(err && err.message)));
    return win;
  }

  function place(win) {
    try {
      const pt = screen.getCursorScreenPoint(); const d = screen.getDisplayNearestPoint(pt); const wa = d.workArea;
      const [w, h] = win.getSize();
      win.setPosition(Math.round(wa.x + (wa.width - w) / 2), Math.round(wa.y + Math.min(wa.height * 0.18, wa.height - h)));
    } catch { /* default position */ }
  }
  function show() {
    const win = ensureWindow();
    place(win);
    win.show(); win.focus();
    try { win.webContents.send("capture:shown"); } catch { /* renderer not ready: it focuses its editor on load */ }
    return true;
  }
  function hide() { if (captureWin && !captureWin.isDestroyed()) captureWin.hide(); return true; }
  function toggle() { if (captureWin && !captureWin.isDestroyed() && captureWin.isVisible()) return hide(); return show(); }

  function flush() {
    const win = getMainWindow();
    if (!rendererReady || !win || win.isDestroyed()) return false;
    const entries = queue.pending();
    if (!entries.length) return true;
    try { win.webContents.send("capture:apply", entries); return true; } catch { return false; }
  }

  const fromCapture = (e) => !!(captureWin && !captureWin.isDestroyed() && e && e.sender === captureWin.webContents);
  const fromMain = (e) => { const m = getMainWindow(); return !!(m && !m.isDestroyed() && e && e.sender === m.webContents); };
  const fromKnown = (e) => fromCapture(e) || fromMain(e);

  function registerIpc() {
    ipcMain.handle("capture:submit", async (e, payload) => {
      if (!fromKnown(e)) return { ok: false, reason: "untrusted-sender" };
      const r = queue.enqueue(payload || {});
      if (!r.ok) return r; // the capture window stays open with its draft
      if (fromCapture(e)) hide();
      flush();
      return { ok: true, queued: true, duplicate: !!r.duplicate };
    });
    ipcMain.handle("capture:rendererReady", async (e) => {
      if (!fromMain(e)) return { ok: false, reason: "untrusted-sender" };
      rendererReady = true; flush();
      return { ok: true, pending: queue.pending().length };
    });
    ipcMain.handle("capture:setContext", async (e, ctx) => {
      if (!fromMain(e)) return false;
      if (!ctx || typeof ctx !== "object") return false;
      let size = 0; try { size = JSON.stringify(ctx).length; } catch { return false; }
      if (size > 4000000) return false;
      captureContext = ctx;
      if (captureWin && !captureWin.isDestroyed()) { try { captureWin.webContents.send("capture:context", captureContext); } catch { /* window not ready: it pulls via getContext */ } }
      return true;
    });
    ipcMain.handle("capture:getContext", async (e) => (fromKnown(e) ? captureContext : null));
    ipcMain.handle("capture:ack", async (e, id) => (fromMain(e) ? queue.ack(String(id)) : false));
    ipcMain.handle("capture:open", async (e) => (fromKnown(e) ? show() : false));
    ipcMain.handle("capture:hide", async (e) => (fromKnown(e) ? hide() : false));
    ipcMain.handle("capture:getStatus", async (e) => (fromKnown(e) ? { ...status, config: readConfig(), pending: queue.pending().length } : null));
    ipcMain.handle("capture:setEnabled", async (e, on) => {
      if (!fromMain(e)) return null;
      if (typeof on !== "boolean") return { ...status, error: "bad-enabled" };
      const next = { ...readConfig(), enabled: on };
      if (!writeConfig(next)) return { ...status, error: "write" };
      const s = registerShortcut();
      return { ...s, config: readConfig() };
    });
    ipcMain.handle("capture:setShortcut", async (e, acc) => {
      if (!fromMain(e)) return null;
      const cfg = readConfig(); const a = typeof acc === "string" ? acc.trim() : "";
      if (acc !== null && a.length > 60) return { ...status, error: "bad-accelerator" };
      const next = { ...cfg, accelerator: acc === null ? null : a || null };
      if (!writeConfig(next)) return { ...status, error: "write" };
      const s = registerShortcut();
      return { ...s, config: readConfig() };
    });
  }

  function attachMainWindow(win) {
    attachedMain = win; rendererReady = false;
    try { win.webContents.on("did-start-loading", () => { rendererReady = false; }); } catch { /* test double */ }
  }

  return {
    setAppUrl(u) { appUrl = String(u || ""); if (captureWin && !captureWin.isDestroyed() && appUrl) captureWin.loadURL(appUrl.replace(/#.*$/, "") + "#/capture").catch(() => {}); },
    attachMainWindow,
    start() { if (started) return status; started = true; registerIpc(); registerShortcut(); try { ensureWindow(); } catch (e) { log("quick capture window failed", String(e && e.message)); } return status; },
    show, hide, toggle, flush, registerShortcut,
    getStatus: () => status,
    dispose() { quitting = true; try { if (registeredAcc) globalShortcut.unregister(registeredAcc); } catch { /* ignore */ } registeredAcc = null; },
    _internals: { get rendererReady() { return rendererReady; }, get attachedMain() { return attachedMain; } },
  };
}

module.exports = { createQuickCapture, prepareLinuxShortcuts, DEFAULT_ACCELERATORS };
