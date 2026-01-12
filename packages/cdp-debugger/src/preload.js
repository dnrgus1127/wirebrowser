const { contextBridge, ipcRenderer } = require('electron');

/**
 * Preload script - Exposes safe IPC methods to renderer
 */
contextBridge.exposeInMainWorld('cdpDebugger', {
  // Chrome connection
  detectChrome: () => ipcRenderer.invoke('detect-chrome'),
  connectChrome: (wsEndpoint) => ipcRenderer.invoke('connect-chrome', wsEndpoint),
  disconnectChrome: () => ipcRenderer.invoke('disconnect-chrome'),
  getConnectionStatus: () => ipcRenderer.invoke('get-connection-status'),

  // Pages
  getPages: () => ipcRenderer.invoke('get-pages'),

  // Object search
  searchObjects: (pageId, searchOptions) =>
    ipcRenderer.invoke('search-objects', pageId, searchOptions),
  getObjectProperties: (objectId) =>
    ipcRenderer.invoke('get-object-properties', objectId)
});
