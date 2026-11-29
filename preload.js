const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopPet', {
  getScreenBounds: () => ipcRenderer.invoke('get-screen-bounds'),
  getAssetPath: (relativePath) => ipcRenderer.invoke('get-asset-path', relativePath),
  showContextMenu: () => ipcRenderer.send('show-context-menu'),
  dragWindow: (deltaX, deltaY) => ipcRenderer.send('window-drag', { deltaX, deltaY }),
  getWindowPosition: () => ipcRenderer.invoke('get-window-position'),
  slideWindowToBottom: () => ipcRenderer.invoke('slide-window-to-bottom'),
  setIgnoreMouse: (ignore, options) => ipcRenderer.send('set-ignore-mouse', ignore, options),
  onPetAction: (callback) => {
    const handler = (_event, action) => callback(action);
    ipcRenderer.on('pet-action', handler);
    return () => ipcRenderer.removeListener('pet-action', handler);
  },
});
