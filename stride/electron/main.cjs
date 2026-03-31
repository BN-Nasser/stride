const { app, BrowserWindow, shell, dialog, ipcMain, desktopCapturer, Tray, Menu, nativeImage } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const http = require("node:http");

app.on('web-contents-created', (e, webContents) => {
  webContents.on('console-message', (e, level, message, line, sourceId) => {
    console.log(`[Renderer] ${message}`);
  });
});

const DIST_DIR = path.join(__dirname, "..", "dist");
const DIST_INDEX = path.join(DIST_DIR, "index.html");
const PRELOAD_PATH = path.join(__dirname, "preload.cjs");

let tray = null;
let mainWindow = null;
let localServer = null;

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
      let filePath = path.join(DIST_DIR, req.url === "/" ? "index.html" : req.url.split("?")[0]);
      // SPA fallback: if file doesn't exist, serve index.html
      if (!fs.existsSync(filePath)) filePath = DIST_INDEX;
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || "application/octet-stream";
      try {
        const data = fs.readFileSync(filePath);
        res.writeHead(200, { "Content-Type": contentType });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end("Not found");
      }
    });

    // Use a fixed port so localStorage and Firebase Auth (IndexedDB) are preserved across restarts!
    const FIXED_PORT = 49174;
    server.listen(FIXED_PORT, "127.0.0.1", () => {
      localServer = server;
      resolve(`http://127.0.0.1:${server.address().port}`);
    }).on('error', (e) => {
      if (e.code === 'EADDRINUSE') {
        // Fallback to random if fixed is taken, though user might lose session temporarily
        server.listen(0, "127.0.0.1", () => {
          localServer = server;
          resolve(`http://127.0.0.1:${server.address().port}`);
        });
      }
    });
  });
}

function resolveStartUrl() {
  const devUrl = process.env.STRIDE_DEV_URL || "http://127.0.0.1:5173";
  if (!app.isPackaged && process.env.STRIDE_DEV_URL) return { kind: "url", value: devUrl };
  if (!app.isPackaged && !fs.existsSync(DIST_INDEX)) return { kind: "url", value: devUrl };
  if (fs.existsSync(DIST_INDEX)) return { kind: "serve", value: null };
  return null;
}

function createMainWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 840,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: "#080b14",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      preload: PRELOAD_PATH,
    },
  });

  mainWindow = win;
  win.once("ready-to-show", () => {
    win.show();
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url.includes('accounts.google.com') ||
      url.includes('firebaseapp.com') ||
      url === 'about:blank' ||
      url.startsWith('http://localhost') ||
      url.startsWith('http://127.0.0.1')
    ) {
      return { action: "allow" };
    }
    // External links open in default browser
    shell.openExternal(url);
    return { action: "deny" };
  });

  const target = resolveStartUrl();
  if (!target) {
    dialog.showErrorBox("Startup Error", "No app bundle found. Run: npm run build");
    app.quit();
    return;
  }

  if (target.kind === "url") {
    win.loadURL(target.value).catch((err) => {
      dialog.showErrorBox("Desktop Startup Error", String(err?.message || err));
      app.quit();
    });
    return;
  }

  // Serve dist via local HTTP server so Firebase Auth works (needs http:// origin)
  startLocalServer().then((localUrl) => {
    win.loadURL(localUrl).catch((err) => {
      dialog.showErrorBox("Desktop Startup Error", String(err?.message || err));
      app.quit();
    });
  });
}

ipcMain.handle("get-desktop-sources", async (event, opts) => {
  return await desktopCapturer.getSources(opts);
});

ipcMain.on("update-recording-status", (event, isRecording) => {
  if (tray) {
    const idleIcon = nativeImage.createFromDataURL('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI4IiBjeT0iOCIgcj0iNiIgZmlsbD0iIzAwZDJmZiIvPjwvc3ZnPg==');
    const recIcon = nativeImage.createFromDataURL('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI4IiBjeT0iOCIgcj0iNiIgZmlsbD0iI2Y1NTc2YyIvPjwvc3ZnPg==');

    tray.setImage(isRecording ? recIcon : idleIcon);
    const contextMenu = Menu.buildFromTemplate([
      { label: `Status: ${isRecording ? "🔴 Recording..." : "⚪ Idle"}`, enabled: false },
      { type: "separator" },
      { label: "Show App", click: () => mainWindow.show() },
      { label: "Quit", click: () => app.quit() }
    ]);
    tray.setContextMenu(contextMenu);
    tray.setToolTip(`Stride Notes - ${isRecording ? "Recording" : "Idle"}`);
  }
});

app.whenReady().then(() => {
  // Use a visible SVG icon for the tray (Teal/Idle)
  const icon = nativeImage.createFromDataURL('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIHZpZXdCb3g9IjAgMCAxNiAxNiIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSI4IiBjeT0iOCIgcj0iNiIgZmlsbD0iIzAwZDJmZiIvPjwvc3ZnPg==');
  tray = new Tray(icon);
  const contextMenu = Menu.buildFromTemplate([
    { label: "Stride Notes", enabled: false },
    { type: "separator" },
    { label: "Show App", click: () => { if (mainWindow) mainWindow.show(); } },
    { label: "Quit", click: () => { app.quit(); } }
  ]);
  tray.setContextMenu(contextMenu);
  tray.setToolTip("Stride Notes - Idle");

  createMainWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
