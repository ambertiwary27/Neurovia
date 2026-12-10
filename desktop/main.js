const { app, BrowserWindow, shell } = require("electron");

const APP_URL = "https://www.neurovia-care.in";
const ALLOWED_HOSTS = new Set([
  "neurovia-care.in",
  "www.neurovia-care.in",
  "neurovia-care.vercel.app",
  "neurovia-amber2707.vercel.app",
]);

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 380,
    minHeight: 600,
    title: "Neurovia",
    backgroundColor: "#FDFDFE",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  win.loadURL(APP_URL);

  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsed = new URL(url);
      if (ALLOWED_HOSTS.has(parsed.hostname)) {
        return { action: "allow" };
      }
    } catch {
      // Ignore malformed URLs
    }
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
