// The only things the game page may ask the desktop app for.
const { contextBridge, ipcRenderer } = require('electron');
const info = ipcRenderer.sendSync('dropzone:info'), last = {}, all = () => { const o = {}; try { const L = window.localStorage; for (let i = 0; i < L.length; i++) { const k = L.key(i); if (k.startsWith('dropzone.')) o[k] = L.getItem(k); } } catch { /* storage is not there yet */ } return o; };
/* put back what the app kept, then tell it about every change. The app's file is the one that counts */
for (const k in info.kept) { try { window.localStorage.setItem(k, info.kept[k]); last[k] = info.kept[k]; } catch { /* the game also runs without */ } }
const keep = () => { const now = all(), d = {}; let n = 0; for (const k in now) if (last[k] !== now[k]) { d[k] = last[k] = now[k]; n++; } for (const k in last) if (!(k in now)) { d[k] = null; delete last[k]; n++; } if (n) ipcRenderer.send('dropzone:keep', d); };
setInterval(keep, 1000); window.addEventListener('pagehide', keep);
contextBridge.exposeInMainWorld('dropzoneApp', { server: info.server, remote: !!info.remote, stuck: !!info.stuck, version: info.version, platform: info.platform, quit: () => { keep(); ipcRenderer.send('dropzone:quit'); }, play: u => { keep(); ipcRenderer.send('dropzone:play', String(u)); }, ...(info.lookup ? { lookup: () => ipcRenderer.invoke('dropzone:lookup') } : {}) });
