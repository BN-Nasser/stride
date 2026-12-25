const { app, BrowserWindow, screen, shell, dialog, ipcMain, desktopCapturer, Tray, Menu, nativeImage, Notification, globalShortcut, safeStorage, net } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const http = require("node:http");
const { createCaptureQueue } = require("./captureQueue.cjs");
const { createQuickCapture, prepareLinuxShortcuts } = require("./quickCapture.cjs");
const { createDeepLinks, registerProtocol } = require("./deepLinks.cjs");
const { createQuickAdd } = require("./quickAdd.cjs");
const { createStickyNotes } = require("./stickyNotes.cjs");
const { buildPrintOptions } = require("./pdfPrint.cjs");

// Linux dock / taskbar: avoid generic "desktop" WM_CLASS from package.json name — show as Stride.
app.setName("Stride");
// Quick Capture on Linux Wayland: global shortcuts go through the XDG portal; must be set before app ready.
prepareLinuxShortcuts(app);

if (!app.isPackaged) {
  app.on('web-contents-created', (e, webContents) => {
    webContents.on('console-message', (e, level, message, line, sourceId) => {
      console.log(`[Renderer] ${message}`);
    });
  });
}

const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  // --- SINGLE INSTANCE SUCCESS --- (Only runs for the master instance)
  app.setAppUserModelId('com.monasser.stride');
  app.on('second-instance', (_event, argv) => {
    // A stride:// link (Windows/Linux pass it in argv) is validated and handed to the main window; main performs no action from it.
    try { for (const u of deepLinks.extractFromArgv(argv)) deepLinks.handle(u); } catch { /* never block the focus handoff */ }
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      if (!mainWindow.isVisible()) mainWindow.show();
      mainWindow.focus();
    }
  });

  const DIST_DIR = path.join(__dirname, "..", "dist");
  const DIST_INDEX = path.join(DIST_DIR, "index.html");
  const PRELOAD_PATH = path.join(__dirname, "preload.cjs");

  // Path for Linux Tray icon (Workaround for ASAR/AppIndicator issues)
  const LINUX_TRAY_PATH = path.join(app.getPath('userData'), "stride_tray.png");
  const STATIC_PNG_PATH = path.join(__dirname, 'assets', 'icon.png');
  // High-fidelity Stairs icon fallback (PNG 22x22)
  const STAIRS_PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAABYAAAAWCAYAAADEtGw7AAAACXBIWXMAAAsTAAALEwEAmpwYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAJTSURBVHgB7VRLaxNRFP7mzkwnmTeNaNpYm6baatW0pS606kJxIbhREf8At+78A7p0I7pSXLpUBN0I6saFC90IunGhaAt9pW36SJvYxDzunY8zez7ujaZpY8NoC09yyZ055/vO+Zp7L0H/q2/VbT6T6fI6/Xm7u+vq40Gg1lfn6ejo+P6ezsjIQQ9Ho9Ojg4oMfHR7q9vaXV1VVaWVmhi4sLUqlU0vX19eL09PTh4OCgC980O9XW19d3u93uUqlUEm9vb/T8/Ezdblf0+/00OztLk5OTNDY2Rvl8XkwkEoyPZf7e3h69vLzQy8sLNRqN2NnZmdfv9zf6G8/3YOfn5y9ardZ9vV4XX7xer9NoNMTKygrDMERmsYyxGGPIMYZiNpsVp6en6eDggG9uburJZPIvC77+C/Z4PM/Ozs5is9mUnp6exIuLC2q1WtRoNCgej9PY2Bjl83mRscXpdFosFApULBam9fV1fnt7m5fL5Y8k+PL9/f3Xer0uNZtNamhokPr9PsXjcSoWi6JarYpCoSDyhXwhX+j9fp/u7+9FEAiK49v2I78TInV7vd7tarX67+vrK72vruj0uZbJby+bxYKBSEfCFfyBf6T6fTokAIiqCH8D8A8O3z+fzvfD4fXFtb86+trTEmBkmXl5diPr9XZ2dnaXV1lbE8iHq9LrAnuL+/F79+I0R7PB7fH5P7Y3Z/vB9zeuG0149p0P7m5sC0Y/owbX/849NPr6LntX5jXqN5jR79/NNDL4v0F5f56/9S/QeG6Tf2R9j/0AAAAABJRU5ErkJggg==";
  const TRAY_ICON_PATH = path.join(__dirname, 'assets', 'tray-icon.png');
  // Prefer the agreed tray art; fall back to the previous icon, then the inline PNG.
  const trayIconImage = () => {
    try {
      if (process.platform === 'linux') {
        // AppIndicator/AppTray cannot read icon files from inside the ASAR on some
        // distros, so materialize the chosen art to userData and load it from there.
        try {
          if (fs.existsSync(TRAY_ICON_PATH)) fs.copyFileSync(TRAY_ICON_PATH, LINUX_TRAY_PATH);
          else if (fs.existsSync(STATIC_PNG_PATH)) fs.copyFileSync(STATIC_PNG_PATH, LINUX_TRAY_PATH);
          else if (!fs.existsSync(LINUX_TRAY_PATH)) fs.writeFileSync(LINUX_TRAY_PATH, Buffer.from(STAIRS_PNG_B64, 'base64'));
          if (fs.existsSync(LINUX_TRAY_PATH)) {
            const img = nativeImage.createFromPath(LINUX_TRAY_PATH);
            if (!img.isEmpty()) return img;
          }
        } catch {}
      }
      if (fs.existsSync(TRAY_ICON_PATH)) return nativeImage.createFromPath(TRAY_ICON_PATH);
      if (fs.existsSync(STATIC_PNG_PATH)) return nativeImage.createFromPath(STATIC_PNG_PATH);
    } catch {}
    return nativeImage.createFromBuffer(Buffer.from(STAIRS_PNG_B64, 'base64'));
  };
  let NOTIFICATION_ICON;
  try {
    NOTIFICATION_ICON = trayIconImage();
  } catch {
    NOTIFICATION_ICON = undefined;
  }

  let tray = null;
  let mainWindow = null;
  // Quick Capture: global shortcut + hidden always-on-top window. It never writes the store; captures go through a queue file to the main window.
  const quickCapture = createQuickCapture({
    electron: { BrowserWindow, globalShortcut, ipcMain, screen },
    fs, path,
    queue: createCaptureQueue({ file: path.join(app.getPath("userData"), "stride-capture-queue.json"), fs }),
    configFile: path.join(app.getPath("userData"), "stride-capture-config.json"),
    preload: path.join(__dirname, "preload.cjs"),
    getMainWindow: () => mainWindow,
    log: (...a) => { try { console.log("[quick-capture]", ...a); } catch { /* no console */ } },
  });
  const showMainWindow = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    if (!mainWindow.isVisible()) mainWindow.show();
    mainWindow.focus();
  };
  // stride:// deep links (validated allowlist, no action in main), global quick-add hotkey (opens the renderer palette), sticky-note windows.
  const deepLinks = createDeepLinks({ ipcMain, getMainWindow: () => mainWindow, showMainWindow });
  app.on("open-url", (event, url) => { event.preventDefault(); deepLinks.handle(url); }); // macOS
  const quickAdd = createQuickAdd({
    electron: { globalShortcut, ipcMain }, fs,
    configFile: path.join(app.getPath("userData"), "stride-quickadd-config.json"),
    getMainWindow: () => mainWindow, showMainWindow,
    getReserved: () => [quickCapture.getStatus().accelerator],
    log: (...a) => { try { console.log("[quick-add]", ...a); } catch { /* no console */ } },
  });
  const stickyNotes = createStickyNotes({
    electron: { BrowserWindow, ipcMain, screen }, fs, path,
    file: path.join(app.getPath("userData"), "stride-sticky.json"),
    preload: path.join(__dirname, "preload.cjs"),
    getMainWindow: () => mainWindow,
    log: (...a) => { try { console.log("[sticky]", ...a); } catch { /* no console */ } },
  });
  let localServer = null;

  const STORAGE_FILE = path.join(app.getPath("userData"), "stride-storage.json");

  const STORAGE_BAK = STORAGE_FILE + ".bak";
  const STORAGE_TMP = STORAGE_FILE + ".tmp";
  let corruptCopied = false;
  let storageBlocked = false;
  let backupDegraded = false;
  // In-process durable-write revision: bumped by every acknowledged write (set, delete, setMany). A caller reads it BEFORE
  // reading the keys it will base a batch on, and storage:setMany refuses the batch if any write landed since. Not persisted:
  // it only has to be meaningful between a read and the apply inside one session.
  let storageRev = 0;

  function parseStorageFile(file) {
    const raw = fs.readFileSync(file, "utf8");
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("bad shape");
    return parsed;
  }

  function tryParse(file) {
    try {
      return fs.existsSync(file) ? parseStorageFile(file) : null;
    } catch {
      return undefined; // exists but unreadable
    }
  }

  // Keep BOTH failed files (primary and backup) as evidence, once per run.
  function preserveFailedFiles(includeBak) {
    if (corruptCopied) return;
    corruptCopied = true;
    const ts = Date.now();
    for (const [src, tag] of includeBak ? [[STORAGE_FILE, ".corrupt-"], [STORAGE_BAK, ".bak-corrupt-"]] : [[STORAGE_FILE, ".corrupt-"]]) {
      try {
        if (fs.existsSync(src)) fs.copyFileSync(src, STORAGE_FILE + tag + ts);
      } catch {}
    }
  }

  // Same on-disk format as before (one JSON object). The primary file is replaced atomically
  // (temp file + fsync + rename) and the previous good copy is kept as a .bak. A torn or
  // unparseable primary falls back to the last good copy. If primary AND backup are both unusable
  // the store is blocked: nothing is written over the evidence and nothing reads as "empty data".
  // Parsed-storage cache. Valid only while the primary file keeps the exact on-disk identity
  // (dev:ino:mtimeMs:ctimeMs:size) captured at fill time: an external atomic replacement changes
  // ino, an in-place edit changes mtimeMs, and an in-place edit with a restored mtime still
  // changes ctimeMs on Linux/macOS (change time cannot be set back). Own successful writes
  // refresh it; any failed write drops it. The cached object is frozen before it is ever
  // returned, so no caller can mutate cached truth (strict mode throws, sloppy mode no-ops);
  // the one mutating caller (storage:set) writes a copy. Maps containing nested objects are
  // never cached, so a shallow freeze is always sufficient.
  // Windows caveat: ctime there is creation time, so a same-size in-place edit with a restored
  // mtime could be missed; atomic replacements and normal edits are still caught.
  let storageCacheKey = null;
  let storageCacheMap = null;

  function storageIdentity(file) {
    const st = fs.statSync(file);
    return st.dev + ":" + st.ino + ":" + st.mtimeMs + ":" + st.ctimeMs + ":" + st.size;
  }

  function dropStorageCache() {
    storageCacheKey = null;
    storageCacheMap = null;
  }

  // Cache only flat maps (all values primitives). Returns the frozen cached object or null.
  function fillStorageCache(map) {
    try {
      if (!Object.values(map).every((v) => v === null || typeof v !== "object")) {
        dropStorageCache();
        return null;
      }
      storageCacheKey = storageIdentity(STORAGE_FILE);
      storageCacheMap = Object.freeze(map);
      return storageCacheMap;
    } catch {
      dropStorageCache();
      return null;
    }
  }

  function readStorageMap() {
    if (storageBlocked) return {};
    if (storageCacheMap) {
      try {
        if (storageIdentity(STORAGE_FILE) === storageCacheKey) return storageCacheMap;
      } catch {}
      dropStorageCache();
    }
    const p = tryParse(STORAGE_FILE);
    if (p) {
      fillStorageCache(p);
      return p;
    }
    dropStorageCache();
    const b = tryParse(STORAGE_BAK);
    if (p === null) {
      if (b) return b;
      if (b === null) return {}; // genuinely fresh install
    } else if (b) {
      preserveFailedFiles(false);
      return b;
    }
    // primary unreadable (or missing) and backup unreadable: block and keep evidence
    preserveFailedFiles(true);
    storageBlocked = true;
    return {};
  }

  function writeStorageMap(map) {
    if (storageBlocked) return false;
    try {
      const data = JSON.stringify(map);
      const fd = fs.openSync(STORAGE_TMP, "w");
      try {
        fs.writeSync(fd, data, 0, "utf8");
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      // Refresh the last-good backup via its own temp file so a failed copy can never damage it.
      try {
        if (fs.existsSync(STORAGE_FILE)) {
          parseStorageFile(STORAGE_FILE);
          fs.copyFileSync(STORAGE_FILE, STORAGE_BAK + ".tmp");
          fs.renameSync(STORAGE_BAK + ".tmp", STORAGE_BAK);
        }
        backupDegraded = false;
      } catch {
        backupDegraded = true;
        try { fs.rmSync(STORAGE_BAK + ".tmp", { force: true }); } catch {}
      }
      fs.renameSync(STORAGE_TMP, STORAGE_FILE);
      // The written map is cached frozen; storage:set hands us a private copy, so freezing it
      // cannot affect any caller-held state.
      fillStorageCache(map);
      storageRev += 1;
      return true;
    } catch {
      dropStorageCache();
      return false;
    }
  }

  // Startup gate. Returns true when it is safe to open the app.
  function resolveStorageAtStartup() {
    readStorageMap();
    if (!storageBlocked) return true;
    const choice = dialog.showMessageBoxSync({
      type: "error",
      title: "Stride data needs recovery",
      message: "Stride could not read your saved data",
      detail:
        "The main data file and its backup are both unreadable. Nothing has been changed or deleted: " +
        "copies of both files were saved next to them in " + app.getPath("userData") + ". " +
        "Stride will not sync or save anything until you choose.\n\n" +
        "Quit keeps everything as is. Start fresh sets the unreadable files aside (they are kept) and opens an empty Stride.",
      buttons: ["Quit (keep files)", "Start fresh (keep failed files)"],
      defaultId: 0,
      cancelId: 0,
    });
    if (choice !== 1) {
      app.isQuitting = true;
      app.quit();
      return false;
    }
    const ts = Date.now();
    for (const [src, tag] of [[STORAGE_FILE, ".failed-"], [STORAGE_BAK, ".bak-failed-"]]) {
      try {
        if (fs.existsSync(src)) fs.renameSync(src, STORAGE_FILE + tag + ts);
      } catch {}
    }
    storageBlocked = false;
    return true;
  }

  // MIME types for the local file server
  const MIME_TYPES = {
    ".html": "text/html", ".js": "application/javascript", ".css": "text/css",
    ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg",
    ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff": "font/woff",
    ".woff2": "font/woff2", ".ttf": "font/ttf", ".webp": "image/webp",
    ".webm": "video/webm", ".mp3": "audio/mpeg", ".mp4": "video/mp4",
    ".webmanifest": "application/manifest+json",
  };

  function startLocalServer() {
    return new Promise((resolve) => {
      const server = http.createServer((req, res) => {
        // Resolve the request inside DIST_DIR only (blocks ../ and encoded traversal).
        let rel;
        try {
          rel = decodeURIComponent(String(req.url || "/").split("?")[0].split("#")[0]);
        } catch {
          res.writeHead(400);
          res.end("Bad request");
          return;
        }
        if (rel.includes("\0")) {
          res.writeHead(400);
          res.end("Bad request");
          return;
        }
        const resolved = path.resolve(DIST_DIR, "." + path.sep + (rel === "/" ? "index.html" : rel.replace(/^[\\/]+/, "")));
        const insideDist = resolved === DIST_DIR || resolved.startsWith(DIST_DIR + path.sep);
        let filePath = DIST_INDEX;
        try {
          if (insideDist && fs.existsSync(resolved) && fs.statSync(resolved).isFile()) filePath = resolved;
        } catch {
          filePath = DIST_INDEX;
        }
        const ext = path.extname(filePath).toLowerCase();
        const contentType = MIME_TYPES[ext] || "application/octet-stream";
        try {
          const data = fs.readFileSync(filePath);
          res.writeHead(200, { "Content-Type": contentType, "X-Stride-App": "1" });
          res.end(data);
        } catch {
          res.writeHead(404);
          res.end("Not found");
        }
      });

      // The origin MUST stay http://127.0.0.1:49174: the Firebase session (IndexedDB) and local
      // sync state (localStorage) are scoped to it. Never fall back to a random port (that would
      // silently create a fresh storage origin). If the port stays busy, stop with a clear message.
      const FIXED_PORT = 49174;
      const RETRY_MS = 300;
      const MAX_WAIT_MS = 12000;
      const startedAt = Date.now();

      const failBusy = () => {
        const probe = http.get({ host: "127.0.0.1", port: FIXED_PORT, path: "/", timeout: 1500 }, (r) => {
          const isStride = r.headers["x-stride-app"] === "1";
          r.resume();
          explain(isStride);
        });
        probe.on("error", () => explain(false));
        probe.on("timeout", () => { probe.destroy(); explain(false); });
        const explain = (isStride) => {
          const msg = isStride
            ? "Another Stride window is already running (possibly under a different profile). Close it and start Stride again."
            : "Port 49174 is in use by another program. Stride needs this port to keep your sign-in and local sync data. Close the program using it and start Stride again.";
          console.error("[Stride] " + msg);
          dialog.showMessageBox({ type: "error", title: "Stride cannot start", message: "Stride cannot start safely", detail: msg, buttons: ["Quit"] })
            .finally(() => app.quit());
        };
      };

      const tryListen = () => {
        const onError = (e) => {
          server.removeListener("listening", onListening);
          if (e.code === "EADDRINUSE" && Date.now() - startedAt < MAX_WAIT_MS) {
            setTimeout(tryListen, RETRY_MS);
          } else if (e.code === "EADDRINUSE") {
            failBusy();
          } else {
            console.error("[Stride] local server error", e);
            dialog.showErrorBox("Stride cannot start", String(e && e.message ? e.message : e));
            app.quit();
          }
        };
        const onListening = () => {
          server.removeListener("error", onError);
          localServer = server;
          resolve(`http://127.0.0.1:${server.address().port}`);
        };
        server.once("error", onError);
        server.once("listening", onListening);
        server.listen(FIXED_PORT, "127.0.0.1");
      };
      tryListen();
    });
  }

  function resolveStartUrl() {
    const devUrl = process.env.STRIDE_DEV_URL || "http://127.0.0.1:5173";
    if (!app.isPackaged && process.env.STRIDE_DEV_URL) return { kind: "url", value: devUrl };
    if (!app.isPackaged && !fs.existsSync(DIST_INDEX)) return { kind: "url", value: devUrl };
    if (fs.existsSync(DIST_INDEX)) return { kind: "serve", value: null };
    return null;
  }

  function sendNotification(title, body, options = {}) {
    if (!Notification.isSupported()) return { ok: false, error: "Notifications not supported" };
    const notification = new Notification({
      title: String(title || "Stride"),
      body: String(body || ""),
      icon: NOTIFICATION_ICON,
      silent: Boolean(options.silent),
    });

    if (typeof options.subtitle === "string" && options.subtitle.trim()) {
      notification.subtitle = options.subtitle.trim();
    }

    if (typeof options.urgency === "string") {
      notification.urgency = options.urgency;
    }

    notification.on('click', () => {
      const win = BrowserWindow.getAllWindows()[0];
      if (win) {
        if (win.isMinimized()) win.restore();
        win.show();
        win.focus();
      }
    });

    notification.show();
    return { ok: true };
  }

  function createMainWindow() {
    // Fit the window to the usable screen area so the bottom navigation is never cut off.
    const work = screen.getPrimaryDisplay().workAreaSize;
    const winW = Math.min(1280, work.width);
    const winH = Math.min(840, work.height);
    const win = new BrowserWindow({
      title: "Stride",
      width: winW,
      height: winH,
      minWidth: Math.min(980, winW),
      minHeight: Math.min(640, winH),
      backgroundColor: "#080b14",
      autoHideMenuBar: true,
      frame: false,
      show: false,
      icon: path.join(__dirname, 'assets', process.platform === 'win32' ? 'icon_v2.ico' : 'icon-256.png'),
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: false,
        backgroundThrottling: true,
        nativeWindowOpen: true,
        preload: PRELOAD_PATH,
      },
    });

    mainWindow = win;
    quickCapture.attachMainWindow(win);
    deepLinks.attachMainWindow(win);

    win.on('maximize', () => win.webContents.send('window-maximized-change', true));
    win.on('unmaximize', () => win.webContents.send('window-maximized-change', false));

    win.on('close', (e) => {
      if (!app.isQuitting) {
        e.preventDefault();
        win.hide();
      }
      return false;
    });

    win.once("ready-to-show", () => {
      win.show();
    });

    win.webContents.setWindowOpenHandler(({ url }) => {
      if (url.includes('accounts.google.com') || url.includes('firebaseapp.com') || url === 'about:blank' || url.startsWith('http://127.0.0.1')) {
        return { action: "allow" };
      }
      shell.openExternal(url);
      return { action: "deny" };
    });

    const target = resolveStartUrl();
    if (!target) {
      dialog.showErrorBox("Startup Error", "No app bundle found.");
      app.quit();
      return;
    }

    if (target.kind === "url") {
      quickCapture.setAppUrl(target.value);
      stickyNotes.setAppUrl(target.value);
      win.loadURL(target.value).catch(err => {
        console.error("Load Error:", err);
        app.quit();
      });
    } else {
      startLocalServer().then((localUrl) => {
        quickCapture.setAppUrl(localUrl);
        stickyNotes.setAppUrl(localUrl);
        win.loadURL(localUrl).catch(err => {
          console.error("Load Error:", err);
          app.quit();
        });
      });
    }
  }

  ipcMain.handle("get-desktop-sources", async (event, opts) => {
    return await desktopCapturer.getSources(opts);
  });

  ipcMain.on("window:minimize", () => { if (mainWindow) mainWindow.minimize(); });
  ipcMain.on("window:toggleMaximize", () => {
    if (mainWindow) {
      if (mainWindow.isMaximized()) mainWindow.unmaximize();
      else mainWindow.maximize();
    }
  });
  ipcMain.on("window:close", () => { if (mainWindow) mainWindow.hide(); });
  ipcMain.on("app:quit", () => { app.isQuitting = true; app.quit(); });
  ipcMain.handle("app:getVersion", () => app.getVersion());
  // MCP local server support: hand the settings UI the real command for this
  // device, and let it boot-check the server before offering connections. The
  // server enforces tokens itself against the mlpv4_mcp_grants record in the
  // store file, so revoking in settings takes effect on the next spawn.
  ipcMain.handle("mcp:getConnectInfo", async () => ({
    serverPath: path.join(__dirname, "..", "mcp", "server.mjs"),
    storePath: STORAGE_FILE,
    nodePath: process.execPath,
    runAsNode: true,
  }));
  ipcMain.handle("mcp:doctor", async () => {
    const { spawn } = require("node:child_process");
    const serverPath = path.join(__dirname, "..", "mcp", "server.mjs");
    return await new Promise((resolve) => {
      let out = "", errOut = "";
      let child;
      try {
        child = spawn(process.execPath, [serverPath, "--store", STORAGE_FILE, "--selftest"], { env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" } });
      } catch (e) { resolve({ ok: false, detail: String((e && e.message) || e) }); return; }
      const timer = setTimeout(() => { try { child.kill(); } catch {} resolve({ ok: false, detail: "timeout" }); }, 8000);
      child.stdout.on("data", (d) => { out += d; });
      child.stderr.on("data", (d) => { errOut += d; });
      child.on("error", (e) => { clearTimeout(timer); resolve({ ok: false, detail: String((e && e.message) || e) }); });
      child.on("close", (code) => { clearTimeout(timer); if (code !== 0) { resolve({ ok: false, detail: (errOut || out || "exit " + code).trim().slice(0, 300) }); return; } let tools = null; try { tools = JSON.parse(out.trim().split("\n").pop()).tools; } catch {} resolve({ ok: true, tools }); });
    });
  });
  ipcMain.handle("app:getFontBase64", async (_event, fileName = "") => {
    try {
      const safeName = path.basename(String(fileName || ""));
      if (!safeName.endsWith(".woff2")) {
        throw new Error("Only .woff2 files are allowed");
      }

      const candidates = [
        path.join(app.getAppPath(), "src", "assets", "fonts", safeName),
        path.join(app.getAppPath(), "dist", "assets", "fonts", safeName),
        path.join(__dirname, "..", "src", "assets", "fonts", safeName),
      ];

      const fontPath = candidates.find((p) => fs.existsSync(p));
      if (!fontPath) {
        throw new Error(`Font not found: ${safeName}`);
      }

      return fs.readFileSync(fontPath).toString("base64");
    } catch (error) {
      console.error("app:getFontBase64 failed:", error);
      return "";
    }
  });
  ipcMain.handle("notify", async (_event, payload = {}) => {
    try {
      const title = String(payload.title || "Stride");
      const body = String(payload.body || "");
      const options = {
        silent: Boolean(payload.silent),
        subtitle: payload.subtitle,
        urgency: payload.urgency,
      };
      return sendNotification(title, body, options);
    } catch (error) {
      return { ok: false, error: String(error?.message || error) };
    }
  });
  ipcMain.handle("storage:status", async () => {
    try { readStorageMap(); } catch {}
    return { blocked: storageBlocked, backupDegraded, rev: storageRev };
  });
  ipcMain.handle("storage:get", async (_event, key) => {
    try {
      const map = readStorageMap();
      // A blocked store (primary and backup unreadable) reports an empty map; that must not read as "key missing".
      if (storageBlocked) return { error: true };
      if (!Object.prototype.hasOwnProperty.call(map, String(key))) {
        return null;
      }
      return { value: String(map[String(key)]) };
    } catch {
      // A read error must not look like a missing key: the renderer would treat it as an empty fresh install.
      return { error: true };
    }
  });
  ipcMain.handle("storage:set", async (_event, key, value) => {
    try {
      const map = readStorageMap();
      // readStorageMap may return the frozen cache; never mutate it, write a copy.
      const next = Object.assign({}, map);
      next[String(key)] = String(value);
      return writeStorageMap(next);
    } catch {
      return false;
    }
  });
  // Own-store maintenance for an explicit reset. Both go through the same read/atomic-write path as storage:set,
  // and neither works while the store is blocked (unreadable data is never rewritten).
  ipcMain.handle("storage:list", async () => {
    try {
      const map = readStorageMap();
      if (storageBlocked) return { error: true, keys: [] };
      return { keys: Object.keys(map) };
    } catch {
      return { error: true, keys: [] };
    }
  });
  ipcMain.handle("storage:delete", async (_event, key) => {
    try {
      const map = readStorageMap();
      if (storageBlocked) return false;
      const k = String(key);
      if (!Object.prototype.hasOwnProperty.call(map, k)) return true;
      const next = Object.assign({}, map);
      delete next[k];
      return writeStorageMap(next);
    } catch {
      return false;
    }
  });
  // Atomic multi-key apply. All entries land in ONE temp+fsync+rename of the primary file, or none do. Refused (nothing
  // written) when the caller's expected revision is stale, i.e. some other write was acknowledged after the caller read its
  // base, or when the store is blocked. Values must be strings, like storage:set.
  ipcMain.handle("storage:setMany", async (_event, expectedRev, entries) => {
    try {
      if (storageBlocked) return { ok: false, reason: "blocked", rev: storageRev };
      if (!entries || typeof entries !== "object" || Array.isArray(entries)) return { ok: false, reason: "bad-args", rev: storageRev };
      const keys = Object.keys(entries);
      if (!keys.length || keys.some((k) => typeof entries[k] !== "string")) return { ok: false, reason: "bad-args", rev: storageRev };
      const map = readStorageMap();
      if (storageBlocked) return { ok: false, reason: "blocked", rev: storageRev };
      if (expectedRev !== storageRev) return { ok: false, reason: "stale", rev: storageRev };
      const next = Object.assign({}, map);
      for (const k of keys) next[k] = entries[k];
      if (!writeStorageMap(next)) return { ok: false, reason: "write", rev: storageRev };
      return { ok: true, rev: storageRev };
    } catch {
      return { ok: false, reason: "write", rev: storageRev };
    }
  });
  // Independent device backup (see deviceBackup.cjs): a scheduled one-way snapshot of this device's stored data into one chosen file.
  // It reads only the local store and has no account, sync or network dependency.
  const deviceBackup = require("./deviceBackup.cjs").createDeviceBackup({
    userDataDir: app.getPath("userData"),
    getSnapshot: () => { const map = readStorageMap(); return { blocked: storageBlocked, map }; },
    protectedPaths: [STORAGE_FILE, STORAGE_BAK, STORAGE_TMP],
    appVersion: app.getVersion(),
  });
  ipcMain.handle("backup:getConfig", async () => ({ config: deviceBackup.getConfig(), status: deviceBackup.getStatus() }));
  ipcMain.handle("backup:setConfig", async (_event, cfg) => deviceBackup.setConfig(cfg));
  ipcMain.handle("backup:runNow", async () => deviceBackup.runNow());
  // Multi-snapshot local backups (see snapshotStore.cjs). Device-local, main window only, owner-scoped, json only. This process builds the payload
  // from the same allowlist deviceBackup uses (no sessionKeys, tokens, uid or email); the renderer never hands in bytes.
  const snapshotStore = require("./snapshotStore.cjs").createSnapshotStore({ rootDir: path.join(app.getPath("userData"), "stride-backups") });
  const fromMainWin = (e) => !!mainWindow && !mainWindow.isDestroyed() && !!e && e.sender === mainWindow.webContents;
  ipcMain.handle("backup:listSnapshots", async (e, ownerId) => (fromMainWin(e) ? snapshotStore.listSnapshots(ownerId) : { ok: false, reason: "sender" }));
  ipcMain.handle("backup:readSnapshot", async (e, ownerId, id) => (fromMainWin(e) ? snapshotStore.readSnapshot(ownerId, id) : { ok: false, reason: "sender" }));
  ipcMain.handle("backup:writeSnapshot", async (e, ownerId, opts) => {
    if (!fromMainWin(e)) return { ok: false, reason: "sender" };
    const o = opts && typeof opts === "object" ? opts : {};
    const snap = { blocked: storageBlocked, map: readStorageMap() };
    if (snap.blocked) return { ok: false, reason: "store-blocked" };
    const built = require("./deviceBackup.cjs").buildBackupText(snap.map, { createdAt: Date.now(), appVersion: app.getVersion() });
    if (built.error) return { ok: false, reason: built.error };
    return snapshotStore.writeSnapshot(ownerId, { text: built.text, kind: o.kind, keepLast: o.keepLast, markers: Array.isArray(o.markers) ? o.markers.slice(0, 8) : [] });
  });
  ipcMain.handle("backup:buildText", async (e) => {
    if (!fromMainWin(e)) return { ok: false, reason: "sender" };
    const snap = { blocked: storageBlocked, map: readStorageMap() };
    if (snap.blocked) return { ok: false, reason: "store-blocked" };
    const built = require("./deviceBackup.cjs").buildBackupText(snap.map, { createdAt: Date.now(), appVersion: app.getVersion() });
    return built.error ? { ok: false, reason: built.error } : { ok: true, text: built.text };
  });
  ipcMain.handle("backup:deleteSnapshots", async (e, ownerId, ids) => (fromMainWin(e) ? snapshotStore.deleteSnapshots(ownerId, ids) : { ok: false, reason: "sender" }));
  // Read-only Google Calendar ICS fetch for the main window (see icsFetch.cjs): https + calendar.google.com only, GET, no cookies, size and time capped.
  // The URL is a secret: it is not logged here or in icsFetch, and results carry fixed reason codes only.
  const icsFetch = require("./icsFetch.cjs");
  ipcMain.handle("calendar:fetchIcs", async (e, url) => (fromMainWin(e) ? icsFetch.fetchIcs(url) : { ok: false, reason: "sender" }));
  // Reading tab link previews (see linkPreview.cjs): public http/https only, capped, no cookies.
  // Transport is Electron net so the system proxy/DNS of the user's machine is honoured.
  const linkPreview = require("./linkPreview.cjs");
  const netRequest = (u, { maxBytes, timeoutMs }) => new Promise((resolve, reject) => {
    const req = net.request({ method: "GET", url: u.toString(), redirect: "manual" });
    req.setHeader("Accept", "text/html,application/json;q=0.9,*/*;q=0.5");
    req.setHeader("User-Agent", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 Stride");
    const timer = setTimeout(() => { try { req.abort(); } catch {} reject("timeout"); }, timeoutMs);
    req.on("response", (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400) { clearTimeout(timer); resolve({ status, location: String(res.headers.location || ""), body: Buffer.alloc(0), contentType: "" }); return; }
      const chunks = []; let size = 0;
      res.on("data", (c) => { size += c.length; if (size <= maxBytes) chunks.push(c); });
      res.on("end", () => { clearTimeout(timer); resolve({ status, location: "", body: Buffer.concat(chunks), contentType: String(res.headers["content-type"] || "") }); });
      res.on("error", () => { clearTimeout(timer); reject("network"); });
    });
    req.on("error", () => { clearTimeout(timer); reject("network"); });
    req.end();
  });
  ipcMain.handle("reading:fetchPreview", async (e, url) => (fromMainWin(e) ? linkPreview.fetchPreview(url, { request: netRequest }) : { ok: false, reason: "sender" }));
  // Google Drive sync (see driveSync.cjs): one "Stride" folder on the user's own Drive holds the
  // sync file, backups and attachments. PKCE + system browser, drive.file scope, refresh token
  // encrypted by the OS keychain. Client id is build-time config, never user-pasted.
  const driveSync = require("./driveSync.cjs").createDriveSync({
    clientId: require("./buildConfig.cjs").resolveGoogleClientId(),
    clientSecret: require("./buildConfig.cjs").resolveGoogleClientSecret(),
    openExternal: (url) => shell.openExternal(url),
    tokenStore: require("./driveSync.cjs").createTokenStore(app.getPath("userData"), safeStorage),
  });
  const driveCall = (fn) => async (e, ...args) => {
    if (!fromMainWin(e)) return { ok: false, reason: "sender" };
    try { return await fn(...args); } catch (err) { return { ok: false, reason: String(err?.message || err) }; }
  };
  const googleAuth = require("./googleAuth.cjs").createGoogleAuth({
    clientId: require("./buildConfig.cjs").resolveGoogleClientId(),
    clientSecret: require("./buildConfig.cjs").resolveGoogleClientSecret(),
    openExternal: (url) => shell.openExternal(url),
  });
  ipcMain.handle("auth:googleSignIn", driveCall(() => googleAuth.signIn()));
  ipcMain.handle("drive:status", driveCall(() => driveSync.status()));
  ipcMain.handle("drive:connect", driveCall(() => driveSync.connect()));
  ipcMain.handle("drive:disconnect", driveCall(() => driveSync.disconnect()));
  ipcMain.handle("drive:uploadSync", driveCall((payload, extras) => driveSync.uploadSyncPayload(payload, extras)));
  ipcMain.handle("drive:downloadSync", driveCall(() => driveSync.downloadSyncPayload()));
  ipcMain.handle("drive:uploadAttachment", driveCall((name, mime, base64) => driveSync.uploadAttachment(name, mime, base64)));
  ipcMain.handle("drive:uploadBackup", driveCall((name, text) => driveSync.uploadBackup(name, text)));
  ipcMain.handle("drive:downloadAttachmentByHash", driveCall((hash) => driveSync.downloadAttachmentByHash(hash)));
  ipcMain.handle("backup:chooseFile", async () => {
    const r = await dialog.showSaveDialog(mainWindow || undefined, { title: "Choose the backup file", defaultPath: path.join(app.getPath("documents"), "stride-backup.json"), filters: [{ name: "Stride backup", extensions: ["json"] }] });
    return r.canceled || !r.filePath ? { canceled: true } : { canceled: false, filePath: r.filePath };
  });
  setTimeout(() => { try { const st = deviceBackup.start(); if (st && st.overdue) deviceBackup.runNow(); } catch {} }, 5000);
  ipcMain.handle("app:savePdf", async (_event, payload = {}) => {
    const html = String(payload.html || "").trim();
    const suggestedName = String(payload.suggestedName || "note.pdf");
    const pageSize = String(payload.pageSize || "A4").toUpperCase();
    const orientation = String(payload.orientation || "portrait").toLowerCase();
    if (!html) return { ok: false, canceled: true };

    const saveResult = await dialog.showSaveDialog(mainWindow || undefined, {
      title: "Save PDF",
      defaultPath: path.join(app.getPath("downloads"), suggestedName),
      filters: [{ name: "PDF", extensions: ["pdf"] }],
    });
    if (saveResult.canceled || !saveResult.filePath) return { ok: false, canceled: true };

    const printWindow = new BrowserWindow({
      show: false,
      webPreferences: { sandbox: true, contextIsolation: true, webSecurity: false },
    });
    // Temp file, not a data: URL — large notes (embedded fonts/images) can
    // exceed data-URL limits and fail to load.
    const tmpHtml = path.join(app.getPath("temp"), `stride-pdf-${Date.now()}.html`);
    try {
      fs.writeFileSync(tmpHtml, html, "utf8");
      await printWindow.loadFile(tmpHtml);
      try { await printWindow.webContents.executeJavaScript("document.fonts.ready"); } catch {}
      // PDF metadata title = file name, not the data: URL.
      try { await printWindow.webContents.executeJavaScript(`document.title = ${JSON.stringify(suggestedName.replace(/\.pdf$/i, ""))}`); } catch {}
      await new Promise((resolve) => setTimeout(resolve, 120));
      const pdf = await printWindow.webContents.printToPDF(buildPrintOptions(payload));
      fs.writeFileSync(saveResult.filePath, pdf);
      return { ok: true, filePath: saveResult.filePath };
    } catch (error) {
      return { ok: false, error: String(error?.message || error) };
    } finally {
      if (!printWindow.isDestroyed()) printWindow.destroy();
      try { fs.unlinkSync(tmpHtml); } catch {}
    }
  });
  ipcMain.on("update-recording-status", (event, isRecording) => {
    if (tray && !tray.isDestroyed()) {
      try {
        const recIcon = nativeImage.createFromDataURL('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI4IiBjeT0iOCIgcj0iNiIgZmlsbD0iI2Y1NTc2YyIvPjwvc3ZnPg==');
        let trayImage;
        trayImage = trayIconImage();
        tray.setImage(isRecording ? recIcon : trayImage);
      } catch (e) {
        console.error("Tray Update Error:", e);
      }
    }
  });

  app.whenReady().then(() => {
    try {
      let trayImage;
      trayImage = trayIconImage();
      
      tray = new Tray(trayImage);
      
      const contextMenu = Menu.buildFromTemplate([
        { label: `Stride Notes (v${app.getVersion()})`, enabled: false },
        { type: "separator" },
        { label: "Show App", click: () => { if (mainWindow) mainWindow.show(); } },
        { label: "Quick Capture", click: () => quickCapture.show() },
        { label: "New Sticky Note", click: () => stickyNotes.create({}) },
        { label: "Quit", click: () => { app.isQuitting = true; app.quit(); } }
      ]);
      tray.setContextMenu(contextMenu);
      tray.setToolTip("Stride Notes");
      
      tray.on('click', () => {
        if (mainWindow) {
          if (mainWindow.isVisible()) mainWindow.hide();
          else { mainWindow.show(); mainWindow.focus(); }
        }
      });
    } catch (err) {
      console.error("Tray Setup Error:", err);
      // Failsafe with Data URL
      try {
        const fallbackImg = nativeImage.createFromBuffer(Buffer.from(STAIRS_PNG_B64, 'base64'));
        tray = new Tray(fallbackImg);
        tray.setToolTip("Stride Notes (Failsafe)");
      } catch (e2) {}
    }

    if (!resolveStorageAtStartup()) return;
    createMainWindow();
    quickCapture.start();
    deepLinks.registerIpc();
    quickAdd.start();
    stickyNotes.start();
    if (app.isPackaged) registerProtocol(app, { execPath: process.execPath, argv: process.argv, defaultApp: !!process.defaultApp, resolve: path.resolve });
    for (const u of deepLinks.extractFromArgv(process.argv)) deepLinks.handle(u); // started by a stride:// link
  });

  app.on("window-all-closed", () => { /* Stay in tray */ });
  app.on("before-quit", () => {
    quickCapture.dispose();
    quickAdd.dispose();
    stickyNotes.dispose();
    try {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("notifications:stop");
      }
    } catch {
      // Ignore shutdown race conditions.
    }
  });
}

