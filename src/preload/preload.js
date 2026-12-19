const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('droppathAPI', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  updateConfig: (partial) => ipcRenderer.invoke('config:update', partial),
  setPin: (pinned) => ipcRenderer.invoke('window:set-pin', pinned),
  windowAction: (action) => ipcRenderer.invoke('window:action', action),
  selectFolder: () => ipcRenderer.invoke('folder:select'),
  openFolder: () => ipcRenderer.invoke('folder:open'),
  revealFile: (filePath) => ipcRenderer.invoke('folder:reveal', filePath),
  readClipboard: () => ipcRenderer.invoke('clipboard:read'),
  writeClipboard: (text) => ipcRenderer.invoke('clipboard:write', text),
  saveText: (payload) => ipcRenderer.invoke('clip:save-text', payload),
  appendText: (payload) => ipcRenderer.invoke('clip:append-text', payload),
  saveImage: (payload) => ipcRenderer.invoke('clip:save-image', payload),
  dropFile: (filePath) => ipcRenderer.invoke('clip:drop-file', filePath),
  getPathForFile: (file) => {
    try {
      return webUtils.getPathForFile(file);
    } catch (_) {
      return file.path || '';
    }
  }
});
