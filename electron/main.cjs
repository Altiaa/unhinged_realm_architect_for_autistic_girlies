const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const fs = require('node:fs');
const path = require('node:path');

let mainWindow = null;
let pendingOpenPath = null;

function findChronicleArg(argv) {
  return argv.find((a) => typeof a === 'string' && a.toLowerCase().endsWith('.chronicle')) || null;
}

function sendChronicleFile(filePath) {
  if (!filePath || !mainWindow || !fs.existsSync(filePath)) return;
  const bytes = Array.from(fs.readFileSync(filePath));
  mainWindow.webContents.send('chronicle:open-external', {
    name: path.basename(filePath),
    bytes,
  });
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', (_event, argv) => {
    const filePath = findChronicleArg(argv);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
      if (filePath) sendChronicleFile(filePath);
    }
  });
}

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  if (mainWindow) {
    sendChronicleFile(filePath);
  } else {
    pendingOpenPath = filePath;
  }
});

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: '#2E2118',
    title: 'Unhinged Realm Architect For Autistic Girlies',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  mainWindow.webContents.on('did-finish-load', () => {
    const startupPath = pendingOpenPath || findChronicleArg(process.argv);
    if (startupPath) {
      sendChronicleFile(startupPath);
      pendingOpenPath = null;
    }
  });
}

ipcMain.handle('chronicle:export', async (_event, bytes, filename) => {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export .chronicle Turn Bundle',
    defaultPath: filename || 'turn.chronicle',
    filters: [{ name: 'Chronicle Bundle', extensions: ['chronicle'] }],
  });
  if (canceled || !filePath) return false;
  fs.writeFileSync(filePath, Buffer.from(bytes));
  return true;
});

ipcMain.handle('chronicle:import', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
    title: 'Import .chronicle Turn Bundle',
    properties: ['openFile'],
    filters: [{ name: 'Chronicle Bundle', extensions: ['chronicle', 'zip'] }],
  });
  if (canceled || !filePaths[0]) return null;
  const buf = fs.readFileSync(filePaths[0]);
  return { name: path.basename(filePaths[0]), bytes: Array.from(buf) };
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
