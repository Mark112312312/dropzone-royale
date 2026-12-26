// What the owner of the game can change while it runs (double XP, special modes, the shop, new cosmetics, presents, extra pass rewards), and gifts between players.
// The server decides all of it and tells every browser. A browser never sends any of it back.
(function (G) {
const DZ = G.DZ, C = DZ.COSMETICS, M = DZ.Meta, DAY = 864e5, has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), clone = o => JSON.parse(JSON.stringify(o)), two = x => x.split(':');
const put = (t, o) => { for (const k in o) C[t][k] = o[k]; }, int = (v, a, b, d) => { v = Math.floor(+v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : d; }, text = (v, n) => String(v ?? '').normalize('NFKC').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
DZ.cleanText = text;
/* the most Drop Coins one account can hold: far below where a computer starts to round numbers */
DZ.MAXCOINS = 1e9;

/* ---- finished, but kept back until the owner releases them (soon), and never sold at all (excl: only the owner can hand them out) ---- */
put('skin', {
  aurorafox: { n: 'Northern Lights', r: 4, cost: 1500, soon: 1, d: 'A fox that ran through the sky and came out like this.', head: 'fox', cloth: 0x1d3b5c, vest: 0x2fd0a8, pants: 0x1a2a48, boots: 0x7a5ad8, skin: 0x5fe0c0, acc: 0xc08aff },
  brassduck: { n: 'Commander Brass', r: 4, cost: 1500, soon: 1, d: 'Promoted for bravery. Polished for the parade.', head: 'duck', cloth: 0x7a2430, vest: 0xd8a83a, pants: 0x2a2430, boots: 0x3a2a1c, skin: 0xe0b040, acc: 0xb83a20, metal: 1 },
  tidalbot: { n: 'Undertow Unit', r: 3, cost: 1200, soon: 1, d: 'Waterproof to four thousand metres. Friendly to about two.', head: 'robot', cloth: 0x1f6f8a, vest: 0x12384a, pants: 0x1a4a5c, boots: 0x0f2a36, skin: 0x3a9ab0, acc: 0xffb03a, metal: 1 },
  emberhorn: { n: 'Frostforged', r: 4, cost: 1500, soon: 1, d: 'The same helmet, after a hundred winters.', head: 'horn', cloth: 0x24405a, vest: 0x8fd0f0, pants: 0x1c2c40, boots: 0x14202e, skin: 0x4a7a9a, acc: 0xbff0ff, metal: 1 },
  founder: { n: 'The Founder', body: 'coat', r: 5, excl: 1, d: 'There is one island, and somebody had to draw it.', head: 'seer', ex: ['cape', 'runes'], cloth: 0x15181f, vest: 0xd8b04a, pants: 0x1a1d26, boots: 0x0f1116, skin: 0xc09068, acc: 0xffe08a } });
put('wrap', { auroral: { n: 'Aurora', r: 3, cost: 500, soon: 1, p: 'galaxy', a: 0x07202c, b: 0x2fd0a8, c: 0x8a5af0, mv: [.004, .009], gl: .45, d: 'It never looks the same twice.' }, kintsugi: { n: 'Mended', r: 3, cost: 500, soon: 1, p: 'lava', a: 0x1d2430, b: 0x10151d, c: 0xffc94a, gl: .3, d: 'Broken, and better for it.' }, foundersgold: { n: 'Founder\u2019s gold', r: 5, excl: 1, p: 'gold', a: 0xd8a83a, b: 0xfff0b8, c: 0x15181f, d: 'Not for sale. Not even a little.' } });
/* won in Arena, never sold */
put('wrap', { contendwrap: { n: 'Contender', r: 3, rank: 1, p: 'galaxy', a: 0x10203a, b: 0x2f7ff0, c: 0x8fd0ff, mv: [.003, .007], gl: .35, d: 'Division 7 of the Arena.' }, champwrap: { n: 'Champion', r: 4, rank: 1, p: 'gold', a: 0x7a1f3a, b: 0xffd86a, c: 0xfff4d0, d: 'Division 10. There is no eleven.' } });
put('title', { openfinal: { n: 'Open Finalist', r: 1, rank: 1, d: 'Division 4 of the Arena.' }, contender: { n: 'Contender', r: 2, rank: 1, d: 'Division 5 of the Arena.' }, champdiv: { n: 'Champion', r: 3, rank: 1, d: 'Division 8 of the Arena.' }, top10: { n: 'Division Ten', r: 4, rank: 1, d: 'The end of the ladder.' } });
put('trail', { auroratrail: { n: 'Aurora ribbons', r: 3, cost: 500, soon: 1, k: 'ribbon', c: [0x2fd0a8, 0x5fe8ff, 0x9a6aff], d: 'The sky, in your colours.' }, goldrush: { n: 'Gold rush', r: 4, cost: 700, soon: 1, k: 'star', c: [0xffd86a, 0xfff2c0, 0xf0a030], d: 'Leave a fortune behind.' } });

/* ---- special modes. They are only there while the owner has them switched on ---- */
DZ.modeOn = k => { const I = has(DZ.MODES, k) && DZ.MODES[k]; return !!I && (!I.sp || DZ.LIVE.modes.includes(k)); };
DZ.lootW = mode => { const I = DZ.MODES[mode]; if (I && I.no) { const o = { ...DZ.LOOTW }; for (const k of I.no) delete o[k]; return o; } if (!I || !I.guns) return DZ.LOOTW; const o = {}; for (const k in DZ.LOOTW) if (I.guns.includes(DZ.WEAPONS[k].cat)) o[k] = DZ.LOOTW[k]; return o; };

/* ---- the settings themselves. clean: whatever comes in, what comes out can be used ---- */
const GIFT0 = { on: true, day: 5, level: 2, age: 0, friend: 0 }, PRES0 = clone(DZ.DROPMAS), LIVE0 = { xp: null, modes: [], turn: 0, pins: [], off: [], out: [], pass: [], gift: GIFT0, presents: null, motd: '', closed: '', arena: null };
DZ.LIVE = clone(LIVE0); const item = q => Array.isArray(q) && (q[0] === 'coins' ? Number.isInteger(q[1]) && q[1] > 0 && q[1] <= 1e6 : DZ.has(q[0], q[1])) ? [q[0], q[1]] : null, name = x => typeof x === 'string' && DZ.has(...two(x + ':')) ? two(x).slice(0, 2).join(':') : null, list = (l, f, n) => (Array.isArray(l) ? l : []).map(f).filter(Boolean).slice(0, n);
DZ.cleanLive = l => { l = l && typeof l === 'object' ? l : {}; const g = l.gift && typeof l.gift === 'object' ? l.gift : {}, x = l.xp, P = list(l.presents, item, 14); return { xp: x && x.to > x.from ? { k: [1.5, 2, 3].includes(+x.k) ? +x.k : 2, from: +x.from, to: +x.to } : null, modes: list(l.modes, k => has(DZ.MODES, k) && DZ.MODES[k].sp ? k : null, 20), turn: int(l.turn, 0, 1e6, 0), pins: list(l.pins, x => { const q = name(x); return q && C[two(q)[0]][two(q)[1]].cost ? q : null; }, 12), off: list(l.off, name, 400), out: list(l.out, q => q && name(q.id) && C[two(q.id)[0]][two(q.id)[1]].soon ? { id: q.id, at: +q.at || 0 } : null, 200), pass: list(l.pass, q => q && typeof q.id === 'string' && item([q.t, q.k]) ? { id: q.id.slice(0, 24), n: int(q.n, 1, 999, 1), tier: int(q.tier, 1, DZ.PASS.tiers, 1), prem: q.prem ? 1 : 0, t: q.t, k: q.k } : null, 200), gift: { on: g.on !== false, day: int(g.day, 0, 100, GIFT0.day), level: int(g.level, 1, 200, GIFT0.level), age: int(g.age, 0, 8760, GIFT0.age), friend: int(g.friend, 0, 8760, GIFT0.friend) }, presents: P.length === 14 ? P : null, motd: text(l.motd, 200), closed: text(l.closed, 200), arena: l.arena ? DZ.cleanArena(l.arena) : null }; };
DZ.setLive = l => { const o = DZ.cleanLive(l); Object.assign(DZ.LIVE, o); DZ.DROPMAS.splice(0, 14, ...clone(o.presents || PRES0)); Object.assign(DZ.ARENA, DZ.cleanArena(o.arena)); return DZ.LIVE; };
DZ.presents0 = () => clone(PRES0);
DZ.xpNow = now => { const x = DZ.LIVE.xp; return x && now >= x.from && now < x.to ? x.k : 1; };
/* is this out in the world? Things that are kept back are not shown to anybody who does not have them */
M.isOut = (t, k) => { const c = C[t][k]; return !c.excl && (!c.soon || DZ.LIVE.out.some(q => q.id === t + ':' + k)); };

/* ---- the shop, with the owner's hand in it: another draw of the rotation, handpicked items, items taken out, new arrivals ---- */
const shop0 = M.shop, sellable = (t, k) => M.isOut(t, k) && !DZ.LIVE.off.includes(t + ':' + k);
M.shop = d => { const L = DZ.LIVE, S = shop0(d + L.turn * 9973), real = shop0(d), to = real.find(s => s.id === 'daily').to, seen = new Set(), only = l => l.filter(([t, k]) => { const id = t + ':' + k; if (seen.has(id) || !sellable(t, k) || !C[t][k].cost) return false; seen.add(id); return true; }); S.forEach(s => { const r = real.find(q => q.id === s.id); if (r) s.to = r.to; }); const now = d * DAY + DAY, fresh = L.out.filter(q => now - q.at < 15 * DAY).map(q => two(q.id)), out = [{ id: 'pins', n: 'Handpicked', to, l: only(L.pins.map(two)) }, { id: 'new', n: 'New arrivals', to, l: only(fresh) }].filter(s => s.l.length); for (const s of S) { s.l = only(s.l); if (s.b) s.b = s.b.filter(b => DZ.BUNDLES[b].l.every(x => sellable(...two(x)))); if (s.l.length || (s.b && s.b.length)) out.push(s); } return out; };

/* ---- extra Battle Pass rewards the owner adds to a season. Each one is handed over once, also to those who are past its tier ---- */
const up0 = M.passUp; M.passUp = p => { const got = up0(p), t = M.tier(p.bp.xp).t; p.bp.x = Array.isArray(p.bp.x) ? p.bp.x : []; for (const q of DZ.LIVE.pass) if (q.n === p.bp.n && q.tier <= t && (!q.prem || p.bp.prem) && !p.bp.x.includes(q.id)) { p.bp.x.push(q.id); if (M.give(p, q.t, q.k)) got.push([q.t, q.k]); } return got; };

/* ---- owning ---- the account the owner plays with wears everything there is, also what comes later. Set by the server alone ---- */
M.owner = { id: '', badge: false }; const owns0 = M.owns; M.owns = (p, t, k) => owns0(p, t, k) || (!!M.owner.id && p.id === M.owner.id && DZ.has(t, k));
M.isOwner = p => !!p && !!M.owner.id && p.id === M.owner.id; M.badge = p => M.isOwner(p) && M.owner.badge;
const up1 = M.up; M.up = p => { up1(p); p.gifts = Array.isArray(p.gifts) ? p.gifts : []; p.gsent = p.gsent && typeof p.gsent === 'object' ? p.gsent : { day: 0, n: 0 }; p.got = Array.isArray(p.got) ? p.got : []; p.coins = Math.min(DZ.MAXCOINS, p.coins); return p; };
const give0 = M.give; M.give = (p, t, k) => { if (t === 'coins') { p.coins = Math.max(0, Math.min(DZ.MAXCOINS, p.coins + Math.floor(k))); return true; } return give0(p, t, k); };
const waiting = (p, id) => p.gifts.some(g => g.items.some(q => q[0] + ':' + q[1] === id));
const buy0 = M.buy; M.buy = (p, t, k) => DZ.has(t, k) && waiting(p, t + ':' + k) ? 'Somebody already gave you this. Open your gifts first.' : buy0(p, t, k);
const pass0 = M.buyPass; M.buyPass = p => waiting(p, 'pass:1') ? 'Somebody already gave you the Battle Pass. Open your gifts first.' : pass0(p);

/* ================= gifts ================= */
/* paper, ribbon, and the pattern on the paper */
DZ.WRAPPING = { red: { n: 'Classic red', a: 0xc8202f, b: 0xffd86a, p: 'plain' }, blue: { n: 'Midnight', a: 0x1d3f8a, b: 0xd8ecff, p: 'stars' }, green: { n: 'Pine', a: 0x1f6b3a, b: 0xf6f2ea, p: 'stripes' }, violet: { n: 'Violet', a: 0x6a35b8, b: 0xff9ad8, p: 'dots' }, snow: { n: 'Fresh snow', a: 0xe8f2f8, b: 0x3a9ae0, p: 'flakes' }, gold: { n: 'Gold', a: 0xd8a030, b: 0x15181f, p: 'plain' }, neon: { n: 'Neon', a: 0x15181f, b: 0x3affc0, p: 'stripes' }, party: { n: 'Party', a: 0xff6a42, b: 0x2fd0e0, p: 'dots' } };
/* what can be in one: [type, which]. Cosmetics, coins, pass (the premium pass of this season), tiers, xp */
DZ.giftItem = q => { if (!Array.isArray(q)) return null; const [t, k] = q; if (t === 'pass') return ['pass', 1]; if (t === 'coins') return Number.isSafeInteger(k) && k > 0 && k <= DZ.MAXCOINS ? [t, k] : null; if (t === 'tiers') return Number.isInteger(k) && k > 0 && k <= DZ.PASS.tiers ? [t, k] : null; if (t === 'xp') return Number.isInteger(k) && k > 0 && k <= 1e7 ? [t, k] : null; return DZ.has(t, k) ? [t, k] : null; };
DZ.giftName = ([t, k]) => t === 'coins' ? `${k.toLocaleString('en-US')} Drop Coins` : t === 'pass' ? 'Battle Pass' : t === 'tiers' ? `${k} Battle Pass ${k > 1 ? 'tiers' : 'tier'}` : t === 'xp' ? `${k.toLocaleString('en-US')} XP` : C[t][k].n;
DZ.giftRar = ([t, k]) => t === 'coins' ? (k >= 1e5 ? 5 : k >= 5000 ? 4 : k >= 1000 ? 3 : 2) : t === 'pass' ? 4 : t === 'tiers' || t === 'xp' ? 3 : C[t][k].r || 0;
/* why somebody cannot use a gift, or '' */
M.cannotUse = (p, [t, k]) => { if (t === 'coins') return p.coins + k > DZ.MAXCOINS ? 'has as many Drop Coins as an account can hold' : ''; if (t === 'pass') return p.bp.prem ? 'already has the Battle Pass' : waiting(p, 'pass:1') ? 'already has a Battle Pass waiting' : ''; if (t === 'tiers') return M.tier(p.bp.xp).t >= DZ.PASS.tiers ? 'already has every tier' : ''; if (t === 'xp') return ''; return owns0(p, t, k) ? 'already owns that' : waiting(p, t + ':' + k) ? 'already has that waiting as a gift' : ''; };
/* put one thing on an account. Something that arrived twice in the meantime turns into its price in coins */
M.take = (p, q) => { const [t, k] = q; if (t === 'coins') { M.give(p, 'coins', k); return [q]; } if (t === 'pass') { M.fresh(p); if (p.bp.prem) { M.give(p, 'coins', DZ.PASS.cost); return [['coins', DZ.PASS.cost]]; } M.openPass(p); return [q]; } if (t === 'tiers') { M.fresh(p); M.addTiers(p, k); return [q]; } if (t === 'xp') { M.addXp(p, k); return [q]; } if (M.give(p, t, k)) return [q]; const c = C[t][k].cost || 0; if (c) M.give(p, 'coins', c); return c ? [['coins', c]] : []; };
M.addTiers = (p, n) => { const t = M.tier(p.bp.xp).t, to = Math.min(DZ.PASS.tiers, t + n); p.bp.xp = Math.max(p.bp.xp, (to - 1) * DZ.PASS.xp + (to < DZ.PASS.tiers ? p.bp.xp % DZ.PASS.xp : 0)); return M.passUp(p); };
M.addXp = (p, n) => { M.fresh(p); const a = M.level(p.xp).l; p.xp = Math.min(1e9, p.xp + n); p.bp.xp = Math.min(1e9, p.bp.xp + n); M.passUp(p); return [a, M.level(p.xp).l]; };
M.setLevel = (p, l) => { let x = 0; for (let i = 1; i < l; i++) x += M.need(i); p.xp = x; return l; };
/* what a player can send: something from today's shop, a bundle from it, or the pass. Answers { err } or { items, cost, n } */
M.quote = (from, to, t, k, now) => { M.fresh(from); M.fresh(to); if (t === 'pass') { const w = M.cannotUse(to, ['pass', 1]); return w ? { err: `${to.name} ${w}.` } : { items: [['pass', 1]], cost: DZ.PASS.cost, n: 'Battle Pass' }; } if (t === 'bundle') { const b = has(DZ.BUNDLES, k) && DZ.BUNDLES[k]; if (!b || !M.shop(M.day(now)).some(s => s.b && s.b.includes(k))) return { err: 'That bundle is not in the shop right now.' }; const items = b.l.map(two).filter(q => !M.cannotUse(to, q)); if (!items.length) return { err: `${to.name} already has everything in it.` }; return { items, cost: Math.round(items.reduce((a, [t, k]) => a + C[t][k].cost, 0) * .67 / 50) * 50, n: b.n, part: items.length < b.l.length }; } if (!DZ.has(t, k) || !C[t][k].cost || !M.inShop(t, k, M.day(now))) return { err: 'That item is not in the shop right now.' }; const w = M.cannotUse(to, [t, k]); return w ? { err: `${to.name} ${w}.` } : { items: [[t, k]], cost: C[t][k].cost, n: C[t][k].n }; };
/* may this account send gifts at all? */
M.mayGift = (p, now) => { const g = DZ.LIVE.gift; if (!g.on) return 'Gifts between players are switched off at the moment.'; if (!p.reg) return 'Create an account first. Guests cannot send gifts.'; if (M.level(p.xp).l < g.level) return `Reach account level ${g.level} to send gifts.`; if (now - p.made < g.age * 36e5) return `Your account has to be ${g.age} hours old to send gifts.`; const d = M.day(now); if (p.gsent.day === d && p.gsent.n >= g.day) return `You can send ${g.day} gifts a day. Come back tomorrow.`; return ''; };

/* what the owner of a profile sees also has the gifts that are waiting */
const view0 = M.view; M.view = p => { const v = view0(p); v.gifts = p.gifts.map(g => ({ id: g.id, from: g.from, own: g.own ? 1 : 0, wrap: g.wrap, msg: g.msg, items: g.items, at: g.at })); v.nogift = M.mayGift(p, Date.now()); v.gleft = Math.max(0, DZ.LIVE.gift.day - (p.gsent.day === M.day() ? p.gsent.n : 0)); if (M.isOwner(p)) { v.owner = 1; v.badge = M.owner.badge ? 1 : 0; const all = []; for (const t in C) for (const k in C[t]) all.push(t + ':' + k); v.own = all; } return v; };
/* what every browser is told about the running game */
DZ.liveView = now => { const L = DZ.LIVE; return { xp: L.xp && now < L.xp.to ? { k: L.xp.k, in: L.xp.from - now, left: L.xp.to - now } : null, modes: L.modes, out: L.out, off: L.off, pass: L.pass, gift: L.gift, presents: L.presents, motd: L.motd, closed: L.closed, arena: L.arena }; };
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
