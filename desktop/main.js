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

  win.webContents.on("did-fail-load", (_event, errorCode, _errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Neurovia — Connection Issue</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: -apple-system, BlinkMacSystemFont, sans-serif; background: #FDFDFE; color: #0F2A44; padding: 24px; }
    .card { max-width: 420px; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 20px; padding: 32px; text-align: center; box-shadow: 0 10px 30px rgba(15,42,68,0.06); }
    h1 { font-size: 20px; margin: 0 0 10px; }
    p { font-size: 14px; color: #475569; line-height: 1.5; margin: 0 0 20px; }
    button { background: #E8250E; color: #fff; border: 0; border-radius: 999px; padding: 10px 22px; font-weight: 600; cursor: pointer; font-size: 14px; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Unable to reach Neurovia</h1>
    <p>Please check your internet connection and try again.</p>
    <button onclick="window.location.href='${APP_URL}'">Retry</button>
  </div>
</body>
</html>`;
    win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  });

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
