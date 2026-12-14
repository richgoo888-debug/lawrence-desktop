const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lawrenceAPI', {
  // Persistent local state
  loadState: () => ipcRenderer.invoke('store:load'),
  saveState: (state) => ipcRenderer.invoke('store:save', state),
  resetState: () => ipcRenderer.invoke('store:reset'),

  // Native OS file & folder operations
  selectFolder: () => ipcRenderer.invoke('dialog:select-folder'),
  selectFiles: () => ipcRenderer.invoke('dialog:select-files'),
  exportFile: (payload) => ipcRenderer.invoke('file:export', payload),
  openPath: (targetPath) => ipcRenderer.invoke('file:open-path', targetPath),

  // Optional LLM API integration (OpenAI-compatible)
  chatWithAI: (payload) => ipcRenderer.invoke('ai:chat', payload),
  testAIConnection: (config) => ipcRenderer.invoke('ai:test-connection', config),

  // App metadata, auto-update & shortcuts
  getAppInfo: () => ipcRenderer.invoke('app:get-info'),
  checkUpdate: () => ipcRenderer.invoke('app:check-update'),
  installUpdate: (payload) => ipcRenderer.invoke('app:install-update', payload),
  openExternal: (url) => ipcRenderer.invoke('app:open-external', url),
  onUpdateProgress: (callback) => {
    const listener = (_event, info) => callback(info);
    ipcRenderer.on('update:progress', listener);
    return () => ipcRenderer.removeListener('update:progress', listener);
  },
  onMenuAction: (callback) => {
    const listener = (_event, action) => callback(action);
    ipcRenderer.on('menu:action', listener);
    return () => ipcRenderer.removeListener('menu:action', listener);
  }
});
