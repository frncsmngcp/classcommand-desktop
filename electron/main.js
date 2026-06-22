const { app, BrowserWindow, dialog, ipcMain, nativeTheme, shell } = require('electron');
const { autoUpdater } = require('electron-updater');
const fs = require('node:fs/promises');
const path = require('node:path');

const APP_VERSION = app.getVersion();
const isMac = process.platform === 'darwin';
let mainWindow = null;
const appIconPath = process.platform === 'darwin'
  ? path.join(__dirname, '..', 'build', 'icon.icns')
  : process.platform === 'win32'
    ? path.join(__dirname, '..', 'build', 'icon.ico')
    : path.join(__dirname, '..', 'build', 'icon.png');

function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.js');
  const indexPath = path.join(__dirname, '..', 'app', 'index.html');

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1180,
    minHeight: 760,
    title: 'ClassCommand',
    icon: appIconPath,
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0f172a' : '#f8fafc',
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(indexPath);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

async function openNativePrintDialog(payload = {}) {
  // Kept for future native/silent print workflows even though the app currently defaults to Chromium preview.
  const html = String(payload.html || '').trim();
  if (!html) throw new Error('Missing printable HTML content');

  const printWindow = new BrowserWindow({
    width: 1100,
    height: 850,
    show: false,
    parent: mainWindow || undefined,
    modal: false,
    autoHideMenuBar: true,
    backgroundColor: '#ffffff',
    icon: appIconPath,
    webPreferences: {
      sandbox: false,
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  const closeWindow = () => {
    if (!printWindow.isDestroyed()) {
      printWindow.close();
    }
  };

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (callback) => (value) => {
      if (settled) return;
      settled = true;
      callback(value);
    };
    const resolveOnce = finish(resolve);
    const rejectOnce = finish(reject);

    printWindow.webContents.once('did-finish-load', () => {
      setTimeout(() => {
        printWindow.webContents.print({
          silent: false,
          printBackground: payload.printBackground !== false,
          landscape: payload.landscape === true
        }, (success, failureReason) => {
          setTimeout(closeWindow, 250);
          if (!success) {
            rejectOnce(new Error(failureReason || 'Print dialog was cancelled or failed'));
            return;
          }
          resolveOnce({ success: true });
        });
      }, 120);
    });

    printWindow.webContents.once('did-fail-load', (_event, errorCode, errorDescription) => {
      setTimeout(closeWindow, 0);
      rejectOnce(new Error(errorDescription || `Print preview failed to load (${errorCode})`));
    });

    printWindow.on('closed', () => {
      if (!settled) {
        rejectOnce(new Error('Print window was closed before printing completed'));
      }
    });

    printWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`).catch((error) => {
      setTimeout(closeWindow, 0);
      rejectOnce(error);
    });
  });
}

function sendUpdateStatus(payload) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send('updater:status', payload);
}

function registerUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;

  autoUpdater.on('checking-for-update', () => sendUpdateStatus({ state: 'checking' }));
  autoUpdater.on('update-available', (info) => sendUpdateStatus({ state: 'available', info }));
  autoUpdater.on('update-not-available', (info) => sendUpdateStatus({ state: 'not-available', info }));
  autoUpdater.on('error', (error) => sendUpdateStatus({ state: 'error', message: error?.message || 'Unknown update error' }));
  autoUpdater.on('download-progress', (progress) => sendUpdateStatus({ state: 'downloading', progress }));
  autoUpdater.on('update-downloaded', (info) => sendUpdateStatus({ state: 'downloaded', info }));
}

function normalizeWriteData(data, encoding = 'utf8') {
  if (data == null) return Buffer.from('');
  if (Buffer.isBuffer(data)) return data;
  if (data instanceof Uint8Array) return Buffer.from(data);
  if (Array.isArray(data)) return Buffer.from(data);
  if (typeof data === 'string') {
    if (encoding === 'base64') return Buffer.from(data, 'base64');
    return Buffer.from(data, 'utf8');
  }
  if (typeof data === 'object' && typeof data.base64 === 'string') {
    return Buffer.from(data.base64, 'base64');
  }
  return Buffer.from(String(data), 'utf8');
}

ipcMain.handle('app:get-version', async () => APP_VERSION);
ipcMain.handle('app:get-user-data-path', async () => app.getPath('userData'));
ipcMain.handle('app:get-platform', async () => process.platform);

ipcMain.handle('dialog:confirm', async (_event, options = {}) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: options.type || 'question',
    buttons: [options.confirmText || 'OK', options.cancelText || 'Cancel'],
    defaultId: 0,
    cancelId: 1,
    title: options.title || 'Confirm',
    message: options.message || '',
    detail: options.detail || ''
  });
  return result.response === 0;
});

ipcMain.handle('dialog:save', async (_event, options = {}) => {
  return dialog.showSaveDialog(mainWindow, {
    title: options.title || 'Save File',
    defaultPath: options.defaultPath,
    filters: options.filters
  });
});

ipcMain.handle('fs:write-file', async (_event, payload = {}) => {
  if (!payload.path) throw new Error('Missing file path');
  const buffer = normalizeWriteData(payload.data, payload.encoding);
  await fs.mkdir(path.dirname(payload.path), { recursive: true });
  await fs.writeFile(payload.path, buffer);
  return { success: true };
});

ipcMain.handle('fs:read-file', async (_event, payload = {}) => {
  if (!payload.path) throw new Error('Missing file path');
  const buffer = await fs.readFile(payload.path);
  return {
    path: payload.path,
    name: path.basename(payload.path),
    base64: buffer.toString('base64')
  };
});

ipcMain.handle('updater:check', async () => {
  const result = await autoUpdater.checkForUpdates();
  return result?.updateInfo || null;
});

ipcMain.handle('updater:download', async () => {
  await autoUpdater.downloadUpdate();
  return true;
});

ipcMain.handle('updater:install', async () => {
  setImmediate(() => autoUpdater.quitAndInstall());
  return true;
});

ipcMain.handle('print:document', async (_event, payload = {}) => {
  return openNativePrintDialog(payload);
});

app.whenReady().then(() => {
  registerUpdater();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (!isMac) app.quit();
});
