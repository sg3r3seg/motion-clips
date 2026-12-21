const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('clipsMotion', {
  effects: () => ipcRenderer.invoke('effects'),
  pickAsset: kind => ipcRenderer.invoke('pick-asset', kind),
  renderEffect: data => ipcRenderer.invoke('render-effect', data),
  importResolve: file => ipcRenderer.invoke('import-resolve', file),
  openVideo: file => ipcRenderer.invoke('open-video', file)
});