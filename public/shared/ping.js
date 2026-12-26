// Marks and short messages between teammates. The server keeps every mark, checks it, and tells only the team.
// A player has one mark for a place, which stays until it is moved or removed, and one that says what somebody just saw, which fades.
(function (G) {
const DZ = G.DZ, { num, clamp, WEAPONS, ITEMS } = DZ, X = DZ.EXT, r2 = v => Math.round(v * 100) / 100;
/* life: seconds until a mark goes by itself. 0: it stays */
DZ.MARKS = { loc: { n: 'Marker', life: 0 }, foe: { n: 'Enemy', life: 8 }, danger: { n: 'Danger', life: 14 }, weapon: { n: 'Weapon', life: 30 }, ammo: { n: 'Ammunition', life: 30 }, heal: { n: 'Healing', life: 30 }, van: { n: 'Reboot Van', life: 25 }, chest: { n: 'Chest', life: 25 }, thing: { n: 'Item', life: 25 }, car: { n: 'Car', life: 25 }, llama: { n: 'Loot Llama', life: 30 } };
DZ.MARKK = Object.keys(DZ.MARKS);
/* the short messages. at: what the message points to */
DZ.QUICK = [['foe', 'Enemy spotted'], ['ammo', 'I need ammunition'], ['heal', 'I need healing'], ['mats', 'I need materials'], ['follow', 'Follow me'], ['defend', 'Defend here'], ['land', 'Let’s land here'], ['revive', 'I need a revive'], ['reboot', 'I need a reboot']].map(([k, n]) => ({ k, n }));
const M = DZ.Match.prototype;
/* so many marks and messages, and no more: a bucket that fills up again */
const drip = (p, key, t, size, per) => { const q = p.dr_ || (p.dr_ = {}), b = q[key] || (q[key] = { n: size, t }); b.n = Math.min(size, b.n + (t - b.t) * per); b.t = t; if (b.n < 1) return false; b.n--; return true; }; DZ.drip = drip;
M.mev = p => [['loc', p.mkL], ['now', p.mkN]].filter(q => q[1]).map(([s, m]) => ['mk', p.id, s === 'loc' ? 0 : 1, DZ.MARKK.indexOf(m.k), r2(m.x), r2(m.y), r2(m.z), m.n || '', m.until ? r2(m.until) : 0]);
M.setMark = function (p, slot, m) { const L = DZ.MARKS[m.k].life; if (L) m.until = this.t + L; p[slot ? 'mkN' : 'mkL'] = m; this.team(p.team, ['mk', p.id, slot, DZ.MARKK.indexOf(m.k), r2(m.x), r2(m.y), r2(m.z), m.n || '', m.until ? r2(m.until) : 0]); };
M.dropMark = function (p, slot) { const s = slot ? 'mkN' : 'mkL'; if (!p[s]) return; p[s] = null; this.team(p.team, ['mx', p.id, slot]); };
/* can this player see that spot from where they stand */
M.inSight = function (p, x, y, z, far, slack = .8) { const ex = p.x, ey = p.y + DZ.eyeH(p), ez = p.z, dx = x - ex, dy = y - ey, dz = z - ez, d = Math.hypot(dx, dy, dz); return d < far && (d < 1 || this.w.cast(ex, ey, ez, dx / d, dy / d, dz / d, d).t >= d - slack); };
const lootKind = l => l.kind === 'w' ? 'weapon' : l.kind === 'a' ? 'ammo' : l.kind === 'i' && (ITEMS[l.k].hp || ITEMS[l.k].sh) ? 'heal' : 'thing';
const lootName = l => l.kind === 'w' ? `${DZ.RARITY[l.r].n} ${WEAPONS[l.k].n}` : l.kind === 'i' ? ITEMS[l.k].n : l.kind === 'a' ? DZ.AMMO[l.k].n : DZ.MATINFO[l.k].n;
X.acts.ping = (m, p, a) => { if (!p.alive || !drip(p, 'ping', m.t, 5, 1.6)) return; const S = m.map.size / 2, k = String(a.k || 'loc');
  if (k === 'foe') { const q = m.players.get(a.id), H = q && (q.kn ? .4 : 1.1); /* only somebody who can really be seen from here */ if (p.st === 1 || !q || !q.alive || q.st === 1 || q.team === p.team || !m.inSight(p, q.x, q.y + H, q.z, 320, .8)) return; return m.setMark(p, 1, { k: 'foe', x: q.x, y: q.y, z: q.z }); }
  if (k === 'item') { const l = m.loot.get(a.id); if (!l || Math.hypot(l.x - p.x, l.z - p.z) > 90 || !m.inSight(p, l.x, l.y + .4, l.z, 95, 1.6)) return; return m.setMark(p, 1, { k: lootKind(l), x: l.x, y: l.y, z: l.z, n: lootName(l) }); }
  if (k === 'chest') { const c = m.chests.get(a.id); if (!c || c.open || Math.hypot(c.x - p.x, c.z - p.z) > 120 || !m.inSight(p, c.x, c.y + .5, c.z, 125, 1.8)) return; return m.setMark(p, 1, { k: 'chest', x: c.x, y: c.y, z: c.z, n: c.type === 2 ? 'Supply drop' : 'Chest' }); }
  if (k === 'van') { const o = m.vans[a.id | 0]; if (o) m.setMark(p, 1, { k: 'van', x: o.v.x, y: o.v.y, z: o.v.z, n: o.v.n }); return; }
  if (k !== 'loc' && k !== 'danger') { const f = X.pings[k], o = f && f(m, p, a); if (o) m.setMark(p, 1, o); return; }
  let x = num(a.x, -S, S, NaN), z = num(a.z, -S, S, NaN), y = num(a.y, -60, 420, 0); if (!Number.isFinite(x) || !Number.isFinite(z)) return; if (a.map) { y = Math.max(m.w.floorAt(x, z, 400), m.w.water ?? -99); } else if (Math.hypot(x - p.x, z - p.z) > (p.st ? 950 : 640)) return;
  if (k === 'danger') { /* the second press of a double press: the marker its first press moved goes back to where it was */ const L = p.mkL; if (L && L.t0 && m.t - L.t0 < .7) { if (L.was) m.setMark(p, 0, L.was); else m.dropMark(p, 0); } return m.setMark(p, 1, { k: 'danger', x, y, z }); }
  const was = p.mkL && !(p.mkL.t0 && m.t - p.mkL.t0 < .7) ? { k: 'loc', x: p.mkL.x, y: p.mkL.y, z: p.mkL.z } : null; m.setMark(p, 0, { k: 'loc', x, y, z, t0: m.t, was }); if (p.st === 1 || (m.br && m.phase === 'lobby')) m.mates_(p, x, z); };
/* computer teammates land where a real teammate has put the marker */
M.mates_ = function (p, x, z) { this.landAt = this.landAt || new Map(); this.landAt.set(p.team, [x, z]); if (this.bus) for (const q of this.teamOf(p.team)) if (q.bot && q.ai && q.ai.drop && q.st === 1) this.botTo(q, x, z); };
M.botTo = function (q, x, z) { const R = this.R, b = this.bus, sp = b.dx * b.dx + b.dz * b.dz; q.ai.drop = [x + (R() - .5) * 14, z + (R() - .5) * 14]; q.ai.jumpT = Math.max(this.t - b.t0 + .3, clamp(((x - b.x) * b.dx + (z - b.z) * b.dz) / sp - 1.2 + R(), DZ.SKY.door + .4, b.dur - 1)); };
X.bus.push(m => { if (m.landAt) for (const [t, at] of m.landAt) for (const q of m.teamOf(t)) if (q.bot && q.ai && q.ai.drop) m.botTo(q, ...at); });
X.acts.unping = (m, p, a) => { if (drip(p, 'ping', m.t, 5, 1.6)) m.dropMark(p, a.s ? 1 : 0); };
X.acts.say = (m, p, a) => { const i = Number.isInteger(a.i) ? a.i : -1, q = DZ.QUICK[i]; if (!q || !drip(p, 'say', m.t, 3, .45)) return; const L = p.mkL, at = (q.k === 'land' || q.k === 'defend' || q.k === 'follow') && L ? L : q.k === 'foe' && p.mkN && p.mkN.k === 'foe' ? p.mkN : p; m.team(p.team, ['sy', p.id, i, r2(at.x), r2(at.y), r2(at.z)]); };
X.step.push((m, dt) => { if ((m.mkT = (m.mkT || 0) - dt) > 0) return; m.mkT = .25; for (const p of m.players.values()) { if (p.mkN && p.mkN.until < m.t) p.mkN = null; /* the browsers count that down themselves */ if (p.mkL && !p.alive && m.br && m.phase === 'play') m.dropMark(p, 0); } });
X.tell.push((m, p) => ({ mk: m.teamOf(p.team).flatMap(q => m.mev(q)) }));
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
