// Profiles: XP, levels, Drop Coins, the Battle Pass, quests, achievements, the Item Shop and what a player owns.
// The online server runs this. Browsers only show the outcome.
(function (G) {
const DZ = G.DZ, C = DZ.COSMETICS, P_ = DZ.PASS, M = DZ.Meta = {}, DAY = 864e5;
M.SEASONS = [{ n: 1, name: 'First Light', from: Date.UTC(2026, 11, 20), to: Date.UTC(2027, 2, 21) }]; // add the next season here before this one ends
M.season = (t = Date.now()) => { let s = M.SEASONS[0]; for (const q of M.SEASONS) if (t >= q.from) s = q; return s; };
M.SEASON = M.season();
M.need = l => 700 + l * 150; // XP to go from account level l to l + 1
M.level = xp => { let l = 1; while (xp >= M.need(l) && l < 200) { xp -= M.need(l); l++; } return { l, into: Math.floor(xp), need: M.need(l) }; };
M.tier = xp => { const t = Math.min(P_.tiers, 1 + Math.floor(xp / P_.xp)); return { t, into: t >= P_.tiers ? P_.xp : Math.floor(xp % P_.xp), need: P_.xp }; };
M.day = (t = Date.now()) => Math.floor(t / DAY); M.week = (t = Date.now()) => Math.floor((M.day(t) + 3) / 7); // weeks start on Monday
const pickN = (seed, list, n) => { const R = DZ.rng(seed), l = list.slice(), o = []; while (o.length < n && l.length) o.push(l.splice(R.int(l.length), 1)[0]); return o; };

/* ---- quests ---- */
const quest = p => ({ id: p[0], goal: p[2], xp: p[3], coins: p[4], n: 0, done: false });
M.questText = (kind, id) => (DZ.QUESTS[kind].find(p => p[0] === id) || [])[1] || id;
M.challengeText = id => M.questText('daily', id);
M.daily = d => pickN(d * 977 + 13, DZ.QUESTS.daily, 3).map(quest);
M.weekly = w => pickN(w * 1543 + 29, DZ.QUESTS.weekly, 4).map(quest);

/* ---- profiles ---- */
const STATS = { matches: 0, wins: 0, elims: 0, dmg: 0, time: 0, top10: 0, chests: 0, builds: 0, edits: 0, heads: 0, deaths: 0, duels: 0, duelWins: 0, dist: 0, mats: 0, streak: 0 };
M.make = name => M.up({ v: 2, id: '', name: DZ.cleanName(name), xp: 0, coins: 200, look: DZ.defaultLook(), own: [], stats: {}, hist: [], ch: { day: 0, list: [] }, friends: [], made: Date.now() });
/* bring a profile from an earlier version up to date without losing anything in it */
M.up = p => { p.v = 2; p.stats = { ...STATS, ...(p.stats || {}) }; p.look = DZ.cleanLook(p.look); p.own = Array.isArray(p.own) ? p.own : []; p.hist = p.hist || []; p.friends = p.friends || []; p.reqs = p.reqs || []; p.sent = p.sent || []; p.modes = p.modes || {}; p.ach = p.ach || {}; p.login = p.login || { day: 0, streak: 0 }; p.first = p.first || { day: 0, modes: [] }; p.wk = p.wk || { week: 0, list: [] }; p.se = p.se || { n: 0, list: [] }; p.qdone = p.qdone || 0; p.bp = p.bp || { n: 0, xp: 0, prem: false, free: 0, paid: 0 }; p.coins = Math.max(0, Math.floor(+p.coins || 0)); return p; };
M.fresh = p => { M.up(p); const d = M.day(), w = M.week(), S = M.season(); if (p.ch.day !== d) p.ch = { day: d, list: M.daily(d) }; if (p.wk.week !== w) p.wk = { week: w, list: M.weekly(w), modes: [] }; if (p.first.day !== d) p.first = { day: d, modes: [] }; if (p.bp.n !== S.n) p.bp = { n: S.n, xp: 0, prem: false, free: 0, paid: 0 }; if (p.se.n !== S.n) p.se = { n: S.n, list: DZ.QUESTS.season.map(quest), modes: [] }; M.passUp(p); return p; };

/* ---- owning things ---- */
M.owns = (p, t, k) => { if (!DZ.has(t, k)) return false; const c = C[t][k]; return !!c.free || !!(c.lvl && M.level(p.xp).l >= c.lvl) || p.own.includes(t + ':' + k); };
M.give = (p, t, k) => { if (t === 'coins') { p.coins += k; return true; } if (!DZ.has(t, k) || p.own.includes(t + ':' + k)) return false; p.own.push(t + ':' + k); return true; };
M.equip = (p, look) => { const l = DZ.cleanLook({ ...p.look, ...look }); for (const t of DZ.LOOKS) if (l[t] !== '' && !M.owns(p, t, l[t])) l[t] = p.look[t]; l.wheel = l.wheel.map(e => e && M.owns(p, 'emote', e) ? e : ''); p.look = l; return l; };

/* ---- the Battle Pass. rewards are handed over once, as soon as a tier is reached (and all at once when the pass is opened later) ---- */
M.passUp = p => { const t = M.tier(p.bp.xp).t, got = []; while (p.bp.free < t) for (const [k, v] of P_.rewards(++p.bp.free, false)) if (M.give(p, k, v)) got.push([k, v]); if (p.bp.prem) while (p.bp.paid < t) for (const [k, v] of P_.rewards(++p.bp.paid, true)) if (M.give(p, k, v)) got.push([k, v]); return got; };
M.openPass = p => { M.fresh(p); if (p.bp.prem) return null; p.bp.prem = true; return M.passUp(p); };
M.buyPass = p => { M.fresh(p); if (p.bp.prem) return 'You already have this season’s Battle Pass.'; if (p.coins < P_.cost) return `You need ${P_.cost - p.coins} more Drop Coins.`; p.coins -= P_.cost; M.openPass(p); return ''; };

/* ---- the Item Shop: worked out from the date, so the server and every player agree on it ---- */
const LIMITED = [['skin:dunereaver', 'back:dunecape', 'pick:caravan', 'glider:dune', 'wrap:reaver', 'load:dusthunt'], ['skin:ember', 'back:wings', 'pick:scythe', 'wrap:magma'], ['skin:halogen', 'pick:pulse', 'glider:dragonfly', 'wrap:neonrain']], two = x => x.split(':'), W0 = M.week(Date.UTC(2026, 11, 22));
const limitedNow = w => LIMITED[((((w - W0) >> 1) % LIMITED.length) + LIMITED.length) % LIMITED.length];
M.shop = d => { const w = Math.floor((d + 3) / 7), lim = new Set(limitedNow(w)), sold = t => Object.keys(C[t]).filter(k => C[t][k].cost && !C[t][k].limited && !lim.has(t + ':' + k)).map(k => [t, k]), suits = sold('skin').filter(([, k]) => !C.skin[k].set), of = q => sold('skin').filter(([, k]) => C.skin[k].set === q), big = suits.filter(([, k]) => C.skin[k].r >= 3), small = suits.filter(([, k]) => C.skin[k].r < 3), D = d * 1237, B = Object.keys(DZ.BUNDLES).filter(b => !DZ.BUNDLES[b].limited), endDay = (d + 1) * DAY, endWeek = (w + 1) * 7 * DAY - 3 * DAY, endLim = endWeek + (((w - W0) & 1) ? 0 : 7 * DAY);
  const wt = DZ.festAt && DZ.festAt(DZ.plan || DZ.FEST, d * DAY + DAY / 2).on ? [{ id: 'winter', n: 'Dropmas shop', to: endDay, l: ['jingle', 'melts', 'northbound', 'glacier'].map(k => ['skin', k]) }] : [], cold = new Set(wt.length ? wt[0].l.map(q => q[1]) : []); return [...wt, { id: 'featured', n: 'Featured outfits', to: endWeek, l: pickN(w * 733 + 1, big, 2) }, { id: 'limited', n: 'Limited time', to: endLim, l: limitedNow(w).map(two) }, { id: 'heroes', n: 'Heroes and villains', to: endWeek, l: pickN(w * 517 + 3, of('hero'), 4) }, { id: 'classics', n: 'Classics', to: endWeek, l: pickN(w * 389 + 5, of('og').filter(q => !cold.has(q[1])), 4) }, { id: 'daily', n: 'Daily outfits', to: endDay, l: pickN(D + 2, small, 2) }, { id: 'picks', n: 'Pickaxes', to: endDay, l: pickN(D + 3, sold('pick'), 3) }, { id: 'emotes', n: 'Emotes', to: endDay, l: pickN(D + 4, sold('emote'), 5) }, { id: 'gliders', n: 'Gliders', to: endDay, l: pickN(D + 5, sold('glider'), 2) }, { id: 'extras', n: 'Back bling, wraps and more', to: endDay, l: [...pickN(D + 6, sold('back'), 2), ...pickN(D + 7, sold('wrap'), 2), ...pickN(D + 8, sold('hat'), 1), ...pickN(D + 9, sold('load'), 1), ...pickN(D + 10, sold('trail'), 1)] }, { id: 'bundles', n: 'Bundles', to: endWeek, b: [...(lim.has('skin:dunereaver') ? ['reaver'] : []), ...pickN(w * 911 + 4, B, 2)], l: [] }]; };
M.inShop = (t, k, d = M.day()) => M.shop(d).some(s => s.l.some(q => q[0] === t && q[1] === k));
M.buy = (p, t, k) => { if (!DZ.has(t, k) || !C[t][k].cost) return 'That item is not for sale.'; if (M.owns(p, t, k)) return 'You already own that.'; if (!M.inShop(t, k)) return 'That item is not in the shop right now.'; const c = C[t][k].cost; if (p.coins < c) return `You need ${c - p.coins} more Drop Coins.`; p.coins -= c; M.give(p, t, k); return ''; };
M.bundle = (p, id) => { const b = Object.prototype.hasOwnProperty.call(DZ.BUNDLES, id) && DZ.BUNDLES[id]; if (!b) return null; const l = b.l.map(two), left = l.filter(([t, k]) => !M.owns(p, t, k)), full = left.reduce((a, [t, k]) => a + C[t][k].cost, 0); return { l, left, full, cost: Math.round(full * .67 / 50) * 50 }; };
M.buyBundle = (p, id) => { const b = M.bundle(p, id); if (!b || !M.shop(M.day()).some(s => s.b && s.b.includes(id))) return 'That bundle is not in the shop right now.'; if (!b.left.length) return 'You already own everything in it.'; if (p.coins < b.cost) return `You need ${b.cost - p.coins} more Drop Coins.`; p.coins -= b.cost; for (const [t, k] of b.left) M.give(p, t, k); return ''; };

/* ---- daily login reward ---- */
M.login = p => { const d = M.day(), on = p.login.day === d, next = p.login.day === d - 1 ? p.login.streak + 1 : 1, n = on ? p.login.streak : next; return { can: !on, streak: n, slot: (n - 1) % DZ.LOGIN.length, coins: DZ.LOGIN[(n - 1) % DZ.LOGIN.length] }; };
M.claim = p => { const L = M.login(p); if (!L.can) return null; p.login = { day: M.day(), streak: L.streak }; p.stats.streak = Math.max(p.stats.streak, L.streak); p.coins += L.coins; return L; };

/* ---- achievements ---- */
const val = (p, s) => s === 'modes' ? Object.keys(p.modes).filter(k => DZ.MODES[k]).length : s === 'friends' ? p.friends.length : p.stats[s] || 0;
M.achieve = p => { const got = []; for (const [id, n, , s, goal, coins] of DZ.ACHIEVEMENTS) if (!p.ach[id] && val(p, s) >= goal) { p.ach[id] = Date.now(); p.coins += coins; got.push([id, n, coins]); for (const t in C) for (const k in C[t]) if (C[t][k].ach === id) M.give(p, t, k); } return got; };

/* ---- turn a finished match, as recorded by the match server, into rewards ---- */
M.apply = (p, r, mul = 1) => { M.fresh(p); const S = r.stats || {}, I = DZ.MODES[r.mode] || {}, before = M.level(p.xp).l, t0 = M.tier(p.bp.xp).t, br = !!I.br, k = I.round && r.bots ? .5 : 1, s = p.stats, lines = []; let xp = 40 + r.elims * 80 + r.dmg * .25 + Math.min(r.time, 1500) * .45 + (r.win ? (br ? 500 : 200) : 0) + (br ? Math.max(0, 1 - (r.place - 1) / Math.max(1, r.of)) * 220 : 0); xp = Math.round(xp * k); let coins = Math.round((r.elims * 8 + (r.win ? (br ? 100 : 40) : 0) + 5) * k);
  if (DZ.MODES[r.mode] && !p.first.modes.includes(r.mode) && r.time > 30) { p.first.modes.push(r.mode); xp += 200; lines.push(`First ${I.n} match today`); }
  s.matches++; s.elims += r.elims; s.dmg += r.dmg; s.time += r.time; for (const q of ['chests', 'builds', 'edits', 'heads', 'dist', 'mats']) s[q] += Math.max(0, Math.round(S[q] || 0)); if (r.win) s.wins++; else s.deaths++; const t10 = br && r.place <= 10 && r.of > 10; if (t10) s.top10++; if (r.mode === '1v1') { s.duels++; if (r.win) s.duelWins++; } if (DZ.MODES[r.mode]) p.modes[r.mode] = (p.modes[r.mode] || 0) + 1;
  const inc = { chests: S.chests, elims: r.elims, dmg: r.dmg, builds: S.builds, edits: S.edits, heads: S.heads, matches: 1, top10: t10 ? 1 : 0, mats: S.mats, dist: S.dist, wins: r.win ? 1 : 0, mins: r.time / 60 };
  const run = (kind, box) => { if (box.modes && DZ.MODES[r.mode] && !box.modes.includes(r.mode)) box.modes.push(r.mode); for (const c of box.list) if (!c.done) { c.n = c.id === 'modes' ? Math.min(c.goal, box.modes.length) : c.id === 'quests' ? Math.min(c.goal, p.qdone) : Math.min(c.goal, c.n + (inc[c.id] || 0)); if (c.n >= c.goal) { c.done = true; xp += c.xp; coins += c.coins; p.qdone++; lines.push(M.questText(kind, c.id)); } } }; run('daily', p.ch); run('weekly', p.wk); run('season', p.se);
  if (mul > 1) { xp = Math.round(xp * mul); lines.push(mul === 2 ? 'Double XP' : `${mul} times XP`); } p.xp += xp; p.bp.xp += xp; const after = M.level(p.xp).l; if (after > before) coins += (after - before) * 50; p.coins += coins; const unlocked = []; for (const t in C) for (const q in C[t]) if (C[t][q].lvl > before && C[t][q].lvl <= after) unlocked.push([t, q]); const got = M.passUp(p), ach = M.achieve(p);
  p.hist.unshift({ mode: r.mode, place: r.place, of: r.of, win: r.win, elims: r.elims, dmg: r.dmg, time: r.time, at: Date.now() }); p.hist.length = Math.min(p.hist.length, 20); return { xp, coins, before, after, done: lines, unlocked: [...unlocked, ...got.filter(g => g[0] !== 'coins')], tier: [t0, M.tier(p.bp.xp).t], ach: ach.map(a => a[1]) }; };

/* what the owner may see. Anything not listed here never leaves the server */
M.view = p => { M.fresh(p); const S = M.season(), now = Date.now(), T = M.tier(p.bp.xp), fav = Object.entries(p.modes).filter(e => DZ.MODES[e[0]]).sort((a, b) => b[1] - a[1])[0]; return { id: p.id, name: p.name, reg: !!p.reg, xp: p.xp, lv: M.level(p.xp), coins: p.coins, look: p.look, own: p.own, fest: p.fest || {}, stats: p.stats, hist: p.hist, made: p.made, ch: p.ch.list, wk: p.wk.list, se: p.se.list, shop: M.shop(M.day()), next: DAY - now % DAY, nextWeek: ((M.week() + 1) * 7 - 3) * DAY - now, bp: { ...T, n: S.n, name: S.name, ends: S.to - now, prem: p.bp.prem, xp: p.bp.xp }, ach: Object.fromEntries(DZ.ACHIEVEMENTS.map(a => [a[0], [Math.min(a[4], Math.floor(val(p, a[3]))), p.ach[a[0]] ? 1 : 0]])), login: M.login(p), fav: fav ? fav[0] : '' }; };
/* what other players may see when they look someone up */
M.card = p => { const s = p.stats; return { id: p.id, name: p.name, lv: M.level(p.xp).l, look: p.look, wins: s.wins, matches: s.matches, elims: s.elims }; };
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
