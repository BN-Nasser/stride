"use strict";
// Global quick-add hotkey, main-process side (P01). The hotkey only brings the main window forward and tells the renderer to open its
// quick-add palette ("quickadd:open"). Main never creates a task. Config is device-local (own file in userData), not synced, not in backups.
// It registers and unregisters ONLY its own accelerator, so it never disturbs Quick Capture's shortcut.
const DEFAULTS = { win32: ["Control+Alt+A", "Control+Alt+Y"], linux: ["Control+Alt+A", "Control+Alt+Y"], darwin: ["Command+Shift+A", "Command+Option+A"] };
const MODS = new Set(["control", "ctrl", "alt", "option", "command", "cmd", "commandorcontrol", "cmdorctrl", "super", "meta", "shift", "altgr"]);
const STRONG = new Set(["control", "ctrl", "alt", "option", "command", "cmd", "commandorcontrol", "cmdorctrl", "super", "meta"]);
const KEY = /^(?:[A-Za-z0-9]|F(?:[1-9]|1\d|2[0-4])|Space|Tab|Enter|Return|Escape|Esc|Backspace|Delete|Insert|Home|End|PageUp|PageDown|Up|Down|Left|Right|Plus|[-=;,./`'\[\]\\])$/;

/** A global accelerator must carry at least one non-Shift modifier and end in exactly one plain key. Returns {ok, normalized} or {ok:false, error}. */
function validateAccelerator(acc) {
  if (typeof acc !== "string") return { ok: false, error: "bad-accelerator" };
  const a = acc.trim(); if (!a || a.length > 60) return { ok: false, error: "bad-accelerator" };
  const parts = a.split("+").map((p) => p.trim()); if (parts.length < 2 || parts.some((p) => !p)) return { ok: false, error: "bad-accelerator" };
  const key = parts[parts.length - 1], mods = parts.slice(0, -1);
  if (MODS.has(key.toLowerCase()) || !KEY.test(key)) return { ok: false, error: "bad-accelerator" };
  if (!mods.every((m) => MODS.has(m.toLowerCase())) || !mods.some((m) => STRONG.has(m.toLowerCase()))) return { ok: false, error: "bad-accelerator" };
  return { ok: true, normalized: a };
}

function createQuickAdd({ electron, fs, configFile, getMainWindow, showMainWindow, getReserved = () => [], platform = process.platform, log = () => {} }) {
  const { globalShortcut, ipcMain } = electron;
  let status = { registered: false, accelerator: null, tried: [], reason: "not-started" };
  let current = null; let started = false;
  const fromMain = (e) => { const w = getMainWindow(); return !!w && !w.isDestroyed() && !!e && e.sender === w.webContents; };

  function readConfig() {
    try { const c = JSON.parse(fs.readFileSync(configFile, "utf8")); const v = typeof c.accelerator === "string" ? validateAccelerator(c.accelerator) : null; return { accelerator: v && v.ok ? v.normalized : null, enabled: c.enabled !== false }; } catch { return { accelerator: null, enabled: true }; }
  }
  function writeConfig(cfg) { try { const tmp = configFile + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(cfg)); fs.renameSync(tmp, configFile); return true; } catch { return false; } }
  function fire() {
    try { showMainWindow(); } catch { /* ignore */ }
    const w = getMainWindow(); try { if (w && !w.isDestroyed()) w.webContents.send("quickadd:open"); } catch { /* ignore */ }
  }
  function register() {
    try { if (current) globalShortcut.unregister(current); } catch { /* nothing */ }
    current = null;
    const cfg = readConfig();
    if (!cfg.enabled) { status = { registered: false, accelerator: null, tried: [], reason: "disabled" }; return status; }
    const reserved = new Set((getReserved() || []).filter(Boolean).map((s) => String(s).toLowerCase()));
    const cands = [...(cfg.accelerator ? [cfg.accelerator] : []), ...(DEFAULTS[platform] || DEFAULTS.linux)].filter((a, i, all) => all.indexOf(a) === i && !reserved.has(a.toLowerCase()));
    const tried = [];
    for (const acc of cands) {
      let ok = false; try { ok = !!globalShortcut.register(acc, fire); } catch { ok = false; }
      tried.push({ accelerator: acc, ok });
      if (ok) { current = acc; status = { registered: true, accelerator: acc, tried, reason: "ok" }; return status; }
    }
    status = { registered: false, accelerator: null, tried, reason: "all-taken" }; log("quick-add: no global shortcut registered");
    return status;
  }
  function registerIpc() {
    ipcMain.handle("quickadd:getStatus", async (e) => (fromMain(e) ? { ...status, config: readConfig() } : null));
    ipcMain.handle("quickadd:setShortcut", async (e, acc) => {
      if (!fromMain(e)) return null;
      let next = null;
      if (acc !== null) { const v = validateAccelerator(acc); if (!v.ok) return { ...status, error: v.error }; if ((getReserved() || []).some((r) => r && String(r).toLowerCase() === v.normalized.toLowerCase())) return { ...status, error: "reserved" }; next = v.normalized; }
      if (!writeConfig({ ...readConfig(), accelerator: next })) return { ...status, error: "write" };
      return { ...register(), config: readConfig() };
    });
    ipcMain.handle("quickadd:setEnabled", async (e, on) => {
      if (!fromMain(e)) return null;
      if (typeof on !== "boolean") return { ...status, error: "bad-enabled" };
      if (!writeConfig({ ...readConfig(), enabled: on })) return { ...status, error: "write" };
      return { ...register(), config: readConfig() };
    });
  }
  return {
    start() { if (started) return status; started = true; registerIpc(); register(); return status; },
    register, getStatus: () => status, getAccelerator: () => current,
    dispose() { try { if (current) globalShortcut.unregister(current); } catch { /* ignore */ } current = null; },
  };
}

module.exports = { createQuickAdd, validateAccelerator, DEFAULTS };
