// Game data shared by the server and the browser: weapons, items, cosmetics, tuning.
(function (G) {
const DZ = G.DZ = G.DZ || {};
DZ.VERSION = '6.0.0'; DZ.NET = 7; /* NET changes when an old game and a new server could no longer understand each other */

/* ---- maths ---- */
DZ.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
DZ.mix = (a, b, t) => a + (b - a) * t;
DZ.smooth = (a, b, v) => { v = DZ.clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
DZ.TAU = Math.PI * 2;
DZ.angle = d => { d %= DZ.TAU; return d > Math.PI ? d - DZ.TAU : d < -Math.PI ? d + DZ.TAU : d; };
DZ.turn = (a, b, t) => a + DZ.angle(b - a) * t;
// Seeded random numbers, so the server and every browser build the same map and loot.
DZ.rng = seed => { let s = (seed >>> 0) || 1; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.range = (a, b) => a + f() * (b - a); f.int = n => Math.floor(f() * n); f.pick = a => a[Math.floor(f() * a.length)]; return f; };
DZ.num = (v, a, b, d = 0) => Number.isFinite(v) ? DZ.clamp(v, a, b) : d;
DZ.cleanName = (v, d = 'Player') => (typeof v === 'string' ? v.replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16) : '') || d;

/* ---- building grid ---- */
DZ.CELL = 4; DZ.WH = 3.2;
DZ.PIECES = ['wall', 'floor', 'ramp', 'cone'];
DZ.FULL = { wall: 511, floor: 15, ramp: 3, cone: 15, gab: 1 };
DZ.MATS = ['wood', 'stone', 'metal'];
DZ.MATINFO = { wood: { n: 'Wood', hp: 150, grow: 3 }, stone: { n: 'Brick', hp: 300, grow: 8 }, metal: { n: 'Metal', hp: 450, grow: 14 } };
DZ.COST = 10; DZ.MATCAP = 500;

/* ---- weapons ---- */
DZ.RARITY = [{ n: 'Common', m: 1, c: 0x9aa5ae }, { n: 'Uncommon', m: 1.05, c: 0x4fbf3c }, { n: 'Rare', m: 1.1, c: 0x3a94ff }, { n: 'Epic', m: 1.16, c: 0xb055ff }, { n: 'Legendary', m: 1.22, c: 0xffa01e }];
DZ.AMMO = {
  light: { n: 'Light rounds', drop: 36, c: 0xe8c14a }, medium: { n: 'Medium rounds', drop: 30, c: 0x59a65a }, heavy: { n: 'Heavy rounds', drop: 12, c: 0x5a7fd0 },
  shells: { n: 'Shells', drop: 10, c: 0xd2553c }, rockets: { n: 'Rockets', drop: 3, c: 0x7b5a3a }, bolts: { n: 'Bolts', drop: 8, c: 0x9a7bd0 } };
// spread: [hip, aiming] radians. rec: [up, side] per shot. range: [full damage until, half damage at]. str: damage to structures.
DZ.WEAPONS = {
  ar:      { n: 'Ranger rifle', cat: 'Assault rifle', ammo: 'medium', dmg: 30, head: 1.5, rate: .18, mag: 30, rel: 2.2, spread: [.022, .006], bloom: .005, rec: [.008, .004], range: [60, 140], str: 30, auto: 1, zoom: 1.5, snd: 'ar' },
  burst:   { n: 'Triad burst rifle', cat: 'Assault rifle', ammo: 'medium', dmg: 28, head: 1.5, rate: .56, mag: 24, rel: 2.4, spread: [.018, .004], bloom: .003, rec: [.007, .003], range: [65, 150], str: 28, burst: 3, gap: .075, zoom: 1.7, snd: 'burst' },
  heavy:   { n: 'Anvil heavy rifle', cat: 'Assault rifle', ammo: 'heavy', dmg: 42, head: 1.6, rate: .28, mag: 20, rel: 2.7, spread: [.026, .007], bloom: .008, rec: [.017, .006], range: [80, 170], str: 40, auto: 1, zoom: 1.5, snd: 'heavy' },
  pump:    { n: 'Thumper pump', cat: 'Shotgun', ammo: 'shells', dmg: 10.5, pel: 9, head: 1.7, rate: .95, mag: 5, rel: 3.4, spread: [.05, .042], bloom: 0, rec: [.045, .01], range: [7, 20], str: 7, zoom: 1.25, snd: 'pump' },
  tac:     { n: 'Quickstep tactical', cat: 'Shotgun', ammo: 'shells', dmg: 8.6, pel: 8, head: 1.6, rate: .62, mag: 8, rel: 3.9, spread: [.058, .05], bloom: 0, rec: [.03, .01], range: [7, 19], str: 6, auto: 1, zoom: 1.25, snd: 'tac' },
  autosg:  { n: 'Hailstorm auto', cat: 'Shotgun', ammo: 'shells', dmg: 6.4, pel: 7, head: 1.5, rate: .3, mag: 12, rel: 3.8, spread: [.072, .062], bloom: .004, rec: [.022, .01], range: [6, 17], str: 5, auto: 1, zoom: 1.25, snd: 'autosg' },
  smg:     { n: 'Pocket SMG', cat: 'SMG', ammo: 'light', dmg: 18, head: 1.5, rate: .092, mag: 30, rel: 2, spread: [.03, .018], bloom: .003, rec: [.005, .005], range: [26, 60], str: 20, auto: 1, zoom: 1.3, snd: 'smg' },
  rapid:   { n: 'Buzzsaw SMG', cat: 'SMG', ammo: 'light', dmg: 15, head: 1.5, rate: .066, mag: 34, rel: 2.3, spread: [.036, .024], bloom: .003, rec: [.005, .006], range: [22, 50], str: 17, auto: 1, zoom: 1.3, snd: 'rapid' },
  bolt:    { n: 'Longview bolt sniper', cat: 'Sniper', ammo: 'heavy', dmg: 108, head: 2.4, rate: 1.55, mag: 3, rel: 2.9, spread: [.07, 0], bloom: 0, rec: [.07, .012], range: [400, 600], str: 100, zoom: 5, scope: 1, snd: 'sniper' },
  semi:    { n: 'Marksman semi sniper', cat: 'Sniper', ammo: 'heavy', dmg: 74, head: 2, rate: .75, mag: 8, rel: 2.7, spread: [.06, .001], bloom: .01, rec: [.045, .01], range: [300, 500], str: 65, zoom: 4, scope: 1, snd: 'semi' },
  pistol:  { n: 'Sidekick pistol', cat: 'Pistol', ammo: 'light', dmg: 24, head: 1.8, rate: .15, mag: 16, rel: 1.4, spread: [.018, .008], bloom: .008, rec: [.012, .004], range: [30, 70], str: 22, zoom: 1.3, snd: 'pistol' },
  revolver:{ n: 'Ironclad revolver', cat: 'Pistol', ammo: 'heavy', dmg: 58, head: 2, rate: .7, mag: 6, rel: 2.1, spread: [.02, .004], bloom: .02, rec: [.05, .01], range: [45, 110], str: 45, zoom: 1.5, snd: 'revolver' },
  rocket:  { n: 'Comet launcher', cat: 'Explosive', ammo: 'rockets', dmg: 115, head: 1, rate: 1.2, mag: 1, rel: 2.9, spread: [.012, .003], bloom: 0, rec: [.05, .01], range: [999, 999], str: 340, proj: { v: 40, g: 0, r: 4.6, life: 6 }, zoom: 1.5, snd: 'rocket' },
  gl:      { n: 'Skipper grenade launcher', cat: 'Explosive', ammo: 'rockets', dmg: 88, head: 1, rate: .85, mag: 6, rel: 3.2, spread: [.02, .008], bloom: 0, rec: [.03, .01], range: [999, 999], str: 190, proj: { v: 27, g: 15, r: 4, life: 2.1, bounce: 1 }, zoom: 1.3, snd: 'thunk' },
  xbow:    { n: 'Quillbow', cat: 'Crossbow', ammo: 'bolts', dmg: 80, head: 2, rate: 1, mag: 5, rel: 2.5, spread: [.03, .002], bloom: 0, rec: [.02, .005], range: [999, 999], str: 45, proj: { v: 85, g: 9, r: 0, life: 4 }, zoom: 2.6, snd: 'bow' },
  tacar:   { n: 'Sidewinder tactical rifle', cat: 'Assault rifle', ammo: 'medium', dmg: 24, head: 1.5, rate: .13, mag: 30, rel: 1.9, spread: [.024, .009], bloom: .004, rec: [.006, .005], range: [45, 110], str: 25, auto: 1, snd: 'tacar' },
  prec:    { n: 'Surveyor precision rifle', cat: 'Assault rifle', ammo: 'medium', dmg: 46, head: 1.9, rate: .36, mag: 14, rel: 2.4, spread: [.03, .0018], bloom: .007, rec: [.022, .006], range: [130, 260], str: 42, snd: 'prec' },
  combat:  { n: 'Breaker combat shotgun', cat: 'Shotgun', ammo: 'shells', dmg: 7.8, pel: 9, head: 1.6, rate: .44, mag: 8, rel: 3.8, one: .48, spread: [.044, .034], bloom: 0, rec: [.026, .009], range: [10, 27], str: 6, snd: 'combat' },
  dbl:     { n: 'Twin Hammer double-barrel', cat: 'Shotgun', ammo: 'shells', dmg: 12.6, pel: 11, head: 1.35, rate: .3, mag: 2, rel: 2.2, spread: [.09, .08], bloom: 0, rec: [.07, .016], range: [5, 13], str: 10, snd: 'dbl' },
  tsmg:    { n: 'Nightjar tactical SMG', cat: 'SMG', ammo: 'light', dmg: 17, head: 1.6, rate: .085, mag: 25, rel: 1.75, spread: [.024, .012], bloom: .0025, rec: [.0045, .004], range: [30, 66], str: 19, auto: 1, snd: 'tsmg' },
  hsnipe:  { n: 'Goliath heavy sniper', cat: 'Sniper', ammo: 'heavy', dmg: 148, head: 2.3, rate: .6, mag: 1, rel: 3.5, spread: [.09, 0], bloom: 0, rec: [.11, .018], range: [500, 700], str: 900, snd: 'hsnipe' },
  hunt:    { n: 'Fieldhand hunting rifle', cat: 'Sniper', ammo: 'heavy', dmg: 86, head: 2.3, rate: .4, mag: 1, rel: 1.75, spread: [.026, .0012], bloom: 0, rec: [.05, .01], range: [260, 420], str: 78, snd: 'hunt' },
  hpistol: { n: 'Kingpin heavy pistol', cat: 'Pistol', ammo: 'heavy', dmg: 46, head: 1.9, rate: .3, mag: 8, rel: 1.8, spread: [.022, .006], bloom: .014, rec: [.034, .008], range: [38, 90], str: 36, snd: 'hpistol' },
  bpistol: { n: 'Tapper burst pistol', cat: 'Pistol', ammo: 'light', dmg: 21, head: 1.7, rate: .4, mag: 18, rel: 1.5, spread: [.02, .009], bloom: .004, rec: [.009, .004], range: [28, 64], str: 20, burst: 3, gap: .055, snd: 'bpistol' },
  ebow:    { n: 'Cinder explosive bow', cat: 'Explosive', ammo: 'bolts', dmg: 74, head: 1, rate: .35, mag: 1, rel: .95, spread: [.03, .003], bloom: 0, rec: [.018, .004], range: [999, 999], str: 170, proj: { v: 62, g: 12, r: 3.1, life: 5 }, snd: 'ebow' } };
/* sights. zoom = magnification, lens = drawn as a real magnified lens, eye = how far the eye sits behind it */
DZ.SIGHTS = { iron: { n: 'Iron sights', zoom: 1.3 }, dot: { n: 'Red dot sight', zoom: 1.4 }, holo: { n: 'Holographic sight', zoom: 1.5 }, x2: { n: '2x scope', zoom: 2, lens: 1 }, x4: { n: '4x scope', zoom: 4, lens: 1 }, sn: { n: 'Sniper scope', zoom: 6, lens: 1 } };
{ const S = { ar: 'dot', burst: 'holo', heavy: 'x2', pump: 'iron', tac: 'iron', autosg: 'iron', smg: 'iron', rapid: 'iron', bolt: 'sn', semi: 'x4', pistol: 'iron', revolver: 'iron', rocket: 'holo', gl: 'iron', xbow: 'x2', tacar: 'holo', prec: 'x4', combat: 'dot', dbl: 'iron', tsmg: 'holo', hsnipe: 'sn', hunt: 'iron', hpistol: 'dot', bpistol: 'iron', ebow: 'dot' }, ONE = { pump: .6, tac: .46, gl: .5 }, SLOW = { Sniper: 3.4, Explosive: 3.6, 'Assault rifle': 4.6, Shotgun: 4.9, SMG: 5.2, Pistol: 5.4, Crossbow: 4.2 }, ZOOM = { hsnipe: 8, hunt: 1.7 };
  for (const k in S) { const W = DZ.WEAPONS[k]; W.sight = S[k]; W.zoom = ZOOM[k] || DZ.SIGHTS[S[k]].zoom; W.scope = DZ.SIGHTS[S[k]].lens || 0; W.adsv = SLOW[W.cat]; if (ONE[k]) { W.one = ONE[k]; } } }
DZ.WIDS = Object.keys(DZ.WEAPONS);
DZ.PICK = { dmg: 20, str: 50, rate: .52, range: 2.7 };
/* ---- healing ---- */
DZ.ITEMS = {
  bandage: { n: 'Bandage', t: 2.6, hp: 15, cap: 75, stack: 15, drop: 5, r: 0 }, medkit: { n: 'Medkit', t: 7, hp: 100, cap: 100, stack: 3, drop: 1, r: 1 },
  mini: { n: 'Mini shield', t: 1.9, sh: 25, cap: 50, stack: 6, drop: 3, r: 1 }, jug: { n: 'Shield jug', t: 4.2, sh: 50, cap: 100, stack: 3, drop: 1, r: 2 },
  key: { n: 'Vault keycard', key: 1, t: 0, stack: 1, drop: 1, r: 4 } };
DZ.IIDS = Object.keys(DZ.ITEMS);

/* ---- loot tables ---- */
DZ.LOOTW = { ar: 16, burst: 9, heavy: 6, pump: 12, tac: 12, autosg: 6, smg: 12, rapid: 8, bolt: 5, semi: 4, pistol: 12, revolver: 6, rocket: 2, gl: 2, xbow: 4, tacar: 11, prec: 5, combat: 8, dbl: 6, tsmg: 9, hsnipe: 2, hunt: 6, hpistol: 6, bpistol: 7, ebow: 2 };
DZ.LOOTR = { floor: [46, 30, 16, 6, 2], chest: [16, 32, 30, 16, 6], supply: [0, 0, 0, 45, 55] };

/* ---- storm: wait, shrink, radius, damage each second ---- */
DZ.STORM = [[75, 60, 185, 1], [60, 45, 108, 2], [45, 38, 58, 4], [35, 30, 28, 6], [25, 25, 11, 8], [15, 30, 0, 10]];
/* zone wars: the circle never stops, and slides sideways each time */
DZ.ZONE = [[5, 16, 30, 3], [4, 14, 21, 4], [3, 13, 14, 6], [3, 12, 8, 8], [3, 11, 4, 10], [2, 12, 0, 12]]; DZ.STORMS = { br: DZ.STORM, zonewars: DZ.ZONE, boxfight: [[45, 30, 6, 5], [20, 18, 0, 10]], duel: [[95, 40, 14, 5], [25, 25, 0, 10]] };
/* cat: br = drop from the ship, arena = rounds, train = no result. team = players per team. cap = people allowed in one room */
DZ.MODES = {
  solo: { n: 'Solo', cat: 'br', d: 'Everyone for themselves. Up to 50 players, one winner.', team: 1, br: 1, size: 50, cap: 4 }, duos: { n: 'Duos', cat: 'br', d: 'Teams of two. Revive your partner, or bring back their Reboot Card.', team: 2, br: 1, size: 50, cap: 2 }, trios: { n: 'Trios', cat: 'br', d: 'Teams of three.', team: 3, br: 1, size: 50, cap: 3 }, squads: { n: 'Squads', cat: 'br', d: 'Teams of four.', team: 4, br: 1, size: 50, cap: 4 },
  chduo: { n: 'Second Chance Duos', cat: 'br', d: 'Duos, but the first time your whole team goes down early in a match, you both come back at a Reboot Van.', team: 2, br: 1, chance: 1, size: 50, cap: 2 }, chsquad: { n: 'Second Chance Squads', cat: 'br', d: 'Squads, but the first time your whole team goes down early in a match, all of you come back at a Reboot Van.', team: 4, br: 1, chance: 1, size: 50, cap: 4 },
  zero: { n: 'Zero Build', cat: 'br', d: 'Battle royale with no building at all. Use cover, climb ledges, aim well.', team: 1, br: 1, nobuild: 1, size: 50, cap: 4 }, zerosq: { n: 'Zero Build Squads', cat: 'br', d: 'Teams of four, no building.', team: 4, br: 1, nobuild: 1, size: 50, cap: 4 },
  /* Reload: a small island, and you come back while a teammate stands */
  rlduos: { n: 'Dropzone Reload Duos', cat: 'br', d: 'A small island. While your partner stands, you come back from the sky. Eliminations make it quicker.', team: 2, br: 1, reload: 1, pool: 'reload', dense: 1, nocars: 1, size: 40, cap: 2 }, rlsquads: { n: 'Dropzone Reload Squads', cat: 'br', d: 'Four against the rest on a small island. As long as one of you stands, the others return.', team: 4, br: 1, reload: 1, pool: 'reload', dense: 1, nocars: 1, size: 40, cap: 4 },
  /* special modes: only there while the owner of the game has them switched on */
  blitz: { n: 'Blitz Squads', cat: 'br', sp: 1, d: 'Special mode: the storm waits half as long and moves twice as fast.', team: 4, br: 1, fast: .5, size: 50, cap: 4 }, longshot: { n: 'Long Shot Duos', cat: 'br', sp: 1, d: 'Special mode: only sniper rifles and crossbows lie on the island.', team: 2, br: 1, guns: ['Sniper', 'Crossbow'], size: 50, cap: 2 }, shotrush: { n: 'Shotgun Rush', cat: 'br', sp: 1, d: 'Special mode: shotguns and nothing else. Everyone for themselves.', team: 1, br: 1, guns: ['Shotgun'], size: 50, cap: 4 },
  /* Arena: Hype and divisions. Siphon, no launchers and no heavy sniper */
  arsolo: { n: 'Arena Solo', cat: 'rank', rank: 'arena', d: 'Everyone for themselves, for Hype. Eliminations heal you.', team: 1, br: 1, siphon: 1, no: ['rocket', 'gl', 'ebow', 'hsnipe'], size: 50, cap: 4 }, arduos: { n: 'Arena Duos', cat: 'rank', rank: 'arena', d: 'Teams of two, for Hype.', team: 2, br: 1, siphon: 1, no: ['rocket', 'gl', 'ebow', 'hsnipe'], size: 50, cap: 2 }, artrios: { n: 'Arena Trios', cat: 'rank', rank: 'arena', d: 'Teams of three, for Hype.', team: 3, br: 1, siphon: 1, no: ['rocket', 'gl', 'ebow', 'hsnipe'], size: 50, cap: 3 }, arsquads: { n: 'Arena Squads', cat: 'rank', rank: 'arena', d: 'Teams of four, for Hype.', team: 4, br: 1, siphon: 1, no: ['rocket', 'gl', 'ebow', 'hsnipe'], size: 50, cap: 4 },
  /* Late Game: the end of an Arena match and nothing else. Hype of its own */
  ltsolo: { n: 'Late Game Solo', cat: 'rank', rank: 'late', d: 'Jump in over a small circle with a full kit. The storm never rests.', team: 1, br: 1, late: 1, siphon: 1, nocars: 1, size: 32, cap: 4 }, ltduos: { n: 'Late Game Duos', cat: 'rank', rank: 'late', d: 'The last circles in teams of two, with a full kit from the start.', team: 2, br: 1, late: 1, siphon: 1, nocars: 1, size: 32, cap: 2 }, lttrios: { n: 'Late Game Trios', cat: 'rank', rank: 'late', d: 'The last circles in teams of three, with a full kit from the start.', team: 3, br: 1, late: 1, siphon: 1, nocars: 1, size: 33, cap: 3 },
  '1v1': { n: '1v1', cat: 'arena', d: 'Private room with a friend. Pick the map, weapons and rules.', team: 1, round: 1, size: 2, cap: 2 }, buildfight: { n: 'Build Fights', cat: 'arena', d: 'Take the high ground. Full materials, first to five rounds.', team: 1, round: 1, size: 2, cap: 4 }, boxfight: { n: 'Box Fights 1v1', cat: 'arena', d: 'One against one in a small arena full of builds. You start in a wooden box of your own. First to five rounds.', team: 1, round: 1, box: 1, size: 2, cap: 2 }, box2: { n: 'Box Fights 2v2', cat: 'arena', d: 'Two teams of two. A round is won when the whole other team is out.', team: 2, round: 1, box: 1, size: 4, cap: 4 }, box3: { n: 'Box Fights 3v3', cat: 'arena', d: 'Two teams of three in a bigger arena.', team: 3, round: 1, box: 1, size: 6, cap: 6 }, box4: { n: 'Box Fights 4v4', cat: 'arena', d: 'Two teams of four, with room for eight friends in one private match.', team: 4, round: 1, box: 1, size: 8, cap: 8 }, boxffa: { n: 'Box Fights Free For All', cat: 'arena', d: 'Four players, four corners, no friends.', team: 1, round: 1, box: 1, size: 4, cap: 4 }, zonewars: { n: 'Zone Wars', cat: 'arena', d: 'Eight players inside a storm that never stops moving.', team: 1, round: 1, size: 8, cap: 4 },
  practice: { n: 'Practice', cat: 'train', d: 'Six stations: aim, recoil, sniping, building, editing and movement.', team: 1, cap: 4 }, creative: { n: 'Creative', cat: 'train', d: 'Fly, build without limits, spawn anything.', team: 1, cap: 4 } };
/* seconds to hold for a revive, health lost each second while down */
DZ.REVIVE = 10; DZ.BLEED = 1.6;
DZ.CATS = { br: 'Battle royale', rank: 'Arena: play for Hype', arena: 'Build and box fights', train: 'Creative and training' };
/* starting kits for the round modes */
DZ.KITS = { buildfight: { weapons: [['pump', 3], ['ar', 2], ['tsmg', 2]], items: [['mini', 3]], wins: 5, mats: 500 },  zonewars: { weapons: [['ar', 3], ['combat', 3], ['tsmg', 3], ['hunt', 2]], items: [['mini', 6]], wins: 3, mats: 400 } };
for (const k in DZ.MODES) if (DZ.MODES[k].box) DZ.KITS[k] = { weapons: [['pump', 3], ['ar', 2]], items: [['mini', 2], ['medkit', 1]], wins: 5, mats: 500, wood: 1, sudden: 60, ammo: { light: 120, medium: 120, heavy: 24, shells: 30, rockets: 4, bolts: 12 } };
DZ.BRSIZE = 50;

/* ---- cosmetics. cost in coins, lvl = unlocked at that level, free = owned from the start ---- */
const C = DZ.COSMETICS = {
  skin: {
    ranger: { n: 'Ranger', free: 1, d: 'Combat helmet and goggles.', head: 'helmet', cloth: 0x4c5638, vest: 0x2f362a, pants: 0x5a5646, boots: 0x33281e, skin: 0xb9805a, acc: 0xd9682b },
    quack: { n: 'Quack Commando', free: 1, d: 'The duck from Duckfall Island.', head: 'duck', cloth: 0x2f3b46, vest: 0x26303a, pants: 0x5a5a48, boots: 0x3a2c20, skin: 0xffc21f, acc: 0xd9572b },
    scout: { n: 'Trailhand', free: 1, d: 'Cap, bandana and rolled sleeves.', head: 'cap', cloth: 0x9c4a38, vest: 0x5b4630, pants: 0x39465a, boots: 0x4a3524, skin: 0x8a5a3c, acc: 0x2f8f8a },
    frost: { n: 'Whiteout', lvl: 4, d: 'Fur hood and snow mask.', head: 'hood', cloth: 0xdfe5ea, vest: 0x8fa3b3, pants: 0xb9c4cd, boots: 0x3a4651, skin: 0xd0a07c, acc: 0x2f7fd0 },
    foxtrot: { n: 'Foxtrot', cost: 600, d: 'Carved fox mask.', head: 'fox', cloth: 0x2b2f3d, vest: 0x5c2f22, pants: 0x2a2d38, boots: 0x20222a, skin: 0xd8662a, acc: 0xe9b44c },
    circuit: { n: 'Circuit', lvl: 10, d: 'Salvage robot with a glowing visor.', head: 'robot', cloth: 0x8c949c, vest: 0x4a5058, pants: 0x6a7078, boots: 0x3a3e44, skin: 0x9aa2aa, acc: 0x2fd0c0, metal: 1 },
    nova: { n: 'Orbit', cost: 1200, d: 'Pressure suit, gold visor.', head: 'astro', cloth: 0xe8e6df, vest: 0xc9c6bb, pants: 0xdcdad2, boots: 0x6b6f76, skin: 0xe8e6df, acc: 0xe2572f },
    ember: { n: 'Emberguard', cost: 1500, d: 'Horned plate helm.', head: 'horn', cloth: 0x3a2226, vest: 0x7a2f22, pants: 0x2c2426, boots: 0x1f1a1c, skin: 0x5a2a20, acc: 0xffa01e, metal: 1 },
    tide: { n: 'Deepwater', lvl: 18, d: 'Brass diving helmet.', head: 'diver', cloth: 0x2d4a4a, vest: 0x6b4f2a, pants: 0x33403f, boots: 0x5a4a30, skin: 0xb0863a, acc: 0xc98f34 } },
  back: { none: { n: 'None', free: 1 }, pack: { n: 'Field pack', free: 1 }, tanks: { n: 'Twin tanks', lvl: 3 }, boombox: { n: 'Boombox', cost: 300 }, shield: { n: 'Round shield', lvl: 8 }, wings: { n: 'Folded mech wings', cost: 900 }, plush: { n: 'Duck plush', cost: 400 } },
  pick: { field: { n: 'Field pick', free: 1 }, plunger: { n: 'Trusty plunger', free: 1 }, wrench: { n: 'Pipe wrench', lvl: 2 }, ice: { n: 'Twin-tooth ice axe', cost: 350 }, sledge: { n: 'Road sledge', lvl: 7 }, crystal: { n: 'Shardcutter', cost: 800 } },
  glider: { brolly: { n: 'Umbrella', free: 1 }, foil: { n: 'Parafoil', free: 1 }, delta: { n: 'Delta wing', lvl: 5 }, manta: { n: 'Paper manta', cost: 500 }, rotor: { n: 'Quad rotor', cost: 1000 } },
  emote: { wave: { n: 'Wave', free: 1 }, twostep: { n: 'Two-step', free: 1, loop: 1, mus: 1 }, hype: { n: 'Hype jump', free: 1, loop: 1 }, laugh: { n: 'Belly laugh', free: 1, loop: 1 }, sit: { n: 'Take a seat', free: 1, loop: 1 }, point: { n: 'You there', free: 1 }, champ: { n: 'Champion', free: 1, loop: 1 }, salute: { n: 'Salute', lvl: 2 }, robot: { n: 'Rust bucket', cost: 300, loop: 1, mus: 2 }, whirl: { n: 'Whirlwind', cost: 500, loop: 1, mus: 3 } } };
DZ.EMOTES = Object.keys(C.emote);
DZ.TINTS = [{ n: 'Original', c: null }, { n: 'Crimson', c: 0xb03038 }, { n: 'Cobalt', c: 0x2a5fc0 }, { n: 'Forest', c: 0x2f7a45 }, { n: 'Violet', c: 0x7a45b0 }, { n: 'Coal', c: 0x26292e }, { n: 'Sand', c: 0xc9a868 }];
DZ.defaultLook = () => ({ skin: 'ranger', back: 'pack', pick: 'field', glider: 'foil', tint: 0, wheel: ['wave', 'twostep', 'hype', 'laugh', 'sit', 'point', 'champ', ''] });
DZ.cleanLook = l => { const o = DZ.defaultLook(); if (l && typeof l === 'object') { for (const k of ['skin', 'back', 'pick', 'glider']) if (typeof l[k] === 'string' && Object.prototype.hasOwnProperty.call(C[k], l[k])) o[k] = l[k]; o.tint = DZ.num(l.tint, 0, DZ.TINTS.length - 1) | 0; if (Array.isArray(l.wheel)) o.wheel = Array.from({ length: 8 }, (_, i) => DZ.EMOTES.includes(l.wheel[i]) ? l.wheel[i] : ''); } return o; };
DZ.BOTNAMES = 'Marlow,Juniper,Sable,Rook,Tansy,Bristol,Odell,Wren,Calder,Piper,Fennick,Isla,Dorian,Hazel,Kit,Lorne,Maeve,Nico,Orla,Quill,Rusk,Saffron,Tobin,Una,Vesper,Wilder,Yara,Zeke,Ash,Bodie,Cleo,Dax,Ember,Flint,Greta,Hollis,Indie,Jett,Koda,Lark'.split(',');
/* the weather of a match: a list of kinds from the map, one after the other, each blending into the next. Everyone works it out from the same seed and clock, so nobody sees rain where others see sun */
DZ.weatherAt = (map, seed, t, fest) => { const kinds = map.weather.map(k => fest ? k === 'rain' ? 'snow' : k : k), R = DZ.rng(seed * 13 + 5), pick = not => { const l = kinds.filter(k => k !== not); return l.length ? R.pick(l) : kinds[0]; }; let a = R.pick(kinds), b = a, at = 0, len = 70 + R() * 50, n = 0; if (a === 'rain' || a === 'fog') a = b = pick(a); /* a match does not open in bad weather */ while (t > at + len && n++ < 60) { at += len; len = 85 + R() * 85; a = b; b = pick(a); } return { a, b, k: a === b ? 1 : DZ.clamp((t - at) / 22, 0, 1) }; };
DZ.now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
