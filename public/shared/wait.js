// The waiting island and the clean start of a match, and the physics of things lying on the ground.
// Everything a player finds, holds or builds while waiting belongs to the waiting island and ends with it.
(function (G) {
const DZ = G.DZ, { clamp, mix, smooth, rng, WEAPONS, ITEMS, MATS, CELL, WH, TAU } = DZ, M = DZ.Match.prototype, r2 = v => Math.round(v * 100) / 100, AIDS = Object.keys(DZ.AMMO);

/* ---- the place itself: a small island in the corner of every battle royale map, out of reach of the real one ---- */
DZ.WAIT_R = 46;
DZ.addWait = m => { const S = m.size, q = S / 2 - 64, X = q, Z = -q, l = 1, Y = l * WH, R = rng(4711), { step: s, N, H } = m, w = N + 1; m.wait = { x: X, z: Z, r: DZ.WAIT_R + 5, y: Y };
  const wet = m.water !== null, low = wet ? m.water - 7 : -7; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = i * s - S / 2, z = j * s - S / 2, d = Math.hypot(x - X, z - Z); if (d < 78) { const a = Math.atan2(z - Z, x - X), e = d + 2.4 * Math.sin(a * 5) + 1.6 * Math.sin(a * 9 + 1); H[j * w + i] = mix(mix(low, H[j * w + i], smooth(62, 78, d)), Y, smooth(DZ.WAIT_R + 9, DZ.WAIT_R - 3, e)); } }
  /* what the scenery scattered here before is cleared away */
  const near = p => Math.hypot(p.x - X, p.z - Z) < 80; m.props = m.props.filter(p => !near(p)); m.floor = m.floor.filter(p => Math.hypot(p[0] - X, p[2] - Z) > 80); m.chests = m.chests.filter(p => Math.hypot(p[0] - X, p[2] - Z) > 80);
  const cx = Math.round(X / CELL), cz = Math.round(Z / CELL), g = (k, dx, dz, r = 0, sc = 1, t) => m.prop(k, X + dx, Y, Z + dz, r, sc, t), city = m.look === 'city', snow = m.look === 'snow', sandy = m.look === 'desert';
  /* a hangar to meet in, a lookout, a stage to dance on */
  m.bld({ x: cx - 9, z: cz - 8, l, nx: 5, nz: 3, fl: 1, st: 'corr', tint: 0x7fb0c8, floor: 'concrete', rst: 'corr', rt: 0x5d7f92, furn: 0, loot: 0, glass: 1, open: 1, noPar: 1, sx: -9, sz: -9 });
  m.bld({ x: cx + 5, z: cz - 8, l, nx: 3, nz: 3, fl: 2, st: 'plank', tint: 0xe8c898, floor: 'plank', rst: 'plank', furn: 0, loot: 0, toRoof: 1, sx: 1, sz: 1, sd: 3, win: 1 });
  for (let i = -2; i < 2; i++) for (let j = 5; j < 8; j++) m.pc('floor', cx + i, l, cz + j, { st: 'plank', tint: j % 2 ? 0xe06a4a : 0xf0c04a, anch: 1, hp: 1e9 });
  for (const a of [-1, 1]) g(city ? 'nlamp' : 'lamp', a * 10, 33); g('sign', -24, -9, 0, .8, 0xd8432f); g('flag', 0, -12, 0, 1, 0xe2572f);
  for (const [a, b, r] of [[-14, 2, 0], [-13, 8, 1], [14, 4, 0], [20, 12, 1], [-26, 14, 0]]) g('crate', a, b, r); for (const [a, b] of [[17, -4], [-18, 20], [24, 22]]) g('barrel', a, b); g('bench', -6, 15, 0); g('bench', 6, 15, 0); g('car', 30, 2, 0, 1, 0x3f8fb0); for (const [a, b] of [[-4, -22], [4, -22]]) g('sand', a, b);
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + R() * .16, d = R.range(35, 42); if (Math.abs(Math.cos(a) * d + 20) < 22 && Math.sin(a) * d < -14 && Math.sin(a) * d > -40) continue; m.gprop(city ? 'cherry' : snow ? 'snowpine' : sandy ? 'palm' : i % 3 ? 'oak' : 'pine', X + Math.cos(a) * d, Z + Math.sin(a) * d, R() * 6, R.range(.7, 1)); }
  m.wait.targets = [[-3, -30], [4, -34], [10, -29], [-10, -34]].map(q => [X + q[0], Z + q[1]]);
  m.wait.guns = [['ar', -8, -4], ['pump', -5, -4], ['smg', -2, -4], ['burst', 1, -4], ['tac', 4, -4], ['pistol', 7, -4], ['hunt', 10, -4], ['gl', 13, -7], ['tacar', 28, -16], ['combat', 22, -26]].map(q => ({ kind: 'w', k: q[0], x: X + q[1], z: Z + q[2] }));
  m.wait.items = [['mini', -11, 1], ['bandage', -11, 4], ['jug', 12, 1]].map(q => ({ kind: 'i', k: q[0], x: X + q[1], z: Z + q[2] })); m.wait.chests = [[-28, -27, 0], [24, -26, 2], [6, 27, 0], [-22, 8, 1]].map(q => [X + q[0], Z + q[1], q[2]]); m.wait.at = [X, Z + 4]; m.pois = m.pois.filter(p => Math.hypot(p.x - X, p.z - Z) > 90); return m; };

/* how many real places are taken: targets and guards are not players */
M.count = function () { let n = 0; for (const p of this.players.values()) if (!p.npc) n++; return n; };
M.people = function () { return [...this.players.values()].filter(p => !p.npc); };

M.startWait = function () { const W = this.map.wait; if (!W) return; this.w.pen = [W.x, W.z, W.r]; const y = (x, z) => this.w.floorAt(x, z, W.y + .5); this.stock = [];
  for (const g of W.guns) this.stock.push({ kind: 'w', k: g.k, r: 1 + (g.k.length % 3), n: 1, mag: WEAPONS[g.k].mag, x: g.x, y: y(g.x, g.z), z: g.z }); for (const g of W.items) this.stock.push({ kind: 'i', k: g.k, r: ITEMS[g.k].r, n: ITEMS[g.k].drop, x: g.x, y: y(g.x, g.z), z: g.z });
  for (const s of this.stock) this.restock(s); W.chests.forEach((c, i) => { const id = 5001 + i; this.chests.set(id, { id, x: c[0], y: y(c[0], c[1]), z: c[1], r: c[2], type: 1, open: 0, wait: 1 }); });
  W.targets.forEach((t, i) => { const b = this.addBot({ name: 'Target ' + (i + 1), dummy: i % 2 ? 'move' : 'still', npc: 'target' }); b.home = [t[0], t[1]]; b.x = t[0]; b.z = t[1]; b.y = y(t[0], t[1]); b.yaw = Math.PI; b.inv = [null, null, null, null, null]; b.cur = -1; b.team = -9; }); };
M.restock = function (s) { const l = this.putLoot({ kind: s.kind, k: s.k, r: s.r, n: s.n, mag: s.mag || 0, id: this.nloot++, x: s.x, y: s.y, z: s.z, t: this.t, wait: 1, stock: s }); this.sayLoot(l); };
/* materials and ammo to practise with */
M.waitKit = function (p) { for (const k of AIDS) p.ammo[k] = 200; for (const k of MATS) p.mats[k] = DZ.MATCAP; p.hp = 100; p.sh = 0; p.dirty = true; };

/* The waiting time is over. The server throws everything away and every player begins the match with a pickaxe and nothing else. Accounts, outfits, emotes and settings are not touched. */
M.endWait = function () {
  this.w.pen = null; this.stock = null; this.later = []; for (const o of this.projs) this.all(['ex', o.id, r2(o.x), r2(o.y), r2(o.z), 0, 0]); this.projs = [];
  for (const l of [...this.loot.values()]) if (l.wait || l.id >= this.nbase) this.takeLoot(l); for (const c of [...this.chests.values()]) if (c.wait) { this.know('kC', c.id, ['cx', c.id], true); this.chests.delete(c.id); } this.clearBuilds();
  for (const p of [...this.players.values()]) if (p.npc) { this.players.delete(p.id); this.all(['Q', p.id]); }
  for (const p of this.players.values()) this.freshStart(p); };
M.freshStart = function (p) { const b = DZ.newBody(p.x, p.y, p.z); delete b.yaw; delete b.pitch; Object.assign(p, b, { hp: 100, sh: 0, alive: true, kn: false, inv: [null, null, null, null, null], cur: -1, ms: 0, cd: .3, rel: 0, bloom: 0, burst: 0, bt: 0, use: 0, useHold: false, fh: true, jh: true, em: '', rev: 0, revT: 0, knBy: 0, killer: 0, hitBy: 0, hitT: -99, wk: null, god: false, ads: false, bld: false, btok: 12, etok: 12, q: [], hist: [], ft: this.t, place: 0, res: null, dirty: true });
  for (const k of AIDS) p.ammo[k] = 0; for (const k of MATS) p.mats[k] = 0; for (const k in p.stats) p.stats[k] = 0; };

/* ---- things on the ground ----
   Loot used to keep the height it was born at for ever, so it hung in the air as soon as the floor, wall, crate or tower under it was gone.
   Now every change to the world checks what lies there: it falls, or is lifted onto a new floor, and all players are told the same new place. */
M.shiftAt = function (x0, z0, x1, z1) { (this.shifts = this.shifts || []).push([x0 - .4, z0 - .4, x1 + .4, z1 + .4]); };
M.shiftPiece = function (p) { if (p.world && !this.w.pieces.has(p.id)) for (const i of this.w.hung.get(p.id) || []) this.dropProp(i); const x = p.ix * CELL, z = p.iz * CELL; if (p.type === 'wall' || p.type === 'gab') p.ax ? this.shiftAt(x, z, x, z + CELL) : this.shiftAt(x, z, x + CELL, z); else this.shiftAt(x, z, x + CELL, z + CELL); };
/* a thing that has lost what it was fixed to */
M.dropProp = function (i) { const o = this.w.props[i]; if (o ? o.gone : this.lost && this.lost.has(i)) return; if (o) { this.w.removeProp(o); for (const b of o.sol) this.shiftAt(b.x0, b.z0, b.x1, b.z1); } else (this.lost = this.lost || new Set()).add(i); this.goneProps.push(i); this.all(['px', i]); };
M.settleLoot = function () { const S = this.shifts; if (!S || !S.length) return; this.shifts = null; const seen = new Set(), w = this.w; for (const b of S) { for (let i = Math.floor(b[0] / 8); i <= Math.floor(b[2] / 8); i++) for (let j = Math.floor(b[1] / 8); j <= Math.floor(b[3] / 8); j++) { const c = this.cells.get(i * 4096 + j); if (c) for (const l of c) if (!seen.has(l) && l.x >= b[0] && l.x <= b[2] && l.z >= b[1] && l.z <= b[3]) seen.add(l); }
      for (const c of this.chests.values()) if (!c.open && !(c.type === 2 && this.t < c.lands) && c.x >= b[0] && c.x <= b[2] && c.z >= b[1] && c.z <= b[3]) { const g = DZ.restY(w, c.x, c.z, c.y); if (Math.abs(g - c.y) > .05) { c.y = g; if (c.type === 2) this.all(['cm', c.id, r2(g)]); else this.know('kC', c.id, ['cm', c.id, r2(g)]); } } }
  for (const l of seen) { let x = l.x, z = l.z; let g = DZ.restY(w, x, z, l.y); for (const s of w.near(x - .1, z - .1, x + .1, z + .1)) if (!s.t && s.y0 < l.y + .3 && s.y1 > l.y + .5) { /* a wall went up right here: move out to its nearer side */ const o = [[x - s.x0, s.x0 - .38, z], [s.x1 - x, s.x1 + .38, z], [z - s.z0, x, s.z0 - .38], [s.z1 - z, x, s.z1 + .38]].sort((a, b) => a[0] - b[0])[0]; x = o[1]; z = o[2]; g = DZ.restY(w, x, z, l.y); break; }
    if (Math.abs(g - l.y) < .05 && x === l.x && z === l.z) continue; if (x !== l.x || z !== l.z) { this.cells.get(l.ck).delete(l); l.x = x; l.z = z; this.putLoot(l); } l.y = g; this.know('kL', l.id, ['lm', l.id, r2(x), r2(g), r2(z)]); } };
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
