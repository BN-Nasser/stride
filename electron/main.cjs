const { app, BrowserWindow, shell, dialog } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const DIST_INDEX = path.join(__dirname, "..", "dist", "index.html");

function resolveStartUrl() {
  const devUrl = process.env.STRIDE_DEV_URL || "http://127.0.0.1:5173";
  if (!app.isPackaged && process.env.STRIDE_DEV_URL) return { kind: "url", value: devUrl };
  if (!app.isPackaged && !fs.existsSync(DIST_INDEX)) return { kind: "url", value: devUrl };
  if (fs.existsSync(DIST_INDEX)) return { kind: "file", value: DIST_INDEX };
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
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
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

  win.loadFile(target.value).catch((err) => {
    dialog.showErrorBox("Desktop Startup Error", String(err?.message || err));
    app.quit();
  });
}

app.whenReady().then(() => {
  createMainWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
