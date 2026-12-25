// Weather: it changes slowly during a match, the same for everyone. Thin rain with splashes, wet ground, lying snow, lightning far away, and roofs that keep all of it out.
(() => {
const T = THREE, { V, lin, rnd } = X, { clamp, mix, smooth, TAU } = DZ, GU = X.GU, A = X.audio, C = T.ShaderChunk;

/* ---- where the open sky is. One picture for the whole map, made from the finished buildings, and a small fresh one around the player that also knows about new builds ---- */
C.roughnessmap_pars_fragment += `
uniform float gWet,gSnow,gT;uniform sampler2D gRoof,gNear;uniform vec3 gRoofO,gNearO;
float gHash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float gNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x),mix(gHash(i+vec2(0,1)),gHash(i+1.),f.x),f.y);}
float gCover(vec2 w){vec2 q=(w-gNearO.xy)/gNearO.z;if(q.x>.02&&q.y>.02&&q.x<.98&&q.y<.98)return texture2D(gNear,q).r;q=(w-gRoofO.xy)/gRoofO.z;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.)return texture2D(gRoof,q).r;return -999.;}`;
C.clearcoat_normal_fragment_maps = `
#if defined( STANDARD )
 if(gWet+gSnow>.004){ vec3 gP=cameraPosition+(vec4(-vViewPosition,0.)*viewMatrix).xyz,gN=normalize((vec4(normal,0.)*viewMatrix).xyz);vec2 gj=vec2(gNoise(gP.xz*1.7),gNoise(gP.zx*1.9+9.))-.5;
  float gR=gCover(gP.xz+gj*.9),gO=smoothstep(gR-1.15,gR-.6,gP.y),gU=smoothstep(.25,.9,gN.y);
  if(gWet>.004){ float w=gWet*gO,pu=smoothstep(.52,.66,gNoise(gP.xz*.23)*.62+gNoise(gP.xz*.9+4.)*.38)*smoothstep(.93,.985,gN.y);
   diffuseColor.rgb*=mix(1.,.66,w*(.3+.7*gU));roughnessFactor=mix(roughnessFactor,max(.16,roughnessFactor*.42),w*(.35+.65*gU));
   #ifndef NOSNOW
   roughnessFactor=mix(roughnessFactor,.05,pu*w);vec2 rp=vec2(sin(gP.x*9.+gT*5.)+sin(gP.z*7.-gT*6.),cos(gP.z*8.+gT*5.5)+sin(gP.x*6.+gT*4.))*.012;normal=normalize(mix(normal,(viewMatrix*vec4(rp.x,1.,rp.y,0.)).xyz,pu*w*.9));
   #endif
  }
  #ifndef NOSNOW
  if(gSnow>.004){ float n1=gNoise(gP.xz*.16+3.),n2=gNoise(gP.xz*.7),n3=gNoise(gP.xz*3.1),hi=smoothstep(14.,46.,gP.y)*.4;
   float lie=n1*.5+n2*.32+n3*.18,k=smoothstep(.62-gSnow*.5-hi,.78-gSnow*.42-hi,lie+(gN.y-.86)*1.15)*smoothstep(.4,.66,gN.y)*gO;
   vec3 sc=mix(vec3(.62,.72,.86),vec3(.88,.92,.98),clamp(.35+n2*.5+n3*.3,0.,1.));diffuseColor.rgb=mix(diffuseColor.rgb,sc,k*.96);roughnessFactor=mix(roughnessFactor,.78-.3*step(.985,gHash(floor(gP.xz*34.))),k); }
  #endif
 }
#endif
` + C.clearcoat_normal_fragment_maps;

const topAt = (w, x, z, h0) => { let h = h0 === undefined ? w.terrain(x, z) : h0; for (const s of w.near(x - .1, z - .1, x + .1, z + .1)) { if (s.ref.prop && DZ.PROPS[s.ref.k].tree) continue; const y = s.t ? w.slope(s, x, z) : x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1 ? s.y1 : null; if (y !== null && y > h) h = y; } return h; };
const tex = (d, S) => { const t = new T.DataTexture(d, S, S, T.RedFormat, T.FloatType); t.internalFormat = 'R32F'; t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; };
/* the whole map at one metre a point. Solids are drawn into it one after the other, so it takes a moment and not seconds */
const roofs = v => { const m = v.map, S = Math.min(1536, Math.ceil(m.size)), st = m.size / S, h = m.size / 2, d = new Float32Array(S * S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) d[j * S + i] = m.at((i + .5) * st - h, (j + .5) * st - h); const seen = new Set(); for (const l of v.w.cells.values()) for (const s of l) { if (seen.has(s)) continue; seen.add(s); if (s.ref.prop && DZ.PROPS[s.ref.k].tree) continue; const a = Math.max(0, Math.ceil((s.x0 + h) / st - .5)), b = Math.min(S - 1, Math.floor((s.x1 + h) / st - .5)), c = Math.max(0, Math.ceil((s.z0 + h) / st - .5)), e = Math.min(S - 1, Math.floor((s.z1 + h) / st - .5)); for (let j = c; j <= e; j++) for (let i = a; i <= b; i++) { const y = s.t ? v.w.slope(s, (i + .5) * st - h, (j + .5) * st - h) : s.y1; if (y !== null && y > d[j * S + i]) d[j * S + i] = y; } } return { S, d, tex: tex(d, S), at: (x, z) => { const i = Math.floor((x + h) / st), j = Math.floor((z + h) / st); return i < 0 || j < 0 || i >= S || j >= S ? -999 : d[j * S + i]; } }; };

/* ---- things in the air: they wrap around the camera, and are hidden under a roof ---- */
const KIND = { rain: { n: 1100, box: [30, 17], v: [1.3, -24, .7], size: 0, col: 0xc6d8e8, op: .2, len: .62 }, snow: { n: 1700, box: [36, 20], v: [.8, -1.7, .5], size: .062, col: 0xffffff, op: .85, sway: .7 }, dust: { n: 900, box: [44, 14], v: [9, -.4, 3], size: .5, col: 0xe2b880, op: .16, sway: .5 }, petal: { n: 160, box: [40, 14], v: [.8, -.7, .5], size: .1, col: 0xff9cc4, op: .9, sway: 1.1 }, mote: { n: 170, box: [30, 10], v: [.3, .05, .2], size: .035, col: 0xfff0c0, op: .55, sway: .8 }, glint: { n: 260, box: [32, 12], v: [.5, -.4, .3], size: .035, col: 0xffffff, op: .8, sway: .8 }, spark: { n: 140, box: [30, 12], v: [.2, .5, .1], size: .05, col: 0x7fd8ff, op: .7, sway: .9 } };
const OCC = 'uniform sampler2D gRoof,gNear;uniform vec3 gRoofO,gNearO;float cover(vec2 w){vec2 q=(w-gNearO.xy)/gNearO.z;if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.)return texture2D(gNear,q).r;q=(w-gRoofO.xy)/gRoofO.z;return q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.?texture2D(gRoof,q).r:-999.;}', occU = () => ({ gRoof: GU.gRoof, gRoofO: GU.gRoofO, gNear: GU.gNear, gNearO: GU.gNearO });
function falling(kind) { const K = KIND[kind], line = !K.size, n = K.n, P = [], O = []; for (let i = 0; i < n; i++) { const p = [rnd(K.box[0]), rnd(K.box[1]), rnd(K.box[0])], o = (i + .5) / n; if (line) { P.push(...p, ...p); O.push(o, 0, o, 1); } else { P.push(...p); O.push(o, 0); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('o', new T.Float32BufferAttribute(O, 2));
  const U = { ...occU(), uT: X.uT, amt: { value: 0 }, cam: { value: V() }, box: { value: V(K.box[0], K.box[1], K.box[0]) }, vel: { value: V(...K.v) }, col: { value: lin(K.col) }, op: { value: K.op }, sw: { value: K.sway || 0 }, sz: { value: K.size * innerHeight }, len: { value: K.len || 0 }, map: { value: X.glowT } };
  const mt = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: `attribute vec2 o;uniform float uT,sw,sz,len,amt;uniform vec3 cam,box,vel;${OCC}varying float a;
void main(){float q0=fract(o.x*97.13),k=.8+.4*q0;vec3 p=position+vel*uT*k;p.x+=sin(uT*1.3+q0*40.)*sw;p.z+=cos(uT*1.1+q0*55.)*sw;vec3 lo=cam-vec3(box.x*.5,box.y*.42,box.z*.5);p=lo+mod(p-lo,box);
if(len>0.)p-=normalize(vel)*len*o.y*k;float h=cover(p.xz);a=p.y<h||o.x>amt?0.:1.;vec3 e=abs(p-cam)/(box*.5);a*=1.-smoothstep(.55,1.,max(e.x,e.z));vec4 mv=viewMatrix*vec4(p,1.);a*=smoothstep(${line ? '1.6,5.5' : '.35,1.4'},-mv.z)*(len>0.?1.-.75*o.y:1.);gl_Position=projectionMatrix*mv;gl_PointSize=max(1.,sz*projectionMatrix[1][1]/-mv.z*(.6+.8*q0));if(a<.01)gl_Position=vec4(2.,2.,2.,1.);}`,
    fragmentShader: `uniform vec3 col;uniform float op;uniform sampler2D map;varying float a;void main(){float k=${line ? '1.' : 'texture2D(map,gl_PointCoord).a'};gl_FragColor=vec4(col,op*a*k);
#include <encodings_fragment>
}` }); const o = line ? new T.LineSegments(g, mt) : new T.Points(g, mt); o.frustumCulled = false; o.renderOrder = 4; X.scene.add(o); return { o, U, kind }; }
/* small rings where drops land: on the ground, on roofs, on cars. Each one picks a new place every time it is over */
function splashes() { const n = 260, g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); const O = new Float32Array(n); for (let i = 0; i < n; i++) O[i] = (i + .5) / n; g.setAttribute('o', new T.InstancedBufferAttribute(O, 1)); g.instanceCount = n; const U = { ...occU(), uT: X.uT, amt: { value: 0 }, cam: { value: V() } };
  const mt = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: `attribute float o;uniform float uT,amt;uniform vec3 cam;${OCC}varying vec2 u;varying float a;float h(float x){return fract(sin(x*127.1)*43758.55);}
void main(){float t=uT*2.6+o*17.,c=floor(t),f=fract(t);vec2 w=cam.xz+(vec2(h(o*31.+c*1.7),h(o*57.+c*2.3))-.5)*26.;float y=cover(w);u=position.xy*2.;a=(1.-f)*(o>amt?0.:1.)*(y<-900.?0.:1.);float r=.05+f*.17;vec3 p=vec3(w.x+position.x*r*2.,y+.035,w.y+position.y*r*2.);vec4 mv=viewMatrix*vec4(p,1.);a*=1.-smoothstep(9.,13.,length(w-cam.xz));gl_Position=a<.01?vec4(2.,2.,2.,1.):projectionMatrix*mv;}`,
    fragmentShader: `varying vec2 u;varying float a;void main(){float d=length(u),k=smoothstep(1.,.82,d)*smoothstep(.5,.8,d)+.5*smoothstep(.22,0.,d);gl_FragColor=vec4(vec3(.86,.93,1.),k*a*.42);}` }); const o = new T.Mesh(g, mt); o.frustumCulled = false; o.renderOrder = 4; X.scene.add(o); return { o, U, kind: 'splash' }; }

/* ---- the storm: a turning wall of cloud, dense near the ground where it meets the earth in a bright line, thinning out above, with light flickering inside ---- */
X.stormWall = () => { const g = new T.CylinderGeometry(1, 1, 150, 96, 6, true); g.translate(0, 62, 0); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uT: X.uT, r: { value: 100 }, op: { value: 1 }, fl: { value: 0 }, fa: { value: 0 }, dep: { value: null } }, vertexShader: 'varying vec3 p;varying vec3 w;void main(){p=position;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: `varying vec3 p,w;uniform float uT,r,op,fl,fa;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p,float c){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float x0=mod(i.x,c),x1=mod(i.x+1.,c);return mix(mix(h(vec2(x0,i.y)),h(vec2(x1,i.y)),f.x),mix(h(vec2(x0,i.y+1.)),h(vec2(x1,i.y+1.)),f.x),f.y);}
void main(){float a=atan(p.z,p.x)/6.2831853+.5,c=max(8.,floor(r*.12)),y=w.y;vec2 q=vec2(a*c,y*.03);float t=uT*.05;
 float s=n(q+vec2(t*2.,-t),c)*.55+n(q*vec2(2.,2.)+vec2(-t*3.,-t*2.4+3.),c*2.)*.3+n(q*vec2(5.,3.5)+vec2(t*5.,-t*5.),c*5.)*.15,st=n(vec2(a*c*7.,y*.012-uT*.35),c*7.);
 vec3 lo=vec3(.035,.012,.16),hi=vec3(.2,.085,.52),e=mix(lo,hi,smoothstep(.3,.75,s))+vec3(.03,.015,.07)*st;
 float da=abs(fract(a-fa/6.2831853+.5)-.5)*c*.35,l=fl*exp(-da*da*2.)*(.5+.5*s)*smoothstep(110.,20.,y);e+=vec3(.7,.62,1.)*l;
 float base=exp(-max(y-1.,0.)*.055);float al=(.42+.34*smoothstep(.32,.7,s)+.1*st)*mix(.55,1.,base)*smoothstep(135.,60.,y);e+=vec3(.5,.16,1.)*base*.16;
 float d=distance(w,cameraPosition);al*=smoothstep(.4,5.,d);gl_FragColor=vec4(e,clamp(al*op+l*.35,0.,.86));
 #include <encodings_fragment>
}` }); const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 5; o.visible = false; return o; };

/* ---- a flash behind the horizon ---- */
let boltM = null; const farBolt = (cam, look) => { const a = rnd(TAU), d = 420, g = new T.BufferGeometry(), P = []; let x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d, y = 190; const tx = -Math.sin(a), tz = Math.cos(a), pts = [[x, y, z]]; while (y > 6) { const q = rnd(-13, 13); x += tx * q; z += tz * q; y -= rnd(9, 21); pts.push([x, y, z]); } for (let i = 1; i < pts.length; i++) { const [p, r] = [pts[i - 1], pts[i]], w = 1.1 - i / pts.length * .7; P.push(p[0] - tx * w, p[1], p[2] - tz * w, p[0] + tx * w, p[1], p[2] + tz * w, r[0] + tx * w, r[1], r[2] + tz * w, p[0] - tx * w, p[1], p[2] - tz * w, r[0] + tx * w, r[1], r[2] + tz * w, r[0] - tx * w, r[1], r[2] - tz * w); } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); boltM = boltM || new T.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, toneMapped: false }); const m = new T.Mesh(g, boltM); m.frustumCulled = false; return m; };

/* ---- on and off with the view ---- */
X.weatherOn = v => { const L = v.live, m = v.map; L.roof = roofs(v); GU.gRoof.value = L.roof.tex; GU.gRoofO.value.set(-m.size / 2, -m.size / 2, m.size); const S = 40, d = new Float32Array(S * S).fill(-999); L.occ = { S, d, i: 0, cx: 1e9, cz: 1e9, tex: tex(d, S) }; GU.gNear.value = L.occ.tex; GU.gNearO.value.set(1e6, 1e6, S);
  L.air = {}; L.rain = L.snow = L.dust = 0; L.wet = X.wx === 'rain' ? 1 : 0; L.lie = X.fest && !m.flat ? .55 : 0; L.bolt = 0; L.thunder = rnd(12, 30); const bits = m.id === 'city' ? 'petal' : m.id === 'hero' ? 'spark' : m.look === 'snow' || X.fest ? 'glint' : ['temperate', 'desert'].includes(m.look) ? 'mote' : null; if (bits) (L.air.bits = falling(bits)).U.amt.value = 1; X.stepWeather(v, 0, X.cam.position, true); };
X.weatherOff = v => { const L = v.live; for (const k in L.air) { const f = L.air[k]; X.scene.remove(f.o); f.o.geometry.dispose(); f.o.material.dispose(); } if (L.boltO) { X.scene.remove(L.boltO); L.boltO.geometry.dispose(); } L.occ.tex.dispose(); L.roof.tex.dispose(); GU.gRoof.value = GU.gNear.value = null; GU.gWet.value = GU.gSnow.value = 0; X.sun.intensity = X.sunI; };
X.underRoof = v => { const L = v.live, c = X.cam.position; return !!(L && L.occ && L.roofHere > c.y + .4); };
/* called every frame. The two kinds of weather and how far one has turned into the other come from the match, see DZ.weatherAt */
X.stepWeather = (v, dt, cam, first) => { const L = v.live, w = v.weather || { a: X.wx, b: X.wx, k: 1 }, on = k => (w.a === k ? 1 - w.k : 0) + (w.b === k ? w.k : 0), fx = X.view.fx ?? 1; L.rain = on('rain'); L.snow = on('snow'); L.dust = on('dust'); L.wx = w.k < .5 ? w.a : w.b;
  if (!first && (w.a !== L.wa || w.b !== L.wb || Math.abs(w.k - (L.wk ?? -1)) > .004)) { X.blendSky(w.a, w.b, smooth(0, 1, w.k)); if (w.a !== L.wa || w.b !== L.wb) L.refl = w.k; else if (w.k - (L.refl || 0) > .34 || (w.k >= 1 && L.refl < 1)) { L.refl = w.k; X.reflectSky(); } L.wa = w.a; L.wb = w.b; L.wk = w.k; X.fogTo(X.view.dist * (cam.y > 60 ? 1.5 : 1)); }
  /* the ground needs a while to get wet, and longer to dry */ L.wet += ((L.rain > .3 ? L.rain : 0) - L.wet) * (1 - Math.exp(-dt * (L.rain > .3 ? .14 : .035))); if (first && L.rain > .5) L.wet = 1; const deep = X.fest && !v.map.flat ? .47 : 0; L.lie += (deep + L.snow * (v.map.look === 'snow' ? .25 : .38) - L.lie) * (first ? 1 : 1 - Math.exp(-dt * .05)); GU.gWet.value = L.wet < .01 ? 0 : L.wet; GU.gSnow.value = L.lie < .01 ? 0 : L.lie;
  for (const k of ['rain', 'snow', 'dust']) { let f = L.air[k]; if (L[k] > .01 && fx > 0 && !f) f = L.air[k] = falling(k); if (f) { f.U.amt.value = L[k] * fx; f.o.visible = L[k] > .01 && fx > 0; } } if (L.rain > .05 && fx > 0 && !L.air.splash) L.air.splash = splashes(); if (L.air.splash) { L.air.splash.U.amt.value = L.rain * fx; L.air.splash.o.visible = L.rain > .05 && fx > 0; } if (L.air.bits) L.air.bits.o.visible = fx > 0 && L.rain < .3;
  for (const k in L.air) L.air[k].U.cam.value.copy(cam);
  /* the small roof picture follows the camera and is renewed bit by bit */ const oc = L.occ, S = oc.S, x0 = Math.round(cam.x - S / 2), z0 = Math.round(cam.z - S / 2); if (Math.abs(x0 - oc.cx) > 5 || Math.abs(z0 - oc.cz) > 5) { oc.cx = x0; oc.cz = z0; oc.i = 0; oc.busy = true; oc.next = new Float32Array(S * S); } if (L.rain + L.snow + L.wet + L.lie > .01 || oc.busy) { if (oc.busy) { for (let n = 0; n < 130 && oc.i < S * S; n++, oc.i++) oc.next[oc.i] = topAt(v.w, oc.cx + oc.i % S + .5, oc.cz + (oc.i / S | 0) + .5); if (oc.i >= S * S) { oc.busy = false; oc.d.set(oc.next); oc.tex.needsUpdate = true; GU.gNearO.value.set(oc.cx, oc.cz, S); } } else if ((oc.re = (oc.re || 0) + dt) > 1.2) { oc.re = 0; oc.i = 0; oc.busy = true; oc.next = new Float32Array(S * S); } }
  { const i = Math.floor(cam.x - GU.gNearO.value.x), j = Math.floor(cam.z - GU.gNearO.value.y); L.roofHere = i >= 0 && j >= 0 && i < S && j < S ? oc.d[j * S + i] : -999; L.under = L.roofHere > cam.y + .4; }
  /* lightning, far off, now and then */ if (L.rain > .6 || v.inStorm) { L.thunder -= dt; if (L.thunder < 0) { L.thunder = rnd(16, 42); L.bolt = .55; if (L.boltO) { X.scene.remove(L.boltO); L.boltO.geometry.dispose(); } X.scene.add(L.boltO = farBolt(cam)); setTimeout(() => A.play('thunder', null, .5), 1300 + rnd(1400)); } } if (L.bolt > 0) { L.bolt -= dt; const f = L.bolt > 0 ? (Math.sin(L.bolt * 46) > -.1 ? L.bolt / .55 : .15) : 0; X.sun.intensity = X.sunI * (1 + f * .9); if (L.boltO) { L.boltO.visible = f > 0; boltM.opacity = f; } } };
})();
