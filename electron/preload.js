const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getAppVersion: () => ipcRenderer.invoke('app:get-version'),
  getUserDataPath: () => ipcRenderer.invoke('app:get-user-data-path'),
  platform: process.platform,
  showConfirmDialog: (options) => ipcRenderer.invoke('dialog:confirm', options),
  showSaveDialog: (options) => ipcRenderer.invoke('dialog:save', options),
  writeFile: (payload) => ipcRenderer.invoke('fs:write-file', payload),
  readFile: (payload) => ipcRenderer.invoke('fs:read-file', payload),
  // Kept for future native/silent print workflows even though renderer printing currently uses Chromium preview.
  printDocument: (payload) => ipcRenderer.invoke('print:document', payload),
  checkForUpdates: () => ipcRenderer.invoke('updater:check'),
  downloadUpdate: () => ipcRenderer.invoke('updater:download'),
  installUpdate: () => ipcRenderer.invoke('updater:install'),
  onUpdateStatus: (handler) => {
    if (typeof handler !== 'function') return () => {};
    const listener = (_event, payload) => handler(payload);
    ipcRenderer.on('updater:status', listener);
    return () => ipcRenderer.removeListener('updater:status', listener);
  }
});
