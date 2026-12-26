// Box Fights on the screen: the barriers around the starting boxes, the arena that is put back for every round, sudden death, and the options of the host.
(() => {
const T = THREE, { clamp, CELL, WH } = DZ, A = X.audio, U = X.ui, ON = X.ON, EV = X.EV, now = () => performance.now() / 1000, el = X.el, $ = id => document.getElementById(id);

/* ================= barriers: four walls of light made of cells, which burn away upwards when the round begins ================= */
const VS = 'varying vec2 vU;varying float vY;void main(){vU=uv;vY=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', FS = `uniform vec3 col;uniform float t,go,near;varying vec2 vU;varying float vY;
float hex(vec2 p){p.x*=1.1547;p.y+=mod(floor(p.x),2.)*.5;p=abs(mod(p,1.)-.5);return abs(max(p.x*1.5+p.y,p.y*2.)-1.);}
void main(){vec2 p=vU*vec2(9.,7.);float h=smoothstep(.12,.0,hex(p)),e=smoothstep(.06,.0,min(min(vU.x,1.-vU.x),min(vU.y,1.-vU.y))),w=.5+.5*sin(vU.y*18.-t*3.),k=go*1.25-.1;
if(vU.y<k)discard;float burn=smoothstep(k+.14,k,vU.y)*step(.001,go);float a=.07+h*(.22+.2*w)+e*.55+burn*.9;gl_FragColor=vec4(col*(1.+burn*1.6+e*.4),a*near);}`;
const wallG = new T.PlaneGeometry(4.3, 3.6); wallG.translate(0, 1.8, 0);
const barrier = (g, col) => { const G = new T.Group(), M = new T.ShaderMaterial({ uniforms: { col: { value: X.lin(col).clone().multiplyScalar(1.25) }, t: { value: 0 }, go: { value: 0 }, near: { value: 1 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }); for (let i = 0; i < 4; i++) { const m = new T.Mesh(wallG, M), a = i * Math.PI / 2; m.rotation.y = a; m.position.set(Math.sin(a) * 2.15, 0, Math.cos(a) * 2.15); m.renderOrder = 6; G.add(m); } G.position.set(g.x, 0, g.z); G.M = M; return G; };
const raise = G => { drop(G); if (!G.map.gates) return; G.fences = G.map.gates.map(g => { const p = [...G.players.values()].find(q => q.alive && Math.abs((q.id === G.id ? G.me.x : q.a.x) - g.x) < 2 && Math.abs((q.id === G.id ? G.me.z : q.a.z) - g.z) < 2), f = barrier(g, p && p.team === G.team ? 0x4fb4ff : 0xff7a3c); X.scene.add(f); return f; }); G.fenceAt = 0; };
const drop = G => { for (const f of G.fences || []) { X.scene.remove(f); f.M.dispose(); } G.fences = null; };
const gates = (G, on) => { if (!G.map.gates) return; G.w.gates = on; if (on) G.raiseT = now() + .05; else if (G.fences && !G.fenceAt) { G.fenceAt = now(); A.play('barrier', null, .8); } };
ON.start.push((G, x) => { G.sudden = false; if (x.gates) gates(G, true); });
ON.step.push((G, dt) => { if (G.raiseT && now() > G.raiseT) { G.raiseT = 0; if (G.w.gates) raise(G); } if (!G.fences) return; const k = G.fenceAt ? (now() - G.fenceAt) / .7 : 0; if (k >= 1) return drop(G); for (const f of G.fences) { f.M.uniforms.t.value = now(); f.M.uniforms.go.value = clamp(k, 0, 1); } });
ON.drop.push(drop);
{ const { DEFS, lp, n, ex, sn } = A.kit, W = Math.PI * 2; DEFS.barrier = [1, () => { const a = lp(); let p = 0; return t => { p += W * (240 + 900 * t) / 26000; return sn(p) * ex(-t * 5) * .3 + sn(p * 1.5) * ex(-t * 7) * .16 + a(n(), .1 + t * .3) * Math.min(1, t * 12) * ex(-t * 4.5) * 1.1; }; }]; DEFS.sudden = [2.2, () => { const a = lp(); return t => { const u = t % .72, f = u < .36 ? 233 : 185; return (sn(W * f * t) * .3 + sn(W * f * 2 * t) * .12 + a(((f * t) % 1) * 2 - 1, .2) * .3) * Math.min(1, (u % .36) * 40) * Math.min(1, (2.15 - t) * 4); }; }]; A.reg('sfx', 'barrier', 'sudden'); }

/* ================= what the server says ================= */
EV.bs = (G, e) => { for (const q of DZ.boxPieces(G.map, e[1], e[2], e[3])) G.addPiece(['b', q.id, DZ.PIECES.indexOf(q.type), q.ix, q.iy, q.iz, q.ax, q.dir, DZ.MATS.indexOf(q.mat), q.hp, 0, q.team, q.mask, q.born], true); };
EV.wr = (G, e) => { const w = G.w, v = G.vw; for (const id of e[1]) { if (w.pieces.has(id)) continue; const o = G.map.pieces[id - 1], p = w.addPiece({ ...o, world: true, max: o.hp }, id); v.addPiece(p, true); } for (const i of e[2]) { w.standProp(i); if (!v.prop[i]) v.addProp(G.map.props[i], i); } for (const id of e[3]) { const p = w.pieces.get(id); if (p) { w.setDoor(p, 0); v.setDoor(p); } } for (const p of w.pieces.values()) if (p.world && p.hp < p.max) { p.hp = p.max; v.hurtPiece(p, false); } };
EV.sd = G => { G.sudden = true; U.big('Sudden death', 'The storm is closing in', 2.6, 'lose'); A.play('sudden', null, .8); };
const round0 = X.Game.prototype.roundEv; X.Game.prototype.roundEv = function (e) { round0.call(this, e); if (e[1] === 'count') { this.sudden = false; gates(this, true); } else if (e[1] === 'fight') gates(this, false); };
/* builds that belong to nobody can be edited by everybody */
const own0 = X.Game.prototype.own; X.Game.prototype.own = function (p) { return own0.call(this, p) || !!(p && p.piece && !p.world && p.type !== 'gab' && p.team === 0); };

/* the arena on the small map, as it stands at the start of a round */
ON.map.push((x, G, px, pz, W) => { const B = G.map.boxes; if (!B) return; const h = G.map.lim * CELL; x.strokeStyle = '#e8eef2'; x.lineWidth = 3; x.strokeRect(px(-h), pz(-h), px(h) - px(-h), pz(h) - pz(-h)); for (const g of G.map.gates) { x.fillStyle = ['#ff8a5a88', '#5ab8ff88', '#d8f04566', '#c08fff88'][g.side - 1]; x.fillRect(px(g.x - 2), pz(g.z - 2), px(4) - px(0), pz(4) - pz(0)); } x.lineWidth = 2; x.strokeStyle = 'rgba(12,20,28,.8)'; x.beginPath(); for (const s of B.S) if (s.type === 'wall' && !s.iy) { x.moveTo(px(s.ix * CELL), pz(s.iz * CELL)); x.lineTo(px((s.ix + (s.ax ? 0 : 1)) * CELL), pz((s.iz + (s.ax ? 1 : 0)) * CELL)); } x.stroke(); });

/* ================= the picture of an arena ================= */
const art0 = X.mapArt; X.mapArt = id => art0(id) && DZ.BOXART[id] ? `url(img/map-${DZ.BOXART[id]}.jpg)` : art0(id);
})();
