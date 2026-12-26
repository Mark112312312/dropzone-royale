// Falling, gliding and touching down. The server and the player's own browser run exactly this code.
// Everything here works with accelerations: nothing changes speed or direction from one moment to the next.
(function (G) {
const DZ = G.DZ, { clamp, mix } = DZ, B = DZ.BTN;
/* metres and seconds. free: falling speed looking ahead and looking straight down. glide: the same under the glider */
const K = DZ.SKY = { g: 17, free: [27, 52], glide: [8.6, 13.4], side: [17.5, 11], gside: [15.5, 20], turn: 15, gturn: 13, drag: 3.2, gdrag: 1.7, brake: 36, auto: 32, swap: .45, door: 3.5 };
/* how high above the ground under the player the glider opens by itself: the faster the fall, the sooner, so there is always room to slow down */
DZ.openAt = vy => { const v = Math.max(-vy, K.glide[0]); return K.auto + (v * v - K.glide[0] ** 2) / (2 * K.brake); };
/* what is under a falling player: ground, water, a roof, a platform somebody built. Looked for under the whole body, not only its middle */
DZ.underSky = (w, p) => { let g = Math.max(w.floorAt(p.x, p.z, p.y), w.water ?? -99); return g; };
DZ.stepSky = (p, c, w, dt, wx, wz, b) => { const btn = c.btn, g = DZ.underSky(w, p), high = p.y - g, lim = DZ.openAt(p.vy), jump = !!(btn & B.JUMP); p.stun = Math.max(0, p.stun - dt);
  /* the jump button opens and closes the glider, but it can no longer be closed near the ground, and not over and over */
  if (jump && !p.jh && p.stun <= 0 && !(p.st === 3 && high < lim + 4)) { p.st = p.st === 3 ? 2 : 3; p.stun = K.swap; } p.jh = jump; if (high < lim && p.vy < 1) p.st = 3; /* on the way up from a Launch Pad it stays folded */
  const open = p.st === 3, dive = DZ.diveOf(p.pitch), S = open ? K.gside : K.side, T = open ? K.glide : K.free, top = mix(S[0], S[1], dive), fall = mix(T[0], T[1], dive);
  /* sideways: steering pulls the speed towards where the player wants to go. Letting go keeps most of it, the air takes the rest slowly */
  const on = Math.hypot(wx, wz) > .05, tx = wx * top, tz = wz * top, dx = tx - p.vx, dz = tz - p.vz, d = Math.hypot(dx, dz), pull = (on ? (open ? K.gturn : K.turn) * mix(.45, 1, clamp(d / 9, 0, 1)) : open ? K.gdrag : K.drag) * dt; if (d <= pull) { p.vx = tx; p.vz = tz; } else { p.vx += dx / d * pull; p.vz += dz / d * pull; }
  /* down: gravity against the air. In free fall the pull fades out towards the top speed; the glider brakes hard at first and then settles */
  const v = -p.vy; if (open) { const over = v - fall; p.vy += (over > 0 ? Math.min(K.brake, over * 5 + 2) : -Math.min(K.g, -over * 3 + 1)) * dt; if (Math.abs(-p.vy - fall) < .06) p.vy = -fall; } else { const u = v / fall; p.vy -= K.g * clamp(1 - u * Math.abs(u), -2.2, 1.4) * dt; }
  p.x = clamp(p.x + p.vx * dt, -b, b); p.z = clamp(p.z + p.vz * dt, -b, b); const X = p.x, Z = p.z; DZ.collide(p, w, 1.85); if (Math.hypot(p.x - X, p.z - Z) > .004) { /* sliding along a wall takes the speed into it away */ const nx = p.x - X, nz = p.z - Z, l = Math.hypot(nx, nz), into = (p.vx * nx + p.vz * nz) / l; if (into < 0) { p.vx -= nx / l * into; p.vz -= nz / l * into; } }
  const f = w.floorAt(p.x, p.z, p.y), ny = p.y + p.vy * dt; if (p.vy > 0) { /* thrown up by a pad or a rift: a ceiling stops it */ const r = w.roofAt(p.x, p.z, p.y + 1.2, ny + 1.85); if (r < ny + 1.85) { p.vy = 0; p.y = Math.max(p.y, r - 1.86); return; } }
  if (ny <= f) return DZ.touchDown(p, f, on, wx, wz); if (w.water !== null && ny < w.water - 1) { p.y = w.water - 1.1; p.vy = 0; p.vx *= .5; p.vz *= .5; p.st = 0; p.land = 1; p.stun = 0; p.jh = true; return; } p.y = ny; };
/* the ground: the glider folds, and in the same moment the legs carry the rest of the speed. Never any damage */
DZ.touchDown = (p, f, on, wx, wz) => { const v = Math.hypot(p.vx, p.vz), k = v > 7.5 ? 7.5 / v : 1; p.vx *= k; p.vz *= k; p.y = f; p.vy = 0; p.st = 0; p.ground = true; p.land = 1; p.stun = 0; p.slide = 0; p.mair = false; p.jh = true; p.coy = 0; };
/* how far a glide reaches from here, for the map and for computer players: [seconds, metres] */
DZ.reachOf = (h, open) => { const a = DZ.openAt(-K.free[0]), F = Math.max(0, h - a), t = open ? h / K.glide[0] : F / K.free[0] + 1.2 + Math.min(h, a) / K.glide[0]; return [t, open ? t * K.gside[0] : F / K.free[0] * K.side[0] + Math.min(h, a) / K.glide[0] * K.gside[0]]; };
if (typeof module !== 'undefined') module.exports = DZ;
})(typeof globalThis !== 'undefined' ? globalThis : self);
