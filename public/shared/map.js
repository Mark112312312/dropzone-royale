// Map generation. Every map is built from fixed numbers, so the server and all browsers get an identical world.
(function (G) {
const DZ = G.DZ, { CELL, WH, rng, clamp, mix, smooth, TAU } = DZ;

/* Props: b = collision boxes [centre x,y,z, width,height,depth], hp, mat = what harvesting gives */
const P = DZ.PROPS = {
  oak: { b: [[0, 2.2, 0, .72, 5, .72]], hp: 150, mat: 'wood', tree: 1 }, pine: { b: [[0, 2.6, 0, .64, 6, .64]], hp: 150, mat: 'wood', tree: 1 }, birch: { b: [[0, 2.3, 0, .46, 5, .46]], hp: 110, mat: 'wood', tree: 1 },
  rock: { b: [[0, .55, 0, 2, 1.7, 1.9]], hp: 300, mat: 'stone', tree: 1 }, bush: { b: [], hp: 1, tree: 1 }, corn: { b: [], hp: 1, tree: 1 },
  crate: { b: [[0, .6, 0, 1.2, 1.2, 1.2]], hp: 80, mat: 'wood' }, pallet: { b: [[0, .5, 0, 1.3, 1, 1.3]], hp: 70, mat: 'wood' }, barrel: { b: [[0, .55, 0, .8, 1.1, .8]], hp: 90, mat: 'metal' },
  shelf: { b: [[0, 1, 0, 1.8, 2, .5]], hp: 100, mat: 'wood' }, table: { b: [[0, .4, 0, 1.6, .8, .9]], hp: 80, mat: 'wood' }, sofa: { b: [[0, .4, 0, 2, .8, .9]], hp: 80, mat: 'wood' }, bed: { b: [[0, .32, 0, 1.5, .65, 2.1]], hp: 80, mat: 'wood' },
  counter: { b: [[0, .5, 0, 2, 1, .7]], hp: 120, mat: 'wood' }, fridge: { b: [[0, .95, 0, .85, 1.9, .75]], hp: 140, mat: 'metal' }, bench: { b: [[0, .25, 0, 1.8, .5, .55]], hp: 60, mat: 'wood' },
  car: { b: [[0, .5, 0, 1.85, 1, 4.3], [0, 1.2, .2, 1.6, .5, 2.2]], hp: 350, mat: 'metal' }, van: { b: [[0, 1.1, 0, 2, 2.1, 4.9]], hp: 450, mat: 'metal' }, container: { b: [[0, 1.3, 0, 2.5, 2.6, 6.1]], hp: 900, mat: 'metal' },
  pump: { b: [[0, .9, 0, .8, 1.8, .5]], hp: 150, mat: 'metal' }, canopy: { b: [[0, 4.5, 0, 12, .5, 7], [-4.6, 2.1, 0, .4, 4.3, .4], [4.6, 2.1, 0, .4, 4.3, .4]], hp: 1500, mat: 'metal' }, sign: { b: [[0, 3, 0, .3, 6, .3]], hp: 200, mat: 'metal' },
  lamp: { b: [[0, 2.6, 0, .22, 5.2, .22]], hp: 120, mat: 'metal' }, fence: { b: [[0, .55, 0, 4, 1.1, .12]], hp: 60, mat: 'wood' }, hay: { b: [[0, .65, 0, 1.3, 1.3, 1.9]], hp: 90, mat: 'wood' },
  silo: { b: [[0, 5, 0, 3.7, 10, 3.7]], hp: 900, mat: 'metal' }, wtower: { b: [[0, 7.6, 0, 3.4, 3.2, 3.4], [-1.3, 3, -1.3, .25, 6, .25], [1.3, 3, -1.3, .25, 6, .25], [-1.3, 3, 1.3, .25, 6, .25], [1.3, 3, 1.3, .25, 6, .25]], hp: 700, mat: 'wood' },
  sand: { b: [[0, .5, 0, 2.6, 1, .7]], hp: 220, mat: 'stone' }, tires: { b: [[0, .42, 0, .8, .84, .8]], hp: 80, mat: 'wood' }, ac: { b: [[0, .5, 0, 1.4, 1, 1.4]], hp: 150, mat: 'metal' }, boat: { b: [[0, .6, 0, 2.2, 1.3, 6]], hp: 350, mat: 'wood' },
  crane: { b: [[-3.5, 5, -3, .6, 10, .6], [3.5, 5, -3, .6, 10, .6], [-3.5, 5, 3, .6, 10, .6], [3.5, 5, 3, .6, 10, .6], [0, 10.4, 3, 8, .9, 22]], hp: 2500, mat: 'metal' },
  bridge: { b: [[0, -.3, 0, 8, .6, 8], [0, .45, -3.85, 8, .9, .22], [0, .45, 3.85, 8, .9, .22]], hp: 1e9, mat: 'stone' }, pier: { b: [[0, -4, 0, 1.6, 7, 5]], hp: 1e9, mat: 'stone' }, dock: { b: [[0, -.2, 0, 8, .4, 8]], hp: 1e9, mat: 'wood' },
  gen: { b: [[0, .8, 0, 2.4, 1.6, 1.3]], hp: 260, mat: 'metal' }, beam: { b: [[0, 1.5, 0, .35, 3, .35]], hp: 300, mat: 'wood' }, wall3: { b: [[0, 2, 0, 12, 4, .6]], hp: 1e9, mat: 'stone' }, rack: { b: [[0, .45, 0, 3.6, .9, .8]], hp: 1e9, mat: 'metal' }, column: { b: [[0, 3, 0, 1.6, 6, 1.6]], hp: 1e9, mat: 'stone' } };
DZ.STYLES = { // building skins: what they are made of
  carpet: 'wood', adobe: 'stone', ice: 'stone', tower: 'metal', towerb: 'metal', siding: 'wood', log: 'wood', plank: 'wood', shingle: 'wood', brick: 'stone', plaster: 'stone', concrete: 'stone', tile: 'stone', glass: 'stone', corr: 'metal', wood: 'wood', stone: 'stone', metal: 'metal' };
const SHP = { wood: 190, stone: 330, metal: 420 };

function hash(i, j) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, z) { const i = Math.floor(x), j = Math.floor(z); let u = x - i, v = z - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v); }
const fbm = (x, z) => noise(x, z) * .55 + noise(x * 2.1 + 7, z * 2.1) * .29 + noise(x * 4.3, z * 4.3 + 3) * .16;
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
DZ.DIR0 = [[0, -1], [-1, 0], [0, 1], [1, 0]]; const polyD = (x, z, p) => { let d = 1e9; for (let i = 1; i < p.length; i++) d = Math.min(d, segD(x, z, p[i - 1], p[i])); return d; };
DZ.polyD = polyD;

/* Shared builder that collects pieces, props and loot places */
function kit(id, name, size, step, seed) {
  const R = rng(seed), N = size / step, m = { id, name, size, step, N, H: new Float32Array((N + 1) * (N + 1)), pieces: [], props: [], pois: [], roads: [], river: [], chests: [], floor: [], spawns: [], water: null, ice: [], guards: [], vaults: [], lakes: [], plazas: [], signs: [], look: 'flat', weather: ['clear'], bound: size / 2 - 2, sky: 'day', rects: [] };
  const seen = new Set();
  m.R = R;
  m.at = (x, z) => { const u = clamp((x + size / 2) / step, 0, N - .0001), v = clamp((z + size / 2) / step, 0, N - .0001), i = u | 0, j = v | 0, f = u - i, g = v - j, w = N + 1, H = m.H, a = H[j * w + i], b = H[j * w + i + 1], c = H[(j + 1) * w + i], d = H[(j + 1) * w + i + 1]; return f + g < 1 ? a + (b - a) * f + (c - a) * g : d + (c - d) * (1 - f) + (b - d) * (1 - g); };
  m.pc = (type, ix, iy, iz, o = {}) => { const st = o.st || 'plaster', mat = DZ.STYLES[st], k = type === 'wall' ? 'w' + (o.ax || 0) : type, key = k + ix + ',' + iy + ',' + iz; if (seen.has(key)) return null; seen.add(key);
    const p = { type, ix, iy, iz, ax: o.ax || 0, dir: o.dir || 0, mask: o.mask ?? DZ.FULL[type], st, tint: o.tint ?? 0xffffff, hp: o.hp || SHP[mat], anch: o.anch ? 1 : 0, door: 0 }; if (o.nd) p.nd = 1; /* a doorway without a door */ if (m.solid) p.hp = m.solid; m.pieces.push(p); return p; };
  m.prop = (k, x, y, z, r = 0, s = 1, tint = 0xffffff) => { const p = { k, x, y, z, r, s, tint }; m.props.push(p); return p; };
  m.gprop = (k, x, z, r, s, tint) => m.prop(k, x, m.at(x, z), z, r, s, tint);
  const DOOR = [[1, 1 | 8], [2, 2 | 16], [3, 4 | 32]], WIN = 511 & ~16, WIDE = 511 & ~(8 | 16 | 32);
  /* A building on the grid. x,z = corner cell, l = ground level, nx,nz cells, fl storeys */
  m.bld = b => { const { x, z, l, nx, nz, fl = 1, st = 'plaster', tint = 0xffffff, floor = 'plank', roof = 'flat', rst = 'concrete', rt = 0xffffff, ruin = 0, win = .55, glass = 0, loot = .8, furn = 'home', under = 0 } = b;
    m.rects.push([x * CELL - 2, z * CELL - 2, (x + nx) * CELL + 2, (z + nz) * CELL + 2]);
    const gone = () => ruin && R() < ruin, sx = b.sx ?? (nx > 2 ? 1 + R.int(nx - 2) : 0), sz = b.sz ?? (nz > 1 ? 1 : 0), sd = b.sd ?? (nx > 2 ? 3 : 0);
    const d1 = b.door ?? R.int(nx), d2 = R.int(nx);
    for (let f = 0; f < fl; f++) { const y = l + f, g = !f;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (f && i === sx && j === sz) continue; if (g && m.holes && m.holes.has((x + i) + ',' + y + ',' + (z + j))) continue; /* stairs into a cellar come up here */ if (!g && gone() && Math.abs(i - sx) + Math.abs(j - sz) !== 1 /* the stairs keep the floors they lead to */) continue; /* upstairs in homes and offices lies carpet, one colour for a storey */ const rug = f && !ruin && (furn === 'home' || furn === 'office') && (floor === 'plank' || floor === 'tile') && hash(x * 7 + f, z * 5) < .7; m.pc('floor', x + i, y, z + j, { st: rug ? 'carpet' : floor, tint: rug ? [0x8a3f3a, 0x3f5f7a, 0x5a6b48, 0x8c7a5c, 0x6a4a6e][Math.floor(hash(x + 3, z * 3 + f) * 5)] : b.ft ?? 0xffffff, anch: g }); }
      if (f < fl - 1 || b.toRoof) m.pc('ramp', x + sx, y, z + sz, { st: 'plank', dir: sd, anch: g });
      const face = (ax, ix, iz, door) => { if (gone()) return; let mask = 511; if (door) mask = 511 & ~DOOR[1][1]; else if (glass && R() < .75) mask = WIDE; else if (R() < win) mask = R() < .3 ? WIDE : WIN; if (ruin && R() < ruin * 1.4) mask &= ~(1 << R.int(9)); m.pc('wall', ix, y, iz, { ax, st, tint, mask, anch: g, ...(door && b.nd ? { nd: 1 } : {}) }); };
      for (let i = 0; i < nx; i++) { face(0, x + i, z, g && i === d1 && !under); face(0, x + i, z + nz, g && i === d2 && !under && !b.one); }
      for (let j = 0; j < nz; j++) { face(1, x, z + j, g && nx > 3 && j === 0 && !under); face(1, x + nx, z + j, false); }
      if (nx >= 4 && nz >= 2 && !b.open) for (let j = 0; j < nz; j++) if (!(j === sz && Math.abs(sx - 2) < 2)) m.pc('wall', x + (sx >= 2 ? 1 : 3), y, z + j, { ax: 1, st: 'plaster', tint: 0xefeae0, mask: j === 0 ? 511 & ~DOOR[1][1] : 511, anch: g });
      // loot places and furniture
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (i === sx && j === sz) continue; const cx = (x + i + .5) * CELL, cz = (z + j + .5) * CELL, cy = y * WH + .08;
        if (R() < loot * .34) m.floor.push([cx + R.range(-.8, .8), cy, cz + R.range(-.8, .8)]);
        if (R() < loot * (.3 / Math.sqrt(nx * nz / 4))) m.chests.push([cx + R.range(-.5, .5), cy, cz + R.range(-.5, .5), R.int(4)]);
        if (furn && R() < .62) { const set = { home: ['shelf', 'sofa', 'bed', 'table', 'fridge', 'counter'], shop: ['shelf', 'shelf', 'counter', 'fridge'], work: ['crate', 'barrel', 'pallet', 'gen', 'crate'], farm: ['hay', 'crate', 'barrel'], office: ['table', 'shelf', 'counter', 'sofa'] }[furn], k = R.pick(set);
          const ez = j === 0 ? -1 : j === nz - 1 ? 1 : 0, ex = i === 0 ? -1 : i === nx - 1 ? 1 : 0; const doorish = g && ((j === 0 && i === d1) || (j === nz - 1 && i === d2));
          if (ez && !doorish) m.prop(k, cx + R.range(-.6, .6), cy, cz + ez * (1.78 - P[k].b[0][5] / 2), ez < 0 ? 0 : 2); else if (ex && !(g && nx > 3 && i === 0 && j === 0)) m.prop(k, cx + ex * (1.78 - P[k].b[0][5] / 2), cy, cz + R.range(-.5, .5), ex < 0 ? 1 : 3); } } }
    const top = l + fl;
    /* a pitched roof over any even depth: each row climbs one storey further, up to the ridge */
    if (roof === 'gable') for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const up = j < nz / 2, k = nz % 2 ? 0 : Math.min(j, nz - 1 - j); if (nz % 2 === 0 && !gone()) m.pc('ramp', x + i, top + k, z + j, { st: rst, tint: rt, dir: up ? 2 : 0 }); m.pc('floor', x + i, top, z + j, { st: 'plank' });
      for (const [e, X] of [[i === 0, x], [i === nx - 1, x + nx]]) if (e) { for (let f = 0; f < k; f++) m.pc('wall', X, top + f, z + j, { ax: 1, st, tint, mask: f === 0 && j === nz / 2 - 1 ? WIN : 511 }); m.pc('gab', X, top + k, z + j, { ax: 1, dir: up ? 2 : 0, st, tint }); } }
    else if (roof === 'cones') for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { m.pc('floor', x + i, top, z + j, { st: 'plank' }); m.pc('cone', x + i, top, z + j, { st: rst, tint: rt }); }
    else if (roof === 'flat') { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (b.toRoof && i === sx && j === sz) continue; if (gone() && !(b.toRoof && Math.abs(i - sx) + Math.abs(j - sz) === 1)) continue; m.pc('floor', x + i, top, z + j, { st: rst, tint: rt }); }
      if (!b.noPar) { for (let i = 0; i < nx; i++) for (const k of [z, z + nz]) if (!gone()) m.pc('wall', x + i, top, k, { ax: 0, st, tint, mask: 7 }); for (let j = 0; j < nz; j++) for (const k of [x, x + nx]) if (!gone()) m.pc('wall', k, top, z + j, { ax: 1, st, tint, mask: 7 }); }
      if (R() < .55 && !ruin) m.prop('ac', (x + nx - .6) * CELL, top * WH + .06, (z + .6) * CELL, R.int(4)); if (b.toRoof && R() < .8) m.chests.push([(x + .6) * CELL, top * WH + .08, (z + nz - .6) * CELL, R.int(4)]); } };
  /* Room dug below ground: floor one storey down, roof flush with the surface */
  m.pit = (x, z, nx, nz, l, st, stair, opts = {}) => { const ST = Array.isArray(stair[0]) ? stair : [stair], isS = (i, j) => ST.some(q => q[0] === i && q[1] === j), foot = (i, j) => ST.some(q => q[0] - DZ.DIR0[q[2]][0] === i && q[1] - DZ.DIR0[q[2]][1] === j); m.holes = m.holes || new Set(); for (const q of ST) m.holes.add((x + q[0]) + ',' + l + ',' + (z + q[1])); const { step: s, N: n } = m, w = n + 1; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const X = i * s - size / 2, Z = j * s - size / 2; if (X >= x * CELL && X <= (x + nx) * CELL && Z >= z * CELL && Z <= (z + nz) * CELL) m.H[j * w + i] = (l - 1) * WH - .1; }
    m.rects.push([x * CELL - 5, z * CELL - 5, (x + nx) * CELL + 5, (z + nz) * CELL + 5]);
    for (let i = -1; i <= nx; i++) for (let j = -1; j <= nz; j++) { const inside = i >= 0 && j >= 0 && i < nx && j < nz; if (inside) m.pc('floor', x + i, l - 1, z + j, { st: opts.floor || 'concrete', tint: opts.ft ?? 0xb8b4aa, anch: 1, hp: 1e9 }); if (!isS(i, j)) m.pc('floor', x + i, l, z + j, { st: opts.top || 'concrete', tint: opts.tt ?? 0xffffff, anch: 1, hp: 1e9 }); }
    for (let i = 0; i < nx; i++) for (const k of [z, z + nz]) m.pc('wall', x + i, l - 1, k, { ax: 0, st, anch: 1, hp: 1e9 }); for (let j = 0; j < nz; j++) for (const k of [x, x + nx]) m.pc('wall', k, l - 1, z + j, { ax: 1, st, anch: 1, hp: 1e9 });
    for (const q of ST) m.pc('ramp', x + q[0], l - 1, z + q[1], { st: 'plank', dir: q[2], anch: 1, hp: 1e9 });
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (isS(i, j) || (opts.skip && opts.skip(i, j))) continue; const cx = (x + i + .5) * CELL, cz = (z + j + .5) * CELL, cy = (l - 1) * WH + .08; if (R() < .38) m.floor.push([cx, cy, cz]); if (R() < .26) m.chests.push([cx + .8, cy, cz + .6, R.int(4)]); if (R() < .4) { const k = R.pick(opts.furn || ['crate', 'barrel', 'gen', 'pallet', 'shelf']), r = R.int(4); if (!foot(i, j)) m.prop(k, cx - 1.1, cy, cz - 1.1, r); } } };
  return m; }

/* ---------------- the main island ---------------- */
function island() {
  const S = 768, m = kit('island', 'Kestrel Island', S, 2, 90210), R = m.R; m.water = 0; m.radius = 340; m.look = 'temperate'; m.weather = ['clear', 'clear', 'cloud', 'rain'];
  const POI = [ // name, x, z, radius, level
    ['Central Stacks', 20, 20, 66, 2], ['Kestrel Harbor', 236, 92, 50, 1], ['Maple Row', -204, 108, 58, 2], ['Barley Fields', 120, 216, 56, 1], ['Rustworks', 44, -112, 42, 2], ['Pinewatch', -216, -120, 36, 3], ['Hollow Creek', -20, 244, 40, 1],
    ['Lakeside Lodge', -52, -248, 24, 1], ['Summit Station', 178, -196, 16, 15], ['Kestrel Mine', 112, -168, 26, 3], ['Fuel Stop West', -164, 16, 18, 2], ['Fuel Stop East', 128, 56, 18, 2], ['Fuel Stop North', 124, -76, 18, 2], ['Overlook', 252, -60, 22, 4], ['Quiet Cove', -268, 0, 16, 1]];
  m.pois = POI.map(p => ({ n: p[0], x: p[1], z: p[2], r: p[3], l: p[4] }));
  const river = m.river = [[-70, -196], [-96, -160], [-102, -112], [-114, -56], [-102, 20], [-116, 90], [-106, 150], [-92, 200], [-100, 270], [-112, 372]], lake = [-66, -200, 40];
  const BR = [[-102, 20, 2], [-104, -132, 2], [-94, 196, 1]]; // bridges: x, z, level
  m.roads = [[[-204, 108], [-176, 60], [-164, 20], [-134, 20], [-70, 20], [20, 20]], [[20, 20], [84, 40], [128, 40], [180, 72], [236, 92]], [[20, 20], [56, 96], [84, 160], [120, 216]], [[20, 20], [28, -44], [44, -112]], [[44, -112], [90, -96], [124, -92], [120, -140], [112, -168]], [[-216, -120], [-190, -60], [-164, 20]], [[-204, 108], [-176, 176], [-126, 196], [-62, 196], [-20, 244], [60, 236], [120, 216]], [[-216, -120], [-136, -132], [-72, -132], [44, -112]], [[-72, -132], [-24, -180], [-40, -236]], [[124, -92], [180, -84], [252, -60], [250, 10], [236, 92]], [[-204, 108], [-240, 60], [-268, 0]]];
  const n = m.N, w = n + 1, terr = h => { const k = Math.floor(h / WH), f = h / WH - k; return WH * (k + smooth(.28, .92, f)); };
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = i * 2 - S / 2, z = j * 2 - S / 2, a = Math.atan2(z, x), d = Math.hypot(x, z) - 14 * Math.sin(a * 3 + 1) - 9 * Math.sin(a * 5 + 2) - 5 * Math.sin(a * 11);
    if (d > 352) { m.H[j * w + i] = -9; continue; }
    let h = 3.4 + 11 * fbm(x / 130 + 40, z / 130 + 9) - 1.8; const md = Math.hypot((x - 178) / 78, (z + 196) / 70); h += 62 * Math.exp(-md * md * 1.7) * (.78 + .44 * fbm(x / 34, z / 34)); h += 17 * Math.exp(-(((x + 262) / 52) ** 2 + ((z + 190) / 46) ** 2)); h += 9 * Math.exp(-(((x - 262) / 40) ** 2 + ((z + 60) / 48) ** 2));
    h = mix(terr(h), h, smooth(16, 34, h) * .75);
    const dr = polyD(x, z, river); h = mix(-2.6, h, smooth(8, 24, dr)); h = mix(-3.4, h, smooth(lake[2] - 6, lake[2] + 16, Math.hypot(x - lake[0], z - lake[1])));
    h = mix(-3, h, smooth(12, 30, Math.hypot(x - 192, z + 8)));
    for (const p of POI) { const q = Math.hypot(x - p[1], z - p[2]); if (q < p[3] + 26) h = mix(h, p[4] * WH, smooth(p[3] + 25, p[3], q)); }
    for (const b of BR) for (const s of [-1, 1]) { const q = Math.hypot(x - b[0] - s * 32, (z - b[1]) * 1.5); if (q < 22) h = mix(h, b[2] * WH, smooth(20, 11, q)); }
    h = mix(-5, h, smooth(36, 50, Math.hypot((x - 322) * .95, (z - 98) * .8)));
    m.H[j * w + i] = mix(-9, h, smooth(346, 300, d)); }
  const c = v => Math.round(v / CELL), rd = 'plank';
  /* Central Stacks: modern city blocks */
  { const l = 2, x = c(20), z = c(20), mod = [[0xdfe3e6, 'concrete'], [0xb9c6cf, 'plaster'], [0xe8dcc8, 'plaster'], [0xa65b45, 'brick'], [0xc9b49a, 'brick']];
    for (const [bx, bz, nx, nz, fl, i, rf] of [[-12, -11, 5, 4, 4, 0, 1], [-5, -11, 4, 4, 2, 3], [4, -11, 5, 4, 3, 1, 1], [-12, -4, 4, 3, 2, 4], [6, -4, 4, 3, 5, 0, 1], [-12, 4, 5, 4, 3, 2, 1], [-4, 5, 3, 3, 1, 3], [3, 4, 4, 4, 2, 1, 1], [9, 4, 3, 4, 3, 4, 1], [-4, 10, 5, 3, 2, 0]]) m.bld({ x: x + bx, z: z + bz, l, nx, nz, fl, st: mod[i][1], tint: mod[i][0], floor: 'tile', rst: 'concrete', rt: 0xb5b8ba, glass: i < 3, win: .7, furn: fl > 2 ? 'office' : 'shop', toRoof: rf, sx: 1, sz: 1, sd: 3 });
    for (const [a, b] of [[-7, -3], [2, -3], [-7, 3], [2, 3], [0, -8], [0, 8], [-13, 1], [12, 1]]) m.gprop('lamp', (x + a) * 4, (z + b) * 4, 0); for (const [a, b, r, t] of [[-2, -5, 0, 0xb03a2e], [1, 6, 2, 0x2f6f9c], [-8, 1, 1, 0xd9b23c], [8, 2, 1, 0xe8e8e4], [12, -8, 0, 0x37474f]]) m.gprop('car', (x + a) * 4 + 1.4, (z + b) * 4 + 1.4, r, 1, t);
    for (const [a, b] of [[-3, -1], [0, 2], [2, -1]]) { m.gprop('bench', (x + a) * 4, (z + b) * 4, 0); m.gprop('oak', (x + a) * 4 + 2, (z + b) * 4 + 3, 0, .8); } }
  /* Kestrel Harbor: containers, warehouses, docks, crane */
  { const l = 1, x = c(236), z = c(92), T = [0xb8432f, 0x2f6fa0, 0xd3a02c, 0x3f7f58, 0x8a8f94]; m.bld({ x: x - 9, z: z - 9, l, nx: 6, nz: 4, fl: 1, st: 'corr', tint: 0x9fb4bd, floor: 'concrete', rst: 'corr', rt: 0x7d8b92, furn: 'work', open: 1, win: .3 }); m.bld({ x: x - 9, z: z + 4, l, nx: 5, nz: 4, fl: 2, st: 'corr', tint: 0xc26b4a, floor: 'concrete', rst: 'corr', rt: 0x7d8b92, furn: 'work', win: .4, toRoof: 1 }); m.bld({ x: x - 1, z: z + 6, l, nx: 3, nz: 3, fl: 2, st: 'brick', tint: 0xb98a72, furn: 'office' });
    for (let i = 0; i < 16; i++) { const cx = 236 + (i % 4) * 9 - 6, cz = 92 - 30 + (i >> 2) * 9; if (R() < .82) { m.gprop('container', cx, cz, 0, 1, R.pick(T)); if (R() < .4) m.prop('container', cx, m.at(cx, cz) + 2.6, cz, 0, 1, R.pick(T)); if (R() < .3) m.floor.push([cx + 2.4, m.at(cx, cz) + .05, cz]); } }
    for (let i = 0; i < 6; i++) { m.prop('dock', 276 + i * 8, 2.4, 92); if (i % 2) m.prop('pier', 276 + i * 8, .6, 92, 0, .6); } for (let i = 0; i < 3; i++) m.prop('dock', 300, 2.4, 100 + i * 8); m.prop('boat', 290, .1, 104, 0, 1, 0xd8d2c4); m.prop('boat', 312, .1, 78, 1, 1, 0x3f6f8f); m.chests.push([314, 2.5, 92, 1], [300, 2.5, 117, 0]); m.gprop('crane', 262, 88, 1, 1, 0xd9902a); for (let i = 0; i < 8; i++) m.gprop(R.pick(['pallet', 'barrel', 'crate']), 214 + R.range(0, 40), 100 + R.range(-6, 6), R.int(4)); }
  /* Maple Row: small family houses */
  { const l = 2, x = c(-204), z = c(108), t = [0xe9dcc0, 0xc98f86, 0x9fbccb, 0xd9bd78, 0xa9b89a, 0xc7b3d1], rf = [0x9a4a38, 0x3f5f6b, 0x6b4a3a, 0x4d5570]; let k = 0;
    for (const [bx, bz, nx, fl] of [[-12, -10, 3, 2], [-5, -10, 4, 1], [4, -10, 3, 2], [-12, 1, 4, 1], [-5, 2, 3, 2], [4, 1, 4, 1], [-11, 9, 3, 1], [-3, 10, 4, 2], [6, 9, 3, 1]]) { m.bld({ x: x + bx, z: z + bz, l, nx, nz: 2, fl, st: 'siding', tint: t[k % 6], roof: 'gable', rst: 'shingle', rt: rf[k % 4], furn: 'home', sz: 1, sd: 3, sx: 0 }); for (let i = 0; i < nx + 1; i++) if (i !== 1) m.gprop('fence', (x + bx + i) * 4, (z + bz + 4.2) * 4, 0, 1, 0xf0ece2); k++; }
    for (const [a, b, r, q] of [[-8, -6, 1, 0x3f6f8f], [2, -6, 1, 0xa83a30], [-6, 6, 1, 0xe6e2d8], [9, 5, 0, 0x4d6b48]]) m.gprop('car', (x + a) * 4, (z + b) * 4, r, 1, q); for (const a of [-9, 0, 9]) m.gprop('lamp', (x + a) * 4, (z - 1) * 4 - 5, 0); }
  /* Barley Fields: barns, silos, crops */
  { const l = 1, x = c(120), z = c(216); m.bld({ x: x - 4, z: z - 4, l, nx: 6, nz: 2, fl: 2, st: 'siding', tint: 0xa63a2c, roof: 'gable', rst: 'shingle', rt: 0x5a5f66, furn: 'farm', open: 1, win: .25, sx: 1, sz: 1, sd: 3 }); m.bld({ x: x + 6, z: z + 2, l, nx: 4, nz: 2, fl: 1, st: 'siding', tint: 0xe9e2d0, roof: 'gable', rst: 'shingle', rt: 0x7a4a3a }); m.bld({ x: x - 10, z: z + 5, l, nx: 3, nz: 3, fl: 1, st: 'corr', tint: 0x8c9a8c, rst: 'corr', furn: 'work' });
    m.gprop('silo', 148, 204, 0); m.gprop('silo', 154, 204, 0); m.gprop('wtower', 96, 196, 0); for (let i = 0; i < 9; i++) m.gprop('hay', 120 + R.range(-34, 34), 216 + R.range(-6, 34), R.int(4)); for (let i = 0; i < 15; i++) for (let j = 0; j < 9; j++) if (R() < .93) m.gprop('corn', 72 + i * 1.5 + R.range(-.2, .2), 232 + j * 2.2, 0, R.range(.85, 1.2)); for (let i = 0; i < 16; i++) for (let j = 0; j < 7; j++) if (R() < .93) m.gprop('corn', 136 + i * 1.5, 244 + j * 2.2, 0, R.range(.85, 1.2)); m.gprop('van', 132, 200, 1, 1, 0x4a7a4f); }
  /* Rustworks: abandoned factory with a bunker underneath */
  { const l = 2, x = c(44), z = c(-112); m.bld({ x: x - 7, z: z - 6, l, nx: 7, nz: 5, fl: 2, st: 'brick', tint: 0x9a6b58, floor: 'concrete', rst: 'corr', rt: 0x8a5a44, ruin: .16, furn: 'work', open: 1, win: .7, sx: 2, sz: 3 }); m.bld({ x: x + 3, z: z - 7, l, nx: 4, nz: 3, fl: 3, st: 'concrete', tint: 0xa8a49a, floor: 'concrete', ruin: .2, furn: 'work', win: .7 });
    m.pit(x + 2, z + 1, 6, 4, l, 'concrete', [0, 0, 1], { top: 'concrete', tt: 0x9b978c }); m.bld({ x: x + 2, z: z + 1, l, nx: 2, nz: 2, fl: 1, st: 'concrete', tint: 0x8d8a80, rst: 'concrete', furn: 0, under: 0, sx: 0, sz: 0, loot: 0 }); for (let i = 0; i < 10; i++) m.gprop(R.pick(['barrel', 'crate', 'pallet', 'tires', 'gen']), 44 + R.range(-34, -4), -112 + R.range(6, 32), R.int(4)); m.gprop('silo', 14, -128, 0, .9, 0xa8765a); m.gprop('container', 70, -88, 1, 1, 0x7a5540); }
  /* Pinewatch: log cabins and a lookout tower */
  { const l = 3, x = c(-216), z = c(-120); for (const [bx, bz, nx, fl] of [[-7, -6, 3, 1], [1, -6, 3, 2], [-6, 3, 4, 1], [3, 3, 3, 1]]) m.bld({ x: x + bx, z: z + bz, l, nx, nz: 2, fl, st: 'log', tint: 0xffffff, roof: 'gable', rst: 'shingle', rt: 0x4d5a45, sx: 0, sz: 1, sd: 3 }); m.gprop('wtower', -216, -118, 0); m.floor.push([-216, l * WH + 9.3, -118]); for (let i = 0; i < 6; i++) m.gprop(R.pick(['crate', 'bench', 'barrel']), -216 + R.range(-26, 26), -108 + R.range(-3, 3), R.int(4)); }
  /* Hollow Creek: abandoned town */
  { const l = 1, x = c(-20), z = c(244); for (const [bx, bz, nx, nz, fl, st, t] of [[-8, -8, 4, 2, 2, 'siding', 0x9a948a], [0, -8, 3, 3, 1, 'brick', 0x8c7468], [5, -7, 3, 2, 2, 'siding', 0x8a8f86], [-9, 1, 4, 3, 1, 'plaster', 0xa39b8c], [-1, 2, 3, 2, 2, 'siding', 0x7f8a8a], [5, 2, 4, 3, 1, 'brick', 0x94796a]]) m.bld({ x: x + bx, z: z + bz, l, nx, nz, fl, st, tint: t, ruin: .24, rst: 'shingle', rt: 0x5c5852, noPar: 1, win: .6, loot: 1 }); for (let i = 0; i < 7; i++) m.gprop(R.pick(['tires', 'crate', 'car', 'fence', 'barrel']), -20 + R.range(-34, 34), 240 + R.range(-3, 3), R.int(4), 1, 0x7a6a58); }
  /* Lakeside Lodge, with a hidden cellar */
  { const l = 1, x = c(-52), z = c(-248); m.bld({ x: x - 3, z: z - 2, l, nx: 5, nz: 2, fl: 2, st: 'log', roof: 'gable', rst: 'shingle', rt: 0x3f5548, sx: 0, sz: 1, sd: 3 }); m.pit(x - 1, z + 1, 3, 3, l, 'stone', [2, 2, 1], { top: 'plank', furn: ['barrel', 'shelf', 'crate'] }); for (let i = 0; i < 3; i++) m.prop('dock', -52, 1.5, -230 + i * 8); m.prop('boat', -46, .1, -214, 0, .8, 0xa8763f); m.chests.push([-52, 1.6, -214, 2]); }
  /* Summit Station */
  { const l = 15, x = c(178), z = c(-196); m.bld({ x: x - 2, z: z - 2, l, nx: 3, nz: 3, fl: 2, st: 'concrete', tint: 0xd2d6d8, toRoof: 1, furn: 'work', sx: 1, sz: 1, sd: 3 }); m.gprop('gen', 190, -190, 0); m.gprop('sign', 170, -184, 0); m.chests.push([188, l * WH + .05, -200, 0]); }
  /* Kestrel Mine: tunnels under the hill */
  { const l = 3, x = c(112), z = c(-168); m.pit(x - 3, z - 3, 7, 3, l, 'log', [0, 1, 1], { top: 'plank', tt: 0x9a7a55, furn: ['beam', 'crate', 'barrel', 'pallet'] }); m.bld({ x: x - 4, z: z + 2, l, nx: 3, nz: 2, fl: 1, st: 'log', roof: 'gable', rst: 'corr', rt: 0x8a5a44, furn: 'work' }); m.gprop('van', 132, -156, 0, 1, 0xc9b26a); for (let i = 0; i < 4; i++) m.gprop('pallet', 124 + i * 2.2, -150, 0); }
  /* Fuel stops */
  for (const [px, pz, l] of [[-164, 16, 2], [128, 56, 2], [124, -76, 2]]) { const x = c(px), z = c(pz); m.bld({ x: x - 2, z: z + 1, l, nx: 4, nz: 2, fl: 1, st: 'plaster', tint: 0xeef0ee, floor: 'tile', rst: 'concrete', glass: 1, furn: 'shop' }); m.gprop('canopy', px, pz - 6, 0, 1, 0xd8432f); for (const s of [-1, 1]) m.gprop('pump', px + s * 2, pz - 6, 1, 1, 0xd8432f); m.gprop('sign', px + 11, pz - 9, 0, 1, 0xd8432f); m.gprop('car', px - 7, pz - 5, 0, 1, 0x4a6a8f); m.gprop('barrel', px + 9, pz + 3, 0); m.floor.push([px, l * WH + .05, pz - 3]); }
  /* Overlook camp, Quiet Cove, and unmarked places */
  { m.bld({ x: c(252) - 1, z: c(-60) - 1, l: 4, nx: 3, nz: 2, fl: 2, st: 'log', roof: 'gable', rst: 'shingle', rt: 0x6b4a3a, sx: 0, sz: 1, sd: 3 }); m.gprop('sand', 262, -48, 0); m.gprop('sand', 244, -50, 1); m.bld({ x: c(-268), z: c(0) - 1, l: 1, nx: 3, nz: 2, fl: 1, st: 'siding', tint: 0x8fb8b0, roof: 'gable', rst: 'shingle', rt: 0xb08a4a }); m.gprop('boat', -284, 12, 1, 1, 0xd8d2c4);
    const hx = c(-160), hz = c(-200), hl = Math.round(m.at(-158, -198) / WH); for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const X = i * 2 - S / 2, Z = j * 2 - S / 2, q = Math.hypot(X + 158, Z + 198); if (q < 26) m.H[j * w + i] = mix(m.H[j * w + i], hl * WH, smooth(25, 13, q)); } m.pit(hx, hz, 2, 2, hl, 'stone', [1, 1, 1], { top: 'plank', tt: 0x6b7a4a }); m.chests.push([hx * 4 + 2, (hl - 1) * WH + .08, hz * 4 + 2, 0]); }
  for (const b of BR) { for (let i = -4; i < 4; i++) { m.prop('bridge', b[0] + i * 8 + 4, b[2] * WH + .06, b[1]); if (i % 2) m.prop('pier', b[0] + i * 8 + 4, b[2] * WH - .4, b[1]); } m.floor.push([b[0], b[2] * WH + .1, b[1]]); m.rects.push([b[0] - 34, b[1] - 5, b[0] + 34, b[1] + 5]); }
  /* roadside cars and lamps */
  for (const r of m.roads) for (let i = 1; i < r.length; i++) { const L = Math.hypot(r[i][0] - r[i - 1][0], r[i][1] - r[i - 1][1]); for (let q = 14; q < L - 10; q += 34) { const t = q / L, nx = -(r[i][1] - r[i - 1][1]) / L, nz = (r[i][0] - r[i - 1][0]) / L, x = mix(r[i - 1][0], r[i][0], t) + nx * 5.4, z = mix(r[i - 1][1], r[i][1], t) + nz * 5.4; if (m.at(x, z) < 1.5 || m.rects.some(o => x > o[0] - 1 && x < o[2] + 1 && z > o[1] - 1 && z < o[3] + 1)) continue; if (R() < .2) m.gprop('car', x, z, Math.abs(nx) > Math.abs(nz) ? 0 : 1, 1, R.pick([0x7a3a30, 0x4a6a7f, 0xc9b26a, 0xd8d6d0])); else if (R() < .3) m.gprop('lamp', x, z, 0); } }
  scatter(m, R, 330);
  // loot in the open and secret chests
  for (let t = 0, k = 0; t < 900 && k < 70; t++) { const a = R() * TAU, q = Math.sqrt(R()) * 300, x = Math.cos(a) * q, z = Math.sin(a) * q, h = m.at(x, z); if (h > 1.4 && !m.rects.some(o => x > o[0] && x < o[2] && z > o[1] && z < o[3])) { k++; k % 4 ? m.floor.push([x, h + .05, z]) : m.chests.push([x, h, z, R.int(4)]); } }
  return m; }

function scatter(m, R, rad) { const forest = (x, z) => { const b = Math.exp(-(((x + 214) / 74) ** 2 + ((z + 128) / 70) ** 2)) * .75 + Math.exp(-(((x - 60) / 60) ** 2 + ((z + 210) / 40) ** 2)) * .4; return clamp(b + smooth(.52, .72, fbm(x / 70 + 3, z / 70 + 80)) * .5, 0, .85); };
  const clear = (x, z, q) => m.rects.some(o => x > o[0] - q && x < o[2] + q && z > o[1] - q && z < o[3] + q); const g = 6.5;
  for (let x = -rad; x < rad; x += g) for (let z = -rad; z < rad; z += g) { const X = x + R.range(-2.6, 2.6), Z = z + R.range(-2.6, 2.6), h = m.at(X, Z), a = R(), b = R(), s = R.range(.85, 1.3), yaw = R() * TAU; if (h < 1.25) continue; const f = forest(X, Z), sl = Math.hypot(m.at(X + 1, Z) - m.at(X - 1, Z), m.at(X, Z + 1) - m.at(X, Z - 1)) / 2; if (m.roads.some(r => DZ.polyD(X, Z, r) < 5.6) || clear(X, Z, 2)) continue; const town = m.pois.some(p => Math.hypot(X - p.x, Z - p.z) < p.r - 4);
    if (sl > .75) { if (a < .12) m.prop('rock', X, h - 1.1 * s, Z, yaw, s * 1.6); continue; }
    if (a < (town ? .05 : .045 + f * .62)) { const k = h > 15 || (f > .35 && b < .7) ? 'pine' : b < .16 ? 'birch' : 'oak'; m.prop(k, X, h - .08, Z, yaw, s); } else if (a > .985 && !town) m.prop('rock', X, h - .15, Z, yaw, s); else if (a > .93) m.prop('bush', X, h, Z, yaw, s * 1.1); } }

/* ---------------- small maps ---------------- */
function flat(id, name, size, seed, sky) { const m = kit(id, name, size, 4, seed); m.sky = sky; m.bound = size / 2 - 6; m.radius = size / 2; return m; }
function border(m, half) { for (let i = -half + 6; i < half; i += 12) for (const s of [-1, 1]) { m.prop('wall3', i, 0, s * half, 0); m.prop('wall3', s * half, 0, i, 1); } m.bound = half - .8; }
function yard() { const m = flat('yard', 'Container Yard', 128, 11, 'day'), T = [0xb8432f, 0x2f6fa0, 0xd3a02c, 0x3f7f58]; border(m, 48);
  for (const s of [-1, 1]) { m.prop('container', s * 14, 0, s * 6, 1, 1, T[s > 0 ? 0 : 1]); m.prop('container', s * 14, 2.6, s * 6, 0, 1, T[2]); m.prop('container', s * 6, 0, -s * 14, 0, 1, T[3]); m.prop('container', s * 28, 0, -s * 18, 1, 1, T[s > 0 ? 1 : 0]); m.prop('silo', s * 30, 0, s * 14, 0); for (const o of [[20, -14], [8, 24], [26, 4], [3, 7]]) m.prop('crate', s * o[0], 0, s * o[1], 0); m.prop('sand', s * 3, 0, s * 26, 0); m.prop('pallet', s * 18, 0, s * 26, 0); m.spawns.push([s * 2, 0, s * 38, s > 0 ? 0 : Math.PI]); }
  m.prop('crane', 0, 0, 0, 0, 1, 0xd9902a); return m; }
function neon() { const m = flat('neon', 'Neon Grid', 128, 12, 'neon'); border(m, 48); for (const s of [-1, 1]) { m.spawns.push([s * 2, 0, s * 34, s > 0 ? 0 : Math.PI]); for (const t of [-1, 1]) m.prop('column', s * 22, 0, t * 22); } return m; }
function rooftop() { const m = flat('ruins', 'Sunken Court', 128, 13, 'dusk'); border(m, 48); const l = 0; for (const s of [-1, 1]) { const o = { st: 'stone', tint: 0xd8cfba, hp: 600, anch: 1 }; for (const [ix, iz, ax] of [[2, 3, 0], [3, 3, 0], [4, 2, 1], [-5, 4, 0], [-4, 1, 1]]) m.pc('wall', s > 0 ? ix : -ix - (ax ? 0 : 1), l, s > 0 ? iz : -iz - (ax ? 1 : 0), { ...o, ax, mask: R3(ix, iz) }); m.pc('ramp', s > 0 ? 2 : -3, l, s > 0 ? 4 : -5, { ...o, dir: s > 0 ? 0 : 2 }); for (const i of [2, 3]) m.pc('floor', s > 0 ? i : -i - 1, l + 1, s > 0 ? 3 : -4, o); for (const t of [-1, 1]) m.prop('column', s * 12, 0, t * 26); m.prop('rock', s * 26, -.1, s * 6, 1, 1.4); m.spawns.push([s * 2, 0, s * 38, s > 0 ? 0 : Math.PI]); } return m; }
const R3 = (a, b) => (a + b) % 2 ? 511 & ~16 : 511 & ~18;
function range() { const m = flat('range', 'Training Ground', 192, 14, 'day'); border(m, 72); m.spawns.push([2, 0, 42, 0]); for (let i = 0; i < 5; i++) m.prop('rack', -16 + i * 8, 0, 50, 0); for (const x of [-30, 30]) for (let i = 0; i < 4; i++) m.prop('container', x, 0, 20 - i * 16, 0, 1, [0xb8432f, 0x2f6fa0][i % 2]); m.bld({ x: 8, z: -14, l: 0, nx: 4, nz: 3, fl: 2, st: 'plaster', tint: 0xe2ddd0, toRoof: 1, furn: 0, loot: 0, sx: 1, sz: 1, sd: 3 }); m.chests = []; m.floor = []; return m; }
function plot() { const m = flat('plot', 'Creative Plot', 256, 15, 'day'); border(m, 96); m.spawns.push([2, 0, 42, 0]); return m; }

const make = { island, yard, neon, ruins: rooftop, range, plot }, made = {};
DZ.MAPS = { island: 'Kestrel Island', yard: 'Container Yard', neon: 'Neon Grid', ruins: 'Sunken Court', range: 'Training Ground', plot: 'Creative Plot' };

/* fest: the same map in its winter dress */
DZ.getMap = (id, fest) => { const full = DZ.addWait && DZ.POOL.br.includes(id), br = full || (DZ.addWait && (DZ.POOL.reload || []).includes(id)) /* the small island of Reload: a waiting island, but no vans and no cars */, k = fest && br && DZ.decorate ? id + '*' : id; if (made[k]) return made[k]; let m = make[id](); if (br) { m = DZ.addWait(m); if (full && DZ.addVans) m = DZ.addVans(m); if (full && DZ.addCars) m = DZ.addCars(m); if (!full) m.pumps = []; } if (k !== id) m = DZ.decorate(m); return made[k] = lay(settle(m)); };
/* every loot place and chest gets a clear spot of its own: on the floor, not in the furniture or a wall. The second spot is for the ammo beside a gun */
function lay(m) { if (!m.floor.length && !m.chests.length) return m; const w = new DZ.World(m), F = [], C = []; for (const f of m.floor) { const a = DZ.freeSpot(w, f[0], f[2], f[1], .32); if (!a) continue; let b = null; for (let i = 0; i < 8 && !b; i++) { const t = .32 + i * TAU / 8, q = DZ.freeSpot(w, a[0] + Math.cos(t) * .95, a[2] + Math.sin(t) * .95, a[1], .25, .1); if (q && !w.cast(a[0], a[1] + .4, a[2], (q[0] - a[0]) / .95, 0, (q[2] - a[2]) / .95, .95).s) b = q; } F.push([a[0], a[1] + .02, a[2], ...(b ? [b[0], b[1] + .02, b[2]] : [])]); } for (const c of m.chests) { const a = DZ.freeSpot(w, c[0], c[2], c[1], .62) || DZ.freeSpot(w, c[0], c[2], c[1], .5); if (a) C.push([a[0], a[1] + .01, a[2], c[3], c[4] || 0]); } m.floor = F; m.chests = C; return m; }
/* loot placed in a ruined room whose floor is missing drops to whatever is below */
function settle(m) { const F = new Set(m.pieces.filter(p => p.type === 'floor').map(p => p.ix + ',' + p.iy + ',' + p.iz)); for (const l of [m.floor, m.chests]) for (const s of l) { let y = Math.round((s[1] - .08) / WH); if (Math.abs(s[1] - .08 - y * WH) > .015) continue; const x = Math.floor(s[0] / CELL), z = Math.floor(s[2] / CELL), g = m.at(s[0], s[2]); while (!F.has(x + ',' + y + ',' + z) && y * WH > g + .3) y--; s[1] = F.has(x + ',' + y + ',' + z) ? y * WH + .08 : g + .05; } return m; }
DZ.MK = { kit, noise, fbm, segD, polyD, flat, border, make, hash };

/* Loot for a match. Same seed, same loot everywhere. */
DZ.rollRar = (R, t) => { let a = R() * t.reduce((x, y) => x + y, 0); for (let i = 0; i < 5; i++) if ((a -= t[i]) < 0) return i; return 0; };
const RAREONLY = { heavy: 2, bolt: 2, semi: 2, rocket: 3, gl: 2, xbow: 1, autosg: 1, rapid: 1, revolver: 1, prec: 2, combat: 1, dbl: 1, tsmg: 1, hsnipe: 3, hunt: 1, hpistol: 2, bpistol: 0, ebow: 3 };
DZ.rollGun = (R, t, T = DZ.LOOTW) => { let a = R() * Object.values(T).reduce((x, y) => x + y, 0), k = 'ar'; for (const w in T) if ((a -= T[w]) < 0) { k = w; break; } return { kind: 'w', k, r: Math.max(DZ.rollRar(R, t), RAREONLY[k] || 0), n: 1, mag: DZ.WEAPONS[k].mag }; };
DZ.rollItem = R => { const k = R.pick(['bandage', 'bandage', 'mini', 'mini', 'mini', 'medkit', 'jug', 'jug']); return { kind: 'i', k, r: DZ.ITEMS[k].r, n: DZ.ITEMS[k].drop }; };
DZ.genLoot = (map, seed, mode) => { const R = rng(seed ^ 0x5bd1e995), W_ = DZ.lootW ? DZ.lootW(mode) : DZ.LOOTW, loot = [], chests = []; let id = 1; const thick = (DZ.MODES[mode] || {}).dense, put = (o, x, y, z) => loot.push(Object.assign(o, { id: id++, x, y, z }));
  for (const f of map.floor) { const a = R(); if (a < (thick ? .02 : .12)) continue; if (a < (thick ? .68 : .62)) { const g = DZ.rollGun(R, DZ.LOOTR.floor, W_), am = DZ.WEAPONS[g.k].ammo; put(g, f[0], f[1], f[2]); if (f.length > 3) put({ kind: 'a', k: am, r: 0, n: DZ.AMMO[am].drop }, f[3], f[4], f[5]); } else if (a < .84) put(DZ.rollItem(R), f[0], f[1], f[2]); else put({ kind: 'm', k: R.pick(DZ.MATS), r: 0, n: 30 }, f[0], f[1], f[2]); }
  map.chests.forEach((c, i) => { if (R() < (thick ? .97 : .82) || c[4]) chests.push({ id: i + 1, x: c[0], y: c[1], z: c[2], r: c[3], type: 0, open: 0, v: c[4] || 0 }); }); return { loot, chests, next: id }; };
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
