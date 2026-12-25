// Climbing: grabbing a ledge and pulling up, vaulting over low things, and going through windows.
// The server and the player's own browser run exactly this code, so a climb starts at once and still cannot be faked: a browser only says "I want to climb".
(function (G) {
const DZ = G.DZ, { clamp, mix, CELL, WH } = DZ, R = DZ.RADIUS;
const C = DZ.CLIMB = { reach: 2.08, low: .56, dist: .62, stand: 1.88, tuck: .98, rest: .3, vaultH: 1.42, vaultD: 1.5 };
const ease = t => t * t * (3 - 2 * t);
/* does an upright body at x,y,z touch anything solid? up: how much of a step is forgiven */
const touches = (w, x, y, z, r, H, up = .07) => { for (const s of w.near(x - r, z - r, x + r, z + r)) { if (s.t) { const h = w.slope(s, x, z); if (h !== null && h > y + .5 && h - .16 < y + H) return s; continue; } if (s.y1 <= y + up || s.y0 >= y + H) continue; const dx = x - clamp(x, s.x0, s.x1), dz = z - clamp(z, s.z0, s.z1); if (dx * dx + dz * dz < r * r - 1e-6) return s; } return w.terrain(x, z) > y + H * .5 ? { land: 1 } : null; };
DZ.touches = touches;
/* the tops of everything solid at one spot, from low to high */
const topsAt = (w, x, z, lo, hi) => { const out = []; for (const s of w.near(x - .04, z - .04, x + .04, z + .04)) { const y = s.t ? w.slope(s, x, z) : s.y1; if (y === null) continue; const T = s.t ? y + .06 : y; if (T >= lo && T <= hi) out.push([T, s]); } return out.sort((a, b) => a[0] - b[0]); };
const roof = (w, x, z, T, r = .3) => w.roofAt(x, z, T + .05, T + 2.2, r);

/* Looks for something to climb straight ahead. Answers with the whole way (start, ledge, end), or null.
   want.climb: ledges and windows, want.vault: low things that can be jumped over at a run */
DZ.findClimb = (w, p, fx, fz, want) => { const y = p.y, v = Math.hypot(p.vx, p.vz), near = R + C.dist + .2, far_ = want.vault && v > 5 ? R + .45 + v * .11 : 0; let hit = null; for (const h of [.08, .4, .8, 1.2, 1.62, 1.95]) { const c = w.cast(p.x, y + h, p.z, fx, 0, fz, Math.max(near, far_) + .05); if (c.s && (!hit || c.t < hit.t - .02)) hit = c; } if (!hit || hit.t > Math.max(near, far_)) return null;
  const at = d => [p.x + fx * d, p.z + fz * d], face = hit.t, [qx, qz] = at(face + .09);
  for (const [T, s] of topsAt(w, qx, qz, y + .04, y + C.reach)) { const up = T - y, r0 = roof(w, qx, qz, T, .12), gap = r0 - T; if (gap < C.tuck) continue; /* too low to fit through: a closed wall, or a slit */
    /* how deep is it, and what is behind it */
    let deep = .1; while (deep < C.vaultD + .1) { const [ax, az] = at(face + deep); if (!topsAt(w, ax, az, T - .16, T + .1).length) break; deep += .1; }
    const kind = want.vault && up <= C.vaultH && deep <= C.vaultD && v > 4.2 ? 2 : want.climb ? gap < C.stand || (deep < .5 && w.floorAt(...at(face + deep + .5), T + .1, .1, .2) < T - .5 && sideways(w, s, T)) ? 3 : 1 : 0; if (!kind || (kind < 3 && up < C.low) || (kind !== 2 && face > near)) continue;
    if (kind === 3) deep = Math.min(deep, .5); /* a cupboard behind the window: end on top of it */ const H = kind === 1 ? 1.25 : C.tuck - .06; let end = null; if (kind === 1) { for (const d of [.46, .32, .18, deep / 2]) { const [ex, ez] = at(face + d), g = w.floorAt(ex, ez, T + .1, .2, .3); if (g < T - .14 || g > T + .32 || touches(w, ex, g, ez, .3, 1.84)) continue; end = [ex, g, ez]; break; } }
    else { const far = face + deep + R + .08, [ex, ez] = at(far), g = Math.max(w.floorAt(ex, ez, T + .1, .2, .3), w.water !== null ? w.water - 1 : -99); if (g <= T + .3 && !touches(w, ex, Math.max(g, T - .5), ez, .3, H)) end = [ex, Math.max(g, T - (kind === 2 ? .16 : .12)), ez]; if (kind === 2 && g > T - .35) end = null; }
    if (!end) continue; const [hx, hz] = at(Math.max(.02, face - R - .03)), all = face + deep + R + .08, d0 = clamp((face - .3) / all, .04, .7), kt = Math.max(d0, .36), way = { kind, kt, d0, dur: kind === 2 ? clamp(Math.max(all / Math.max(5.5, v), Math.max(.1, up) * .17 / kt), .24, .56) : .3 + .135 * up + (kind === 3 ? .07 : 0), a: [p.x, y, p.z], h: [hx, T, hz], b: end, fx, fz, v, yb: y };
    let free = true; for (let i = 1; i <= 12 && free; i++) { const q = along(way, i / 12); if (touches(w, q[0], q[1], q[2], .27, H, i < 9 || kind !== 1 ? .1 : .16)) free = false; } if (free) return way; } return null; };
/* is there wall beside this spot at the same height, so that it is a window and not the top of a wall? */
const sideways = (w, s, T) => { if (!s || s.t || !s.ref || s.ref.type !== 'wall') return false; for (const q of s.ref.sol) if (q.y0 >= T + .5) return true; return false; };
/* where the feet are at part k (0..1) of a climb. First to the wall and up along it, then over the edge. A vault is one flat arc */
const along = (c, k) => { const { a, h, b } = c, T = h[1]; if (c.kind === 2) { const top = T + .04, t = c.kt, u = k < t ? k / t : 1, e = 1 - (1 - t) * .34, d = k > e ? (k - e) / (1 - e) : 0; h_ = k < t ? c.d0 * u : c.d0 + (1 - c.d0) * (k - t) / (1 - t); return [mix(a[0], b[0], h_), mix(mix(a[1], top, Math.sin(u * Math.PI / 2)), b[1], d * d), mix(a[2], b[2], h_)]; }
  const s = c.kind === 3 ? .56 : .66; if (k < s) { const u = k / s, near = ease(Math.min(1, u * 2.6)); return [mix(a[0], h[0], near), mix(a[1], T + .03, u < .22 ? .1 * (u / .22) : .1 + .9 * ease((u - .22) / .78)), mix(a[2], h[2], near)]; }
  const u = (k - s) / (1 - s), e = ease(u); return [mix(h[0], b[0], e), c.kind === 3 ? mix(T + .03, b[1], u * u) : mix(T + .03, b[1], e), mix(h[2], b[2], e)]; };
DZ.climbAt = along;

/* begin, if there is something to climb. want.press: only a jump just pressed counts, and so on: that is decided by the player's settings, see BTN.MANT */
DZ.tryClimb = (p, w, want) => { if (p.kn || p.swim || p.mcd > 0 || (p.mair && !p.ground && !(want.vault && p.ground))) return false; const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), c = DZ.findClimb(w, p, fx, fz, want); if (!c) return false; p.climb = c; p.man = 1e-4; p.vx = p.vz = p.vy = 0; p.slide = 0; p.ground = false; p.cr = false; p.mair = true; p.mantled = c.kind; return true; };
/* one step of a climb. Every step is checked again: a wall that was edited, broken or built in the meantime ends it */
DZ.stepClimb = (p, w, dt) => { const c = p.climb; if (!c) { p.man = 0; return; } const H = c.kind === 1 ? 1.25 : C.tuck - .06, k0 = p.man / c.dur, k = Math.min(1, (p.man + dt) / c.dur), stop = () => { p.man = 0; p.climb = null; p.mcd = C.rest; p.vx = -c.fx * 1.2; p.vz = -c.fz * 1.2; p.vy = 0; p.ground = false; p.mfail = true; };
  if (k < .6 && c.kind !== 2) { const [x, z] = [c.h[0] + c.fx * (R + .12), c.h[2] + c.fz * (R + .12)]; if (!topsAt(w, x, z, c.h[1] - .1, c.h[1] + .1).length) return stop(); /* the ledge is gone */ if (roof(w, x, z, c.h[1], .12) - c.h[1] < (c.kind === 1 ? C.tuck : C.tuck)) return stop(); }
  const q = along(c, k); if (touches(w, q[0], q[1], q[2], .26, H, .17)) return stop(); p.x = q[0]; p.y = q[1]; p.z = q[2]; p.man += dt;
  if (k >= 1) { p.man = 0; p.climb = null; p.mcd = .12; const g = w.floorAt(p.x, p.z, p.y + .02, .28, .16), v = c.kind === 2 ? Math.max(5, c.v * .96) : Math.min(7, Math.max(c.kind === 3 ? 3.4 : 2.6, c.v * .8)); p.vx = c.fx * v; p.vz = c.fz * v; if (p.y - g < .13) { p.y = g; p.ground = true; p.vy = 0; p.mair = false; p.land = Math.max(p.land, 2.4); } else { p.ground = false; p.vy = c.kind === 2 ? -2.4 : -.5; } if (w.roofAt(p.x, p.z, p.y + .9, p.y + 1.9) < p.y + 1.86) p.cr = true; } };
/* a climb as numbers, for the messages between server and browser */
const r3 = v => Math.round(v * 1000) / 1000; DZ.packClimb = p => p.man > 0 && p.climb ? [r3(p.man), p.climb.kind, r3(p.climb.dur), ...p.climb.a.map(r3), ...p.climb.h.map(r3), ...p.climb.b.map(r3), Math.round(p.climb.fx * 1e5) / 1e5, Math.round(p.climb.fz * 1e5) / 1e5, r3(p.climb.v), r3(p.climb.kt), r3(p.climb.d0)] : 0;
DZ.unpackClimb = (p, m) => { if (!m) { p.man = 0; p.climb = null; return; } p.man = m[0]; p.climb = { kind: m[1], dur: m[2], a: [m[3], m[4], m[5]], h: [m[6], m[7], m[8]], b: [m[9], m[10], m[11]], fx: m[12], fz: m[13], v: m[14], kt: m[15], d0: m[16] }; };
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
