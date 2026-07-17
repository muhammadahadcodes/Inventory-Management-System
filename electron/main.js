const { app, BrowserWindow } = require("electron");
const path = require("path");

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  // BUILD FIX: Packaged app ke liye path adjust karein
  const indexPath = app.isPackaged
    ? path.join(__dirname, "../dist/index.html") // Packaged version ke liye
    : path.join(__dirname, "../dist/index.html"); // Dev version ke liye

  win.loadFile(indexPath).catch((err) => console.error("Failed to load:", err));
}

app.whenReady().then(createWindow);