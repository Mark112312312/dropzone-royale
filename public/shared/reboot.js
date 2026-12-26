// Bringing teammates back: reviving, Reboot Cards, Reboot Vans and Second Chance. Only the server decides any of it.
(function (G) {
const DZ = G.DZ, { rng, WEAPONS, MATS, PROPS, CELL, WH, TAU, num } = DZ, M = DZ.Match.prototype, r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000, AIDS = Object.keys(DZ.AMMO);
/* seconds, metres and what a rebooted player starts with. The cooldown and the last storm phase for a Second Chance are rules of the match (see cleanRules) */
const RB = DZ.REBOOT = Object.assign(DZ.REBOOT || {}, { charge: 10, card: 270, reach: 2.1, up: 8.5, chance: 8, ammo: 36, wood: 100, hp: 30 });

/* ---- where the vans stand: one at every named place of a battle royale map, on open level ground. Worked out from the map itself, so the server and every player agree ---- */
PROPS.van = { b: [[0, 1.2, .1, 2.2, 2.3, 5]], hp: 1e9, mat: 'metal' };
DZ.addVans = m => { m.vans = []; const cells = new Set(); for (const p of m.pieces) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) cells.add((p.ix + i) + ',' + (p.iz + j)); const wet = m.water === null ? -99 : m.water + .5, R = rng(8128), W = m.wait;
  const grid = new Map(); for (const p of m.props) { const k = Math.floor(p.x / 8) + ',' + Math.floor(p.z / 8); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(p); } const crowd = (x, z, r) => { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const p of grid.get((i + a) + ',' + (j + b)) || []) { const B = PROPS[p.k] && PROPS[p.k].b; if (!B || !B.length) continue; const big = Math.max(...B.map(q => Math.max(Math.abs(q[0]) + q[3] / 2, Math.abs(q[2]) + q[5] / 2))) * p.s; if (Math.hypot(p.x - x, p.z - z) < r + big) return true; } return false; };
  const fit = (x, z, road, gap) => { if (Math.abs(x) > m.size / 2 - 40 || Math.abs(z) > m.size / 2 - 40 || cells.has(Math.floor(x / CELL) + ',' + Math.floor(z / CELL)) || (W && Math.hypot(x - W.x, z - W.z) < W.r + 30)) return false; const y = m.at(x, z); if (y < wet) return false; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; if (Math.abs(m.at(x + Math.cos(a) * 3.4, z + Math.sin(a) * 3.4) - y) > .32) return false; } if (m.rects.some(o => x > o[0] - 3.4 && x < o[2] + 3.4 && z > o[1] - 3.4 && z < o[3] + 3.4)) return false; if (m.lakes && m.lakes.some(l => Math.hypot(l[0] - x, l[1] - z) < l[2] + 2)) return false; if (road && m.roads.some(r => DZ.polyD(x, z, r) < road)) return false; return !crowd(x, z, gap); };
  for (const p of m.pois) { let at = null; for (const [road, gap] of [[5.4, 3.1], [5.4, 2.4], [3.4, 2.4], [0, 2.2]]) { for (let t = 0; t < 150 && !at; t++) { const a = t * 2.399 + R() * .3, q = 5 + Math.sqrt(t / 150) * p.r * 1.25, x = Math.round((p.x + Math.cos(a) * q) * 4) / 4, z = Math.round((p.z + Math.sin(a) * q) * 4) / 4; if (fit(x, z, road, gap) && !m.vans.some(v => Math.hypot(v.x - x, v.z - z) < 70)) at = [x, z]; } if (at) break; } if (!at) continue;
    /* its working side, the one with the terminal, faces the middle of the place */ const [x, z] = at, dx = p.x - x, dz = p.z - z, r = Math.abs(dx) > Math.abs(dz) ? dx > 0 ? 0 : 2 : dz > 0 ? 3 : 1, y = m.at(x, z); m.vans.push({ i: m.vans.length, x, y, z, r, n: p.n, prop: m.props.length }); m.prop('van', x, y, z, r); } return m; };
/* close enough to work the terminal: two steps from the bodywork, on the same level */
DZ.atVan = (v, p) => { const s = v.r % 2, hx = s ? 2.5 : 1.1, hz = s ? 1.1 : 2.5, dx = Math.max(0, Math.abs(p.x - v.x) - hx), dz = Math.max(0, Math.abs(p.z - v.z) - hz); return Math.hypot(dx, dz) < RB.reach && p.y > v.y - 1.2 && p.y < v.y + 3.2; };

/* ---- the state of one match ---- */
M.initReboot = function () { this.cards = new Map(); this.used = new Set(); this.pending = new Map(); this.vans = this.br && this.rules.vans && this.map.vans ? this.map.vans.map(v => ({ v, cool: 0 })) : []; this.cardT = 0; };
M.team = function (t, e) { for (const q of this.players.values()) if (q.team === t) this.to(q, e); };
M.rbInit = function (p) { return { vans: this.vans.map(o => r2(Math.max(0, o.cool - this.t))), cards: [...this.cards.values()].filter(c => c.team === p.team).map(c => this.cev(c)), used: this.used.has(p.team) ? 1 : 0, wait: this.pending.has(p.team) ? [r2(this.pending.get(p.team).t - this.t), this.pending.get(p.team).van] : null }; };
M.cev = function (c) { return ['rc', c.id, r2(c.x), r2(c.y), r2(c.z), c.by ? 0 : r2(c.t - this.t), c.by || 0]; };
/* every team that still has somebody in the match, or that is about to come back */
M.teamsLeft = function () { const s = new Set(this.people().filter(m => m.alive).map(m => m.team)); for (const t of this.pending.keys()) s.add(t); return s; };

/* ---- the card a player leaves behind ---- */
M.dropCard = function (q) { if (!this.br || !this.vans.length || this.phase !== 'play' || q.left) return; let x = q.x, z = q.z, y = q.y; const g = this.w.terrain(x, z); if (y < g - 1) y = g; const f = DZ.freeSpot(this.w, x, z, y + .1, .3, 2.4); if (f) [x, y, z] = f; else y = DZ.restY(this.w, x, z, y + .1); if (this.w.water !== null && y < this.w.water) y = this.w.water; const c = { id: q.id, team: q.team, x, y, z, t: this.t + RB.card, by: 0 }; this.cards.set(q.id, c); this.team(q.team, this.cev(c)); };
M.loseCard = function (id, why) { const c = this.cards.get(id); if (!c) return; this.cards.delete(id); this.team(c.team, ['rx', id, why]); };
M.takeCard = function (p, c) { if (c.by || c.team !== p.team || !p.alive || p.kn) return false; c.by = p.id; p.stats.cards = (p.stats.cards || 0) + 1; this.team(c.team, ['rg', c.id, p.id]); return true; };
M.held = function (t) { return [...this.cards.values()].filter(c => c.team === t && c.by && this.players.has(c.id)); };

/* ---- working a van ---- */
M.vanWhy = function (p, o) { if (!o || !DZ.atVan(o.v, p)) return 'Stand next to the van'; if (o.cool > this.t) return `This van needs ${Math.ceil(o.cool - this.t)} more seconds`; if (!this.held(p.team).length) return this.cards.size && [...this.cards.values()].some(c => c.team === p.team) ? 'Pick up the Reboot Card first' : 'You carry no Reboot Cards'; return ''; };
M.vanOff = function (p) { if (!p.van) return; const i = p.van - 1; p.van = 0; p.vanT = 0; this.all(['vc', i, p.id, 0]); };
M.vanOn = function (p, i) { const o = this.vans[i], why = this.vanWhy(p, o); if (why) { this.to(p, ['no', why]); return; } if (p.van === i + 1) return; this.vanOff(p); p.van = i + 1; p.vanT = 0; p.rev = 0; p.use = p.rel = 0; p.em = ''; this.all(['vc', i, p.id, 1]); };
/* everybody whose card was brought here returns, all in the same moment. The cards are used up first, so nobody can come back twice */
M.reboot = function (p, o) { const L = this.held(p.team).filter(c => { const q = this.players.get(c.id); return q && !q.alive && !q.left; }); for (const c of this.held(p.team)) this.cards.delete(c.id); if (!L.length) return; o.cool = this.t + this.rules.cool; for (const q of this.players.values()) if (q.van === o.v.i + 1) this.vanOff(q); p.stats.reboots = (p.stats.reboots || 0) + L.length; this.bring(L.map(c => this.players.get(c.id)), o, p.id, 0); };
M.bring = function (L, o, by, again) { const v = o.v; L.forEach((q, i) => { const a = i / Math.max(1, L.length) * TAU + .8, d = L.length > 1 ? 1.5 : 0, x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d; /* a roof somebody built over the van is respected */ const up = this.w.cast(x, v.y + 2.6, z, 0, 1, 0, RB.up).t, y = v.y + 2.6 + Math.max(0, Math.min(RB.up, up - 2.2)); const b = DZ.newBody(); delete b.yaw; delete b.pitch;
    Object.assign(q, b, { x, y, z, vx: 0, vy: 0, vz: 0, hp: 100, sh: 0, alive: true, kn: false, st: up > 5 ? 3 : 0, ground: false, jh: true, stam: 100, inv: [{ kind: 'w', k: 'pistol', r: 0, n: 1, mag: WEAPONS.pistol.mag }, null, null, null, null], cur: 0, rel: 0, use: 0, burst: 0, bt: 0, bloom: 0, cd: .4, em: '', rev: 0, revT: 0, van: 0, vanT: 0, knBy: 0, hitBy: 0, killer: 0, watch: 0, dirty: true, budget: .2 }); q.q.length = 0; q.hist = []; q.ft = q.ft ?? this.t; for (const k of AIDS) q.ammo[k] = 0; q.ammo[WEAPONS.pistol.ammo] = RB.ammo; for (const k of MATS) q.mats[k] = 0; if (this.rules.build) q.mats.wood = RB.wood;
    if (q.bot) { const m = q.mats.wood; DZ.initBot(this, q, { skill: q.ai && q.ai.skill }); q.mats = { wood: m, stone: 0, metal: 0 }; q.ai.drop = [v.x + Math.cos(a) * 5, v.z + Math.sin(a) * 5]; } this.all(['rs', q.id, r2(x), r2(y), r2(z), r3(q.yaw), q.st]); }); this.all(['vr', v.i, L.length ? L[0].team : 0, L.map(q => q.id), by, again ? 1 : 0, r2(Math.max(0, o.cool - this.t))]); };

/* ---- Second Chance: a whole team returns once, while the match is young ---- */
M.chanceLeft = function () { return this.rules.chance && this.storm.i < this.rules.last; };
M.chanceFor = function (q) { const t = q.team; if (!this.chanceLeft() || this.tsize < 2 || this.phase !== 'play' || this.used.has(t) || !this.vans.length || !this.teamOf(t).some(m => !m.left)) return false; const s = this.storm, D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), foes = this.people().filter(m => m.alive && m.team !== t); /* a van that is ready and inside the storm circle. One without an enemy next to it is better */
  const L = this.vans.filter(o => o.cool <= this.t && D(o.v, s) < s.r - 12).map(o => [D(o.v, q) + (foes.some(f => D(f, o.v) < 45) ? 400 : 0) + (D(o.v, { x: s.nx, z: s.nz }) > s.nr ? 120 : 0), o]).sort((a, b) => a[0] - b[0]); if (!L.length) return false; const o = L[0][1]; this.used.add(t); o.cool = this.t + RB.chance + this.rules.cool; this.pending.set(t, { t: this.t + RB.chance, van: o.v.i }); for (const c of [...this.cards.values()]) if (c.team === t) this.cards.delete(c.id); this.all(['2c', t, RB.chance, o.v.i]); return true; };
/* a team is out for good: places, results, and the end of the match when one team is left */
M.teamOut = function (t) { for (const c of [...this.cards.values()]) if (c.team === t) this.cards.delete(c.id); const left = this.teamsLeft(); for (const m of this.teamOf(t)) { m.place = left.size + 1; this.result(m, false); } if (left.size <= 1) this.win([...left][0]); };

/* ---- computer teammates fetch cards and bring them to a van too ---- */
DZ.vanSpot = (v, d = 2.3) => { const a = v.r * Math.PI / 2; return [v.x + Math.cos(a) * d, v.z - Math.sin(a) * d]; };
DZ.botReboot = (m, p) => { if (p.van) return { x: p.x, z: p.z, k: 'van', id: p.van }; if (!m.vans.length || p.st !== 0) return null; const C = [...m.cards.values()].filter(c => c.team === p.team), bad = p.ai.bad; if (!C.length) return null; const s = m.storm, D = (a, x, z) => Math.hypot(a.x - x, a.z - z); let best = null, bd = 150; for (const c of C) if (!c.by && D(c, p.x, p.z) < bd && D(c, s.x, s.z) < s.r && !(bad && bad.has('card' + c.id))) { bd = D(c, p.x, p.z); best = c; } if (best) return { x: best.x, y: best.y, z: best.z, k: 'card', id: best.id };
  if (!m.held(p.team).length) return null; let o = null; bd = 420; for (const q of m.vans) { const d = D(q.v, p.x, p.z) + Math.max(0, q.cool - m.t) * 4; if (d < bd && D(q.v, s.x, s.z) < s.r - 8 && !(bad && bad.has('van' + (q.v.i + 1)))) { bd = d; o = q; } } if (!o) return null; const at = DZ.vanSpot(o.v); if (o.cool <= m.t && DZ.atVan(o.v, p)) { m.act(p, { a: 'van', id: o.v.i, on: 1 }); if (p.van) return { x: p.x, z: p.z, k: 'van', id: p.van }; } return { x: at[0], y: o.v.y, z: at[1], k: 'van', id: o.v.i + 1 }; };

/* ---- once a step ---- */
M.stepReboot = function (dt) { if (!this.br || this.phase === 'lobby' || this.phase === 'end') return;
  for (const [t, o] of this.pending) if (this.t >= o.t) { this.pending.delete(t); const L = this.teamOf(t).filter(m => !m.left && !m.alive); if (!L.length) this.teamOut(t); else this.bring(L, this.vans[o.van], 0, 1); }
  for (const p of this.players.values()) if (p.van) { const o = this.vans[p.van - 1]; if (!p.alive || p.kn || p.st !== 0 || p.fh || this.vanWhy(p, o)) this.vanOff(p); else if ((p.vanT += dt) >= RB.charge) this.reboot(p, o); }
  if (!this.cards.size || (this.cardT -= dt) > 0) return; this.cardT = .1; for (const c of [...this.cards.values()]) { if (c.by) { if (!this.players.has(c.id)) this.loseCard(c.id, 'left'); continue; } if (this.t > c.t) { this.loseCard(c.id, 'late'); continue; } const y = Math.max(DZ.restY(this.w, c.x, c.z, c.y + .1), this.w.water ?? -99); if (y < c.y - .05) { c.y = y; this.team(c.team, ['rm', c.id, r2(y)]); }
    for (const p of this.players.values()) if (p.team === c.team && p.alive && !p.kn && p.st === 0 && Math.abs(p.y - c.y) < 1.7 && Math.hypot(p.x - c.x, p.z - c.z) < 1.5) { this.takeCard(p, c); break; } } };

/* ---- asking for help and marking enemies ---- */
M.act2 = function (p, a) { const live = p.alive && !p.kn && p.st === 0; switch (a.a) {
    case 'van': if (a.on && live) this.vanOn(p, num(a.id, 0, 99, 0) | 0); else this.vanOff(p); break;
    case 'card': { const c = this.cards.get(a.id); if (live && c && Math.hypot(c.x - p.x, c.z - p.z) < 3 && Math.abs(c.y - p.y) < 2.6) this.takeCard(p, c); break; }
    case 'help': if (p.alive && p.kn && this.t - (p.hcT || -9) > 3) { p.hcT = this.t; this.team(p.team, ['hc', p.id]); } break; } };
/* a card or a revive ends the moment its player is knocked, is out, or goes */
M.handsOff = function (p) { p.rev = 0; p.revT = 0; this.vanOff(p); };
/* leaving a match as an eliminated teammate still counts it. Answers the result, once */
M.bow = function (id) { const p = this.players.get(id); if (!p || !this.br || this.phase !== 'play' || p.alive || p.res || p.left) return null; const keep = this.onResult; let r = null; this.onResult = (q, res) => { r = res; }; p.place = this.teamsLeft().size; this.result(p, false); this.onResult = keep; return r; };
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
