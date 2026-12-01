"use strict";
// stride:// deep links, main-process side. Main does NOT act on a link. It validates the shape against a fixed allowlist, brings the
// window forward, and hands the raw string to the main window, which parses it (shared parseDeepLink) and asks the user to confirm.
// No destructive verb exists in the allowlist: add / search / open task|note|course|journal only. Links wait in a small in-memory queue
// until the renderer says it is ready (cold start by link). Nothing is written to disk, nothing is logged (a link may carry task text).
const MAX_LEN = 2000;
const MAX_PENDING = 10;
const ID = "[A-Za-z0-9_\\-:.]{1,128}";
const ALLOWED = new RegExp(`^stride://(?:(?:add|search)\\?[^\\s]*|(?:task|note|course)/${ID}|journal/\\d{4}-\\d{2}-\\d{2})$`);

/** Returns the trimmed link when it is an allowed stride:// link, else null. */
function validateDeepLink(raw) {
  if (typeof raw !== "string" || raw.length > MAX_LEN) return null;
  const s = raw.trim();
  if (/[\u0000-\u001F\u007F]/.test(s)) return null;
  return ALLOWED.test(s) ? s : null;
}
function extractFromArgv(argv) {
  return (Array.isArray(argv) ? argv : []).filter((a) => typeof a === "string" && /^stride:\/\//i.test(a)).slice(0, MAX_PENDING);
}

function createDeepLinks({ ipcMain, getMainWindow, showMainWindow }) {
  let attached = null; let rendererReady = false; let pending = [];
  const fromMain = (e) => { const w = getMainWindow(); return !!w && !w.isDestroyed() && !!e && e.sender === w.webContents; };
  function deliver(url) { const w = getMainWindow(); try { w.webContents.send("app:deepLink", url); return true; } catch { return false; } }
  return {
    validate: validateDeepLink,
    extractFromArgv,
    handle(raw) {
      const url = validateDeepLink(raw); if (!url) return false;
      try { showMainWindow(); } catch { /* window may be gone */ }
      const w = getMainWindow();
      if (rendererReady && w && !w.isDestroyed() && pending.length === 0) { if (deliver(url)) return true; }
      if (pending.length >= MAX_PENDING) pending.shift();
      pending.push(url); return true;
    },
    attachMainWindow(win) { attached = win; rendererReady = false; try { win.webContents.on("did-start-loading", () => { rendererReady = false; }); } catch { /* test double */ } },
    registerIpc() {
      // Cold-start drain: the renderer calls getPending() until it returns null. The first call also marks the renderer ready, so links that
      // arrive afterwards are pushed directly on app:deepLink.
      ipcMain.handle("app:getPendingDeepLink", async (e) => {
        if (!fromMain(e)) return null;
        rendererReady = true;
        return pending.length ? pending.shift() : null;
      });
    },
    _internals: { get pending() { return pending.slice(); }, get attached() { return attached; } },
  };
}

/** Registers the OS handler for stride:// (Windows registry / macOS / Linux xdg). Never throws; returns whether the OS accepted it.
 *  Linux .deb also needs MimeType x-scheme-handler/stride in the desktop entry (electron-builder linux.mimeTypes). */
function registerProtocol(app, { execPath, argv = [], defaultApp = false, resolve = (p) => p } = {}) {
  try {
    if (defaultApp && argv[1]) return !!app.setAsDefaultProtocolClient("stride", execPath, [resolve(argv[1])]);
    return !!app.setAsDefaultProtocolClient("stride");
  } catch { return false; }
}

module.exports = { createDeepLinks, validateDeepLink, extractFromArgv, registerProtocol, MAX_LEN, MAX_PENDING };
