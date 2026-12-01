"use strict";
// Sticky-note windows (P02), main process. Each note is a small frameless window (optionally always on top) that loads the app's own
// renderer at <appUrl>#/sticky/<id> (same pattern as #/capture). Notes, positions and flags live in ONE device-local file in userData
// (stride-sticky.json): not in the app store, so never synced, never in extras/selective sync, never in backups (backups read an allowlist of
// store keys only). Plain Node + injected Electron objects, so it runs under fake-based tests.
const DEFAULT_COLOR = "#fde68a";
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_NOTES = 200, MAX_TEXT = 20000, MIN_W = 160, MIN_H = 120, MAX_DIM = 1600, DEF_W = 260, DEF_H = 240;
const clamp = (v, lo, hi, d) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d);
const hex = (v, d) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : d);

function createStickyNotes({ electron, fs, path, file, preload, getMainWindow, now = Date.now, rand = () => Math.random().toString(36).slice(2, 8), setTimer = setTimeout, clearTimer = clearTimeout, log = () => {} }) {
  const { BrowserWindow, ipcMain, screen } = electron;
  let state = null, quitting = false, started = false, appUrl = "", writeTimer = null;
  const wins = new Map(); // note id -> BrowserWindow
  const byContents = new Map(); // webContents.id -> note id
  const saveTimers = new Map();
  const wantOpen = new Set(); // opened before appUrl was known

  function cleanNote(n) {
    if (!n || typeof n !== "object" || typeof n.id !== "string" || !ID_RE.test(n.id)) return null;
    return { id: n.id, content: typeof n.content === "string" ? n.content.slice(0, MAX_TEXT) : "", color: hex(n.color, DEFAULT_COLOR),
      x: Number.isFinite(n.x) ? Math.round(n.x) : null, y: Number.isFinite(n.y) ? Math.round(n.y) : null, w: clamp(n.w, MIN_W, MAX_DIM, DEF_W), h: clamp(n.h, MIN_H, MAX_DIM, DEF_H),
      alwaysOnTop: n.alwaysOnTop === true, open: n.open === true, createdAt: Number.isFinite(n.createdAt) ? n.createdAt : 0, updatedAt: Number.isFinite(n.updatedAt) ? n.updatedAt : 0 };
  }
  function load() {
    if (state) return state;
    for (const p of [file, file + ".bak"]) {
      try { const j = JSON.parse(fs.readFileSync(p, "utf8")); if (j && Array.isArray(j.notes)) { state = { v: 1, notes: j.notes.map(cleanNote).filter(Boolean).slice(0, MAX_NOTES) }; return state; } } catch { /* try the next copy */ }
    }
    try { if (fs.existsSync(file)) fs.renameSync(file, file + ".corrupt-" + now()); } catch { /* keep going */ }
    state = { v: 1, notes: [] }; return state;
  }
  function writeNow() {
    if (writeTimer) { clearTimer(writeTimer); writeTimer = null; }
    try {
      const data = JSON.stringify(load()); const tmp = file + ".tmp";
      const fd = fs.openSync(tmp, "w");
      try { fs.writeSync(fd, data); try { fs.fsyncSync(fd); } catch { /* best effort */ } } finally { fs.closeSync(fd); }
      try { if (fs.existsSync(file)) fs.copyFileSync(file, file + ".bak"); } catch { /* best effort */ }
      fs.renameSync(tmp, file); return true;
    } catch { return false; }
  }
  const scheduleWrite = () => { if (!writeTimer) writeTimer = setTimer(() => { writeTimer = null; writeNow(); }, 400); };
  const find = (id) => (typeof id === "string" ? load().notes.find((n) => n.id === id) || null : null);
  const pub = (n) => ({ id: n.id, content: n.content, color: n.color, x: n.x, y: n.y, w: n.w, h: n.h, alwaysOnTop: n.alwaysOnTop, open: n.open, createdAt: n.createdAt, updatedAt: n.updatedAt });
  const list = () => load().notes.map(pub);
  const send = (win, ch, payload) => { try { if (win && !win.isDestroyed()) win.webContents.send(ch, payload); } catch { /* window closing */ } };
  function broadcast() { const l = list(); send(getMainWindow(), "sticky:changed", l); for (const w of wins.values()) send(w, "sticky:changed", l); }

  function bounds(n) {
    let areas = []; try { areas = screen.getAllDisplays().map((d) => d.workArea); } catch { /* none */ }
    if (!areas.length) { try { areas = [screen.getPrimaryDisplay().workArea]; } catch { areas = [{ x: 0, y: 0, width: 1280, height: 800 }]; } }
    const hit = (a) => Number.isFinite(n.x) && Number.isFinite(n.y) && n.x + 60 > a.x && n.x < a.x + a.width - 60 && n.y + 40 > a.y && n.y < a.y + a.height - 40;
    if (areas.some(hit)) return { x: n.x, y: n.y, width: n.w, height: n.h };
    const a = areas[0]; const k = wins.size % 8; // saved spot is off every display: cascade onto the primary work area
    return { x: a.x + 60 + k * 28, y: a.y + 60 + k * 28, width: n.w, height: n.h };
  }
  function openWindow(n) {
    const existing = wins.get(n.id);
    if (existing && !existing.isDestroyed()) { try { existing.show(); existing.focus(); } catch { /* ignore */ } return existing; }
    if (!appUrl) { wantOpen.add(n.id); n.open = true; scheduleWrite(); return null; }
    const win = new BrowserWindow({ ...bounds(n), minWidth: MIN_W, minHeight: MIN_H, show: false, frame: false, resizable: true, fullscreenable: false, maximizable: false,
      alwaysOnTop: n.alwaysOnTop, title: "Stride Sticky Note", backgroundColor: n.color,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload, webSecurity: true, spellcheck: false } });
    wins.set(n.id, win); byContents.set(win.webContents.id, n.id);
    try { win.webContents.setWindowOpenHandler(() => ({ action: "deny" })); } catch { /* test double */ }
    const saveBounds = () => {
      clearTimer(saveTimers.get(n.id));
      saveTimers.set(n.id, setTimer(() => { const cur = find(n.id); if (!cur || win.isDestroyed()) return; const r = win.getBounds(); cur.x = Math.round(r.x); cur.y = Math.round(r.y); cur.w = clamp(r.width, MIN_W, MAX_DIM, DEF_W); cur.h = clamp(r.height, MIN_H, MAX_DIM, DEF_H); scheduleWrite(); }, 300));
    };
    win.on("moved", saveBounds); win.on("resized", saveBounds);
    win.on("closed", () => { wins.delete(n.id); try { byContents.delete(win.webContents.id); } catch { /* destroyed */ } const cur = find(n.id); if (cur && !quitting) { cur.open = false; scheduleWrite(); broadcast(); } });
    win.once("ready-to-show", () => { try { win.show(); } catch { /* ignore */ } });
    try { win.setAlwaysOnTop(n.alwaysOnTop); } catch { /* hint only */ }
    win.loadURL(appUrl.replace(/#.*$/, "") + "#/sticky/" + n.id).catch((err) => log("sticky load failed", String(err && err.message)));
    n.open = true; scheduleWrite();
    return win;
  }

  function create(opts) {
    const s = load(); if (s.notes.length >= MAX_NOTES) return null;
    const o = opts && typeof opts === "object" ? opts : {}; const t = now();
    const id = `st-${t.toString(36)}-${rand()}`.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
    const n = { id, content: typeof o.content === "string" ? o.content.slice(0, MAX_TEXT) : "", color: hex(o.color, DEFAULT_COLOR), x: null, y: null, w: DEF_W, h: DEF_H, alwaysOnTop: o.alwaysOnTop === true, open: true, createdAt: t, updatedAt: t };
    s.notes.push(n); openWindow(n); writeNow(); broadcast(); return id;
  }
  function update(id, patch) {
    const n = find(id); const p = patch && typeof patch === "object" ? patch : null; if (!n || !p) return false;
    if (typeof p.content === "string") n.content = p.content.slice(0, MAX_TEXT);
    if (typeof p.color === "string") { n.color = hex(p.color, n.color); const w = wins.get(id); try { if (w && !w.isDestroyed()) w.setBackgroundColor(n.color); } catch { /* ignore */ } }
    if (typeof p.alwaysOnTop === "boolean") { n.alwaysOnTop = p.alwaysOnTop; const w = wins.get(id); try { if (w && !w.isDestroyed()) w.setAlwaysOnTop(n.alwaysOnTop); } catch { /* ignore */ } }
    n.updatedAt = now(); scheduleWrite(); broadcast(); return true;
  }
  function setBounds(id, b) {
    const n = find(id); if (!n || !b || typeof b !== "object") return false;
    const x = Number.isFinite(b.x) ? Math.round(b.x) : n.x, y = Number.isFinite(b.y) ? Math.round(b.y) : n.y;
    n.x = x; n.y = y; n.w = clamp(b.w, MIN_W, MAX_DIM, n.w); n.h = clamp(b.h, MIN_H, MAX_DIM, n.h);
    const w = wins.get(id); if (w && !w.isDestroyed() && Number.isFinite(n.x) && Number.isFinite(n.y)) { try { w.setBounds({ x: n.x, y: n.y, width: n.w, height: n.h }); } catch { /* ignore */ } }
    scheduleWrite(); broadcast(); return true;
  }
  function closeNote(id) { const n = find(id); if (!n) return false; n.open = false; wantOpen.delete(id); writeNow(); const w = wins.get(id); if (w && !w.isDestroyed()) { try { w.close(); } catch { /* ignore */ } } broadcast(); return true; }
  function remove(id) {
    const s = load(); const i = s.notes.findIndex((n) => n.id === id); if (i < 0) return false;
    s.notes.splice(i, 1); wantOpen.delete(id);
    const w = wins.get(id); wins.delete(id); if (w && !w.isDestroyed()) { try { byContents.delete(w.webContents.id); w.destroy(); } catch { /* ignore */ } }
    writeNow(); broadcast(); return true;
  }

  // Sender rules: the main window may act on any note; a sticky window only on its own id; anything else is refused.
  function who(e) {
    const m = getMainWindow();
    if (m && !m.isDestroyed() && e && e.sender === m.webContents) return { main: true };
    const id = e && e.sender ? byContents.get(e.sender.id) : undefined;
    return id ? { id } : null;
  }
  const may = (w, id) => !!w && (w.main === true || w.id === id);
  function registerIpc() {
    ipcMain.handle("sticky:list", async (e) => (who(e) ? list() : []));
    ipcMain.handle("sticky:create", async (e, o) => (who(e) ? create(o) : null));
    ipcMain.handle("sticky:getSelf", async (e, id) => { const w = who(e); const n = may(w, id) ? find(id) : null; return n ? pub(n) : null; });
    ipcMain.handle("sticky:update", async (e, id, patch) => (may(who(e), id) ? update(id, patch) : false));
    ipcMain.handle("sticky:setBounds", async (e, id, b) => (may(who(e), id) ? setBounds(id, b) : false));
    ipcMain.handle("sticky:setAlwaysOnTop", async (e, id, on) => (may(who(e), id) && typeof on === "boolean" ? update(id, { alwaysOnTop: on }) : false));
    ipcMain.handle("sticky:close", async (e, id) => (may(who(e), id) ? closeNote(id) : false));
    ipcMain.handle("sticky:remove", async (e, id) => (may(who(e), id) ? remove(id) : false));
    ipcMain.handle("sticky:open", async (e, id) => { const w = who(e); const n = w && w.main ? find(id) : null; if (!n) return false; openWindow(n); broadcast(); return true; });
  }
  return {
    setAppUrl(u) { appUrl = String(u || ""); if (appUrl) for (const id of [...wantOpen]) { wantOpen.delete(id); const n = find(id); if (n && n.open) openWindow(n); } },
    start() { if (started) return; started = true; registerIpc(); for (const n of load().notes.filter((m) => m.open)) { try { openWindow(n); } catch (e) { log("sticky restore failed", String(e && e.message)); } } },
    create, update, setBounds, close: closeNote, remove, list, flush: writeNow,
    dispose() { quitting = true; for (const t of saveTimers.values()) clearTimer(t); writeNow(); },
    _internals: { wins, state: load },
  };
}

module.exports = { createStickyNotes, DEFAULT_COLOR };
