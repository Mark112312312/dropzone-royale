// The only things the game page may ask the desktop app for.
const { contextBridge, ipcRenderer } = require('electron');
const info = ipcRenderer.sendSync('dropzone:info');
contextBridge.exposeInMainWorld('dropzoneApp', { server: info.server, version: info.version, platform: info.platform, quit: () => ipcRenderer.send('dropzone:quit') });
