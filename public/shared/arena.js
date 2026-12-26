// Arena: Hype for eliminations, survival and placement, a bus fare that grows with the division, siphon. And the Victory Crown.
// A match only counts. What the numbers do to an account is decided by the server in ranks.js.
(function (G) {
const DZ = G.DZ, X = DZ.EXT, M = DZ.Match.prototype, { MATS } = DZ, r2 = v => Math.round(v * 100) / 100, clone = o => JSON.parse(JSON.stringify(o));
/* everything here can be changed by the owner on the server (Arena section of the owner page). div: Hype each division begins with. fare: what a match costs there.
   place: [part of the teams that are still in, Hype]. full: with this many teams of real people a match counts in full, with fewer it counts less */
const A0 = DZ.ARENA0 = { div: [0, 400, 800, 1200, 2000, 3000, 5000, 7500, 10000, 15000], fare: [0, 10, 10, 20, 20, 30, 40, 50, 60, 70], elim: 20, live: 5, liveMax: 40, liveT: 120, place: [[.5, 20], [.3, 25], [.2, 25], [.1, 30], [.05, 30]], win: 60, full: 8, heal: 50, mats: 50 };
DZ.ARENA = clone(A0); DZ.LEAGUES = [[0, 'Open'], [4, 'Contender'], [7, 'Champion']]; DZ.leagueOf = i => DZ.LEAGUES.filter(l => i >= l[0]).pop()[1];
DZ.divOf = h => { const D = DZ.ARENA.div; let i = 0; while (i + 1 < D.length && h >= D[i + 1]) i++; return i; }; DZ.divName = i => `Division ${i + 1}`;
/* whatever comes in, what comes out can be played with */
DZ.cleanArena = o => { o = o && typeof o === 'object' ? o : {}; const n = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; }, L = Array.isArray(o.div) && o.div.length === 10 ? o.div.map((v, i) => n(v, 0, 1e6, A0.div[i])) : A0.div.slice(); L[0] = 0; for (let i = 1; i < 10; i++) if (L[i] <= L[i - 1]) return clone(A0); return { ...clone(A0), div: L, fare: Array.isArray(o.fare) && o.fare.length === 10 ? o.fare.map((v, i) => n(v, 0, 1000, A0.fare[i])) : A0.fare.slice(), elim: n(o.elim, 0, 500, A0.elim), win: n(o.win, 0, 1000, A0.win), live: n(o.live, 0, 100, A0.live), full: n(o.full, 2, 50, A0.full), heal: n(o.heal, 0, 200, A0.heal), mats: n(o.mats, 0, 500, A0.mats) }; };

/* ---- counting ---- */
/* a match counts only when the server says so: m.rank is 'arena' or 'late', and never set for private, practice or offline matches */
M.hype = function (p, kind, n) { n = Math.round(n); if (!p.hy || !n) return; p.hy[kind] += n; p.hy.sum += n; this.to(p, ['hy', kind, n, p.hy.sum]); if (this.onHype) this.onHype(p, kind, n); };
const team = (m, t) => m.people().filter(p => p.team === t);
X.bus.push(m => { if (!m.rank) return; const T = new Set(m.people().filter(p => !p.bot).map(p => p.team)), k = Math.min(1, (T.size - 1) / Math.max(1, DZ.ARENA.full - 1)); m.rk = { teams: T, n: T.size, k, given: new Set(), t0: m.t, live: 0 }; for (const p of m.people()) if (!p.bot) { p.hy = { fare: 0, elim: 0, live: 0, place: 0, win: 0, sum: 0 }; m.to(p, ['hy0', T.size, r2(k)]); m.hype(p, 'fare', -(DZ.ARENA.fare[p.div || 0] || 0) * k); } });
/* placement among the teams of real people: whoever is still in when only so many are left */
const places = m => { const R = m.rk, L = [...m.teamsLeft()].filter(t => R.teams.has(t)); for (const [f, n] of DZ.ARENA.place) { const at = Math.max(1, Math.ceil(R.n * f)); if (at >= R.n || R.given.has(at + ':' + n) || L.length > at) continue; R.given.add(at + ':' + n); for (const t of L) for (const p of team(m, t)) if (!p.bot && !p.left) m.hype(p, 'place', n * R.k); } };
X.step.push((m, dt) => { const R = m.rk; if (!R || m.phase !== 'play' || (R.w = (R.w || 0) - dt) > 0) return; R.w = .5; places(m); const n = Math.floor((m.t - R.t0) / DZ.ARENA.liveT); if (n > R.live && n * DZ.ARENA.live <= DZ.ARENA.liveMax) { R.live = n; for (const p of m.people()) if (!p.bot && p.alive) m.hype(p, 'live', DZ.ARENA.live * R.k); } });
X.kill.push((m, q, by, how) => { if (!by || by === q || q.npc || by.team === q.team) return; if (m.info.siphon && by.alive && !by.kn) m.siphon(by); if (m.rk && !by.bot && by.hy) { if (q.bot) return; /* computer players give no Hype */ const n = m.rate ? m.rate(by, q) : DZ.ARENA.elim; if (n > 0) m.hype(by, 'elim', n); else m.to(by, ['hy', 'none', 0, by.hy.sum]); } });
X.win.push((m, w) => { if (!m.rk) return; places(m); if (m.rk.n > 1) for (const p of w) if (!p.bot && !p.left) m.hype(p, 'win', DZ.ARENA.win * m.rk.k); });
X.result.push((m, p, r) => { if (p.hy) r.hy = { ...p.hy, k: m.rank, n: m.rk.n }; });
/* siphon: up to 50 health, and what is left over goes into the shield. Materials on top */
M.siphon = function (p) { let h = DZ.ARENA.heal; const a = Math.min(h, 100 - p.hp); p.hp += a; h -= a; const s = Math.min(h, 100 - p.sh); p.sh += s; if (this.rules.build) for (const k of MATS) p.mats[k] = Math.min(DZ.MATCAP, p.mats[k] + DZ.ARENA.mats); p.dirty = true; this.to(p, ['si', Math.round(a), Math.round(s), this.rules.build ? DZ.ARENA.mats : 0]); this.at(p.x, p.z, 40, ['fx', 'siphon', p.id]); };

/* ================= the Victory Crown =================
   Won with a public battle royale match, carried into the next one, lost with the elimination. Then it lies there for anybody else */
const CR = DZ.CROWN = { min: 10, reach: 1.6 };
M.crownOn = function (p, on, how) { p.crown = on ? 1 : 0; this.all(['cw', p.id, p.crown, how || '']); if (this.onCrown) this.onCrown(p, !!on, how); };
X.init.push(m => { m.crowns = new Map(); m.ncr = 1; });
X.bus.push(m => { for (const p of m.people()) if (p.crown) m.all(['cw', p.id, 1, '']); });
X.kill.push((m, q, by, how) => { if (!q.crown || !m.crownOK) return; m.crownOn(q, false, 'lost'); const f = DZ.freeSpot(m.w, q.x, q.z, q.y + .1, .3, 2.4) || [q.x, DZ.restY(m.w, q.x, q.z, q.y + .1), q.z], c = { id: m.ncr++, x: f[0], y: f[1], z: f[2] }; m.crowns.set(c.id, c); m.all(['cwd', c.id, r2(c.x), r2(c.y), r2(c.z), q.id, by ? by.id : 0]); });
X.step.push(m => { if (!m.crowns.size || (m.fn || 0) % 5) return; for (const c of m.crowns.values()) for (const p of m.players.values()) if (!p.bot && p.conn && p.alive && !p.kn && !p.crown && p.st === 0 && Math.abs(p.y - c.y) < 1.8 && Math.hypot(p.x - c.x, p.z - c.z) < CR.reach) { m.crowns.delete(c.id); m.all(['cwt', c.id, p.id]); m.crownOn(p, true, 'found'); break; } });
X.win.push((m, w) => { if (!m.crownOK) return; for (const p of w) if (!p.bot && !p.left) { if (p.crown) { p.crowned = 1; m.all(['cwv', p.id]); if (m.onCrown) m.onCrown(p, true, 'again'); } else m.crownOn(p, true, 'won'); } });
X.result.push((m, p, r) => { if (p.crowned) r.crowned = 1; });
X.tell.push((m, p) => ({ cw: m.people().filter(q => q.crown).map(q => q.id), cwl: [...m.crowns.values()].map(c => [c.id, r2(c.x), r2(c.y), r2(c.z)]), hy: p.hy ? { ...p.hy, k: m.rank } : null, wins: Object.fromEntries(m.people().filter(q => q.cwins).map(q => [q.id, q.cwins])) }));
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
