// The building editor's rules: what each selected grid pattern turns a piece into.
// The server, the physics and the drawing code all read shapes from here, so they can never disagree.
(function (G) {
const DZ = G.DZ, { CELL, WH, FULL } = DZ, E = DZ.EDIT = {};
/* A set bit means the tile is still there.  Walls: 3 x 3, bit = row * 3 + column, row 0 at the bottom.
   Floors and roofs: 2 x 2, bit = (z half) * 2 + (x half).  On a roof a cleared bit lifts that corner.
   Stairs are drawn as a path over a 3 x 3 grid, and stored as a shape number plus a direction. */
E.GRID = { wall: 3, floor: 2, cone: 2, ramp: 3 };
E.STAIR = { LEFT: 1, RIGHT: 2, FULL: 3, LLEFT: 4, LRIGHT: 5, ULEFT: 6, URIGHT: 7 };

/* ---- walls ---- */
const bits = l => l.reduce((m, [c, r]) => m | 1 << (r * 3 + c), 0);
/* cutting a whole corner, or leaving only a corner, gives a clean diagonal. [column, row, solid corner of that tile] corners: 0 bottom left, 1 bottom right, 2 top left, 3 top right */
const DIAG = new Map([
  [511 & ~bits([[0, 2], [1, 2], [0, 1]]), [[0, 1, 1], [1, 2, 1]]], [511 & ~bits([[2, 2], [1, 2], [2, 1]]), [[2, 1, 0], [1, 2, 0]]],
  /* a low corner is a way through, so the three chosen tiles open completely, two tiles high at the side, and a brace crosses the middle tile above them */
  [511 & ~bits([[0, 0], [1, 0], [0, 1]]), [[1, 1, 3, .72]]], [511 & ~bits([[2, 0], [1, 0], [2, 1]]), [[1, 1, 2, .72]]],
  [bits([[1, 0], [2, 0], [2, 1]]), [[0, 0, 1], [1, 1, 1], [2, 2, 1]]], [bits([[0, 0], [1, 0], [0, 1]]), [[2, 0, 0], [1, 1, 0], [0, 2, 0]]],
  [bits([[0, 2], [1, 2], [0, 1]]), [[0, 0, 2], [1, 1, 2], [2, 2, 2]]], [bits([[2, 2], [1, 2], [2, 1]]), [[2, 0, 3], [1, 1, 3], [0, 2, 3]]]]);
E.wallTris = m => DIAG.get(m) || null;
/* corners of a cut tile, in tiles, and the two ends of its slope. The fourth number says how far across the tile the slope reaches */
const CORN = [[[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1]], [[1, 0], [1, 1], [0, 1]]], HYP = [[[1, 0], [0, 1]], [[0, 0], [1, 1]], [[0, 0], [1, 1]], [[1, 0], [0, 1]]], reach = (q, k, e) => [k === 2 && q[0] === 1 ? e : k === 3 && q[0] === 0 ? 1 - e : q[0], q[1]];
E.triPts = ([c, r, k, e = 1]) => CORN[k].map(q => reach(q, k, e)).map(q => [c + q[0], r + q[1]]); E.triSlope = ([c, r, k, e = 1]) => HYP[k].map(q => reach(q, k, e)).map(q => [c + q[0], r + q[1]]);
/* the tiles that are solid from edge to edge: all that are left, without those that a slope cuts through */
E.solid = m => { const t = DIAG.get(m); if (t) for (const [c, r] of t) m &= ~(1 << (r * 3 + c)); return m; };
/* two open tiles side by side, two high from the ground, make a round arch. c = its left column, r = the row where the curve starts */
const ARCH = new Map([[511 & ~bits([[0, 0], [1, 0], [0, 1], [1, 1]]), { c: 0, r: 1 }], [511 & ~bits([[1, 0], [2, 0], [1, 1], [2, 1]]), { c: 1, r: 1 }]]);
E.archOf = m => ARCH.get(m) || null; /* the curve is two tiles wide and one high, with full shoulders so a player fits under all of it. u: -1..1 across, returns the height 0..1 above row r */ E.ARCH = 3.2; E.archY = u => Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), E.ARCH)), 1 / E.ARCH);
/* is this side of a wall tile solid? side: 0 left, 1 right, 2 bottom, 3 top */
E.wallSide = (m, c, r, side) => { if (c < 0 || r < 0 || c > 2 || r > 2) return false; if (E.solid(m) & 1 << (r * 3 + c)) return true; const A = ARCH.get(m); if (A && r === A.r && (c === A.c || c === A.c + 1)) return side === 3 || side === (c === A.c ? 0 : 1); const t = DIAG.get(m), q = t && t.find(k => k[0] === c && k[1] === r); if (!q) return false; return [[0, 2], [1, 2], [0, 3], [1, 3]][q[2]].includes(side); };
/* the column of a doorway, or 0: two open tiles from the ground with a lintel above and a post beside them */
E.doorOf = m => { if (DIAG.has(m)) return 0; for (let c = 0; c < 3; c++) { const open = m & (9 << c), top = m & (64 << c); if (open || !top) continue; const side = q => q < 0 || q > 2 || m & (1 << q) || m & (8 << q); if (side(c - 1) && side(c + 1)) return c + 1; } return 0; };

/* ---- stairs ---- */
/* the flights and landings of a stair shape, in the piece's own frame: r = right, a = ahead (both 0..1), h = height (0..1) */
E.stairs = mask => { const S = E.STAIR, half = (r0, r1) => [{ r0, r1, a0: 0, a1: 1, d: 'a', h0: 0, h1: 1 }]; if (mask === S.LEFT) return half(0, .5); if (mask === S.RIGHT) return half(.5, 1); if (mask === S.FULL) return half(0, 1);
  const L = mask === S.LLEFT || mask === S.ULEFT, first = L ? [.5, 1] : [0, .5], second = L ? [0, .5] : [.5, 1]; const out = [{ r0: first[0], r1: first[1], a0: 0, a1: .5, d: 'a', h0: 0, h1: .5 }, { r0: first[0], r1: first[1], a0: .5, a1: 1, h0: .5, h1: .5 }];
  if (mask === S.LLEFT || mask === S.LRIGHT) out.push({ r0: second[0], r1: second[1], a0: .5, a1: 1, d: L ? 'l' : 'r', h0: .5, h1: 1 }); else out.push({ r0: second[0], r1: second[1], a0: .5, a1: 1, h0: .5, h1: .5 }, { r0: second[0], r1: second[1], a0: 0, a1: .5, d: 'b', h0: .5, h1: 1 }); return out; };
/* turn the tiles a player dragged over (column along x, row along z) into a stair shape. null = not a stair */
E.fillPath = path => { const out = []; for (const i of path) { if (!out.length) { out.push(i); continue; } let c = out[out.length - 1] % 3, r = out[out.length - 1] / 3 | 0; const C = i % 3, R = i / 3 | 0, prev = out.length > 1 ? out[out.length - 1] - out[out.length - 2] : 0, along = prev === 3 || prev === -3; for (let n = 0; n < 6 && (c !== C || r !== R); n++) { if ((along && r !== R) || c === C) r += Math.sign(R - r); else c += Math.sign(C - c); out.push(r * 3 + c); } } return out; };
E.pathShape = raw => { const p = E.fillPath(raw); if (p.length < 2) return null; const dirOf = d => d === -3 ? 0 : d === -1 ? 1 : d === 3 ? 2 : 3, runs = []; for (let i = 1; i < p.length; i++) { const d = dirOf(p[i] - p[i - 1]); if (runs[runs.length - 1] !== d) runs.push(d); } const S = E.STAIR, dir = runs[0], turn = (a, b) => (b - a + 4) % 4; // 1 = left, 3 = right
  if (runs.length === 1) { const along = dir % 2 ? p[0] / 3 | 0 : p[0] % 3; if (along === 1) return { mask: S.FULL, dir }; const right = dir === 0 ? along === 2 : dir === 2 ? along === 0 : dir === 1 ? along === 0 : along === 2; return { mask: right ? S.RIGHT : S.LEFT, dir }; }
  const t = turn(runs[0], runs[1]); if (t === 2) return null; if (runs.length === 2) return { mask: t === 1 ? S.LLEFT : S.LRIGHT, dir }; if (runs.length === 3 && turn(runs[1], runs[2]) === t) return { mask: t === 1 ? S.ULEFT : S.URIGHT, dir }; return null; };
/* the tiles a finished shape covers, for drawing it on the grid */
E.shapePath = (mask, dir) => { const S = E.STAIR, at = (r, a) => { const [x, z] = dir === 0 ? [r, 2 - a] : dir === 2 ? [2 - r, a] : dir === 1 ? [2 - a, 2 - r] : [a, r]; return z * 3 + x; }; const P = { [S.FULL]: [[1, 0], [1, 1], [1, 2]], [S.LEFT]: [[0, 0], [0, 1], [0, 2]], [S.RIGHT]: [[2, 0], [2, 1], [2, 2]], [S.LLEFT]: [[2, 0], [2, 1], [2, 2], [1, 2], [0, 2]], [S.LRIGHT]: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], [S.ULEFT]: [[2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1], [0, 0]], [S.URIGHT]: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0]] }[mask]; return P.map(q => at(...q)); };

/* ---- roofs ---- */
/* height (0..1 of the peak) of a roof at u, v (-.5..+.5). Lifted corners sit level with the peak. */
E.cone = (mask, u, v) => { const m = Math.max(Math.abs(u), Math.abs(v)); if (mask === 15) return 1 - 2 * m; if (m < 1e-9) return 1; const up = (x, z) => mask & 1 << ((x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)) ? 0 : 1; let a, b, t; if (Math.abs(u) >= Math.abs(v)) { a = up(u, -1); b = up(u, 1); t = v / m * .5 + .5; } else { a = up(-1, v); b = up(1, v); t = u / m * .5 + .5; } return 1 - 2 * m + 2 * m * (a + (b - a) * t); };

/* ---- checking ---- */
/* returns '' when an edit is allowed, or the reason it is not. Used by the player's screen and enforced by the server. */
E.check = (type, mask, dir) => { if (!FULL[type] || type === 'gab') return 'That cannot be edited'; if (!Number.isInteger(mask)) return 'Not a valid shape'; if (type === 'ramp') return mask >= 1 && mask <= 7 && Number.isInteger(dir) && dir >= 0 && dir <= 3 ? '' : 'Drag from the bottom step to the top step'; if (mask < 0 || mask > FULL[type]) return 'Not a valid shape'; if (!mask) return 'Leave at least one tile'; if (type === 'wall' && mask & 16 && !(mask & (2 | 8 | 32 | 128))) return 'The middle tile has nothing to hold on to'; return ''; };
const NW = new Map(), nm = (n, ...l) => { for (const gone of l) NW.set(511 & ~gone.reduce((m, i) => m | 1 << i, 0), n); };
nm('Full wall', []); nm('Window', [4]); nm('Side window', [3], [5]); nm('Double window', [3, 5]); nm('Large window', [3, 4, 5]); nm('Wide window', [3, 4], [4, 5]); nm('Tall window', [4, 7], [3, 6], [5, 8]); nm('Big opening', [3, 4, 5, 6, 7, 8]); nm('Low cover', [3, 4, 5, 6, 7, 8]); nm('Half wall', [6, 7, 8]); nm('Doorway', [1, 4]); nm('Side doorway', [0, 3], [2, 5]); nm('Double doorway', [0, 3, 2, 5]); nm('Garage door', [0, 1, 2, 3, 4, 5]); nm('Archway', [0, 1, 3, 4], [1, 2, 4, 5]); nm('Center opening', [1, 4, 7]); nm('Side opening', [0, 3, 6], [2, 5, 8]); nm('Pillar', [0, 3, 6, 2, 5, 8]); nm('Crawl gap', [0, 1, 2]); nm('Corner notch', [6], [8], [0], [2]); nm('Two thirds opening', [0, 1, 3, 4, 6, 7], [1, 2, 4, 5, 7, 8]); nm('Picture frame', [1, 3, 4, 5, 7]); nm('Peek slot', [7]); nm('Mouse hole', [1]); nm('Arch', [1, 4, 3, 5]);
E.name = (type, mask) => { if (type === 'wall') return DIAG.has(mask) ? [...DIAG.keys()].indexOf(mask) < 4 ? 'Corner cut' : 'Diagonal wall' : NW.get(mask) || (E.doorOf(mask) ? 'Doorway and more' : 'Custom opening'); if (type === 'ramp') return ['', 'Half stairs', 'Half stairs', 'Full stairs', 'Corner stairs', 'Corner stairs', 'U stairs', 'U stairs'][mask] || ''; const n = [1, 2, 4, 8].filter(b => !(mask & b)).length, diag = mask === 6 || mask === 9; return type === 'floor' ? ['Full floor', 'Corner opening', diag ? 'Diagonal openings' : 'Half floor', 'Corner platform', ''][n] : ['Full roof', 'Lifted corner', diag ? 'Diagonal ridge' : 'Slanted roof', 'Lifted three corners', ''][n]; };
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
