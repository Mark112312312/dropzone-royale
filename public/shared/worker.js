// Runs the match server inside the browser, off the main thread. Used for offline play and for hosting a friend.
importScripts('data.js', 'cosmetics.js', 'map.js', 'maps2.js', 'edit.js', 'world.js', 'sim.js', 'bots.js', 'drills.js', 'meta.js', 'hub.js');
let hub = null, last = 0;
const rand = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b & 31]).join(''); };
const store = DZ.localStore(rand, (k, p) => postMessage({ save: k, p }));
onmessage = e => { const d = e.data; if (d.init) { if (d.init.token && d.init.profile) store.put(d.init.token, d.init.profile); hub = new DZ.Hub({ store, local: true, onRooms: r => postMessage({ rooms: [...r.values()].map(q => ({ code: q.code, n: q.mem.length, mode: q.mode })) }) }); last = DZ.now(); setInterval(() => { const t = DZ.now(); hub.tick(t - last); last = t; }, 8); postMessage({ up: 1 }); return; }
  if (d.open) { const id = d.open; hub.connect(id, { send: m => postMessage({ to: id, d: m }), snap: m => { if (id !== 'me' && m.pl.length > 7) { const q = m.me; m = { ...m, pl: m.pl.slice().sort((a, b) => Math.hypot(a[1] - q[0], a[3] - q[2]) - Math.hypot(b[1] - q[0], b[3] - q[2])).slice(0, 7) }; } postMessage({ to: id, d: m, v: 1 }); } }); } else if (d.close) hub.disconnect(d.close); else hub.message(d.from, d.d); };
