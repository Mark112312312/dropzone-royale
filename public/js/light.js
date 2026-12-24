// Sunlight and air: two layers of shadow (sharp near the player, wide for the distance), and fog that takes on the colour of the sun.
(() => {
const T = THREE, { V, sun, scene } = X, C = T.ShaderChunk;

/* ---- shadows. The second light gives no light of its own. It only carries the wide shadow picture that the shader falls back to outside the sharp one ---- */
const wide = X.sunFar = new T.DirectionalLight(0x000000, 0); wide.shadow.bias = -.0011; wide.shadow.normalBias = .28; wide.shadow.autoUpdate = false; wide.castShadow = true; Object.assign(wide.shadow.camera, { near: 1, far: 700 }); scene.add(wide, wide.target); scene.traverse(o => { if (o.isLight) o.layers.enable(1); }); X.cam.layers.enable(1);
{ const a = C.lights_fragment_begin, i = a.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = a.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )'); if (i < 0 || j < 0) throw new Error('light shader has changed');
  C.lights_fragment_begin = a.slice(0, i) + `#if ( NUM_DIR_LIGHTS > 1 ) && defined( RE_Direct ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 2
	{ DirectionalLight directionalLight = directionalLights[ 0 ]; getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );
	if ( receiveShadow && directLight.visible ) { vec2 sE = abs( vDirectionalShadowCoord[ 0 ].xy / vDirectionalShadowCoord[ 0 ].w - .5 ) * 2.; float sK = smoothstep( .84, .97, max( sE.x, sE.y ) ), sA = 1., sB = 1.;
		if ( sK < 1. ) sA = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowBias, directionalLightShadows[ 0 ].shadowRadius, vDirectionalShadowCoord[ 0 ] );
		if ( sK > 0. ) sB = getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] );
		directLight.color *= mix( sA, sB, sK ); }
	RE_Direct( directLight, geometry, material, reflectedLight ); }
#else
` + a.slice(i, j) + '#endif\n' + a.slice(j); }
/* things far away only go into the wide picture */
const FAR = X.farCast = new Set(), hook = (l, on) => { const s = l.shadow, f = s.updateMatrices; s.updateMatrices = function (...a) { for (const m of FAR) m.castShadow = on; return f.apply(this, a); }; }; hook(sun, false); hook(wide, true);
const SIZE = { 1: [30, 1024, 90, 1024], 2: [34, 2048, 150, 2048], 3: [40, 4096, 230, 4096] }, box = (l, r, n) => { const s = l.shadow, c = s.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); if (s.mapSize.x !== n || !s.map) { s.mapSize.set(n, n); if (s.map) { s.map.dispose(); s.map = null; } } };
let q = 2, last = V(1e9, 0, 0), age = 0; X.setShadows = k => { q = k; sun.castShadow = k > 0; wide.visible = wide.castShadow = k > 0; if (k) { const [a, n, b, m] = SIZE[k]; box(sun, a, n); box(wide, b, m); } last.set(1e9, 0, 0); };
/* follow a point. The light moves in steps of one shadow pixel, so shadow edges do not crawl when the player walks */
const R = V(), U = V(), D = V(), P = V(); const put = (l, x, y, z, half, n, far) => { D.copy(X.SUN).normalize(); R.set(0, 1, 0).cross(D).normalize(); U.copy(D).cross(R); const px = 2 * half / n, a = Math.round((x * R.x + y * R.y + z * R.z) / px) * px, b = Math.round((x * U.x + y * U.y + z * U.z) / px) * px, c = x * D.x + y * D.y + z * D.z; l.target.position.set(0, 0, 0).addScaledVector(R, a).addScaledVector(U, b).addScaledVector(D, c); l.position.copy(l.target.position).addScaledVector(D, far); l.target.updateMatrixWorld(); l.updateMatrixWorld(); };
X.aimSun = (x, y, z, fresh) => { put(sun, x, y, z, SIZE[q || 1][0], SIZE[q || 1][1], 130); if (!q) return; P.set(x, y, z); if (fresh || P.distanceTo(last) > 5 || ++age > 240) { age = 0; last.copy(P); put(wide, x, y, z, SIZE[q][2], SIZE[q][3], 350); wide.shadow.needsUpdate = true; } };
X.shadowsAgain = () => { last.set(1e9, 0, 0); };

/* ---- air. Far things fade into the colour of the sky, warmer toward the sun, with a little more haze low over the ground ---- */
C.fog_fragment = `#ifdef USE_FOG
	#if defined( STANDARD ) && ( NUM_DIR_LIGHTS > 0 )
		{ vec3 fV = - vViewPosition; float fL = length( fV ), fS = max( dot( fV / fL, directionalLights[ 0 ].direction ), 0. ), fY = cameraPosition.y + ( vec4( fV, 0. ) * viewMatrix ).y;
		vec3 fC = directionalLights[ 0 ].color; fC /= max( max( fC.r, fC.g ), max( fC.b, .001 ) ); float fD = smoothstep( fogNear, fogFar, fL ), fH = exp( - max( fY, 0. ) * .055 ) * smoothstep( fogNear * .25, fogFar * .9, fL ) * .3;
		gl_FragColor.rgb = mix( gl_FragColor.rgb, FOGOUT( fogColor + fC * ( pow( fS, 5. ) * .16 + pow( fS, 40. ) * .14 ) ), clamp( fD * fD * .35 + fD * .65 + fH * ( 1. - fD ), 0., 1. ) ); }
	#else
		gl_FragColor.rgb = mix( gl_FragColor.rgb, FOGOUT( fogColor ), smoothstep( fogNear, fogFar, fogDepth ) );
	#endif
#endif`;
/* the fog is mixed in after tone mapping, so its colour has to go the same way or distant hills would not match the sky behind them */
C.fog_pars_fragment = C.fog_pars_fragment.replace('#ifdef USE_FOG', `#ifdef USE_FOG
	#ifdef TONE_MAPPING
		#define FOGOUT(c) linearToOutputTexel( vec4( toneMapping( c ), 1. ) ).rgb
	#else
		#define FOGOUT(c) linearToOutputTexel( vec4( c, 1. ) ).rgb
	#endif`);
})();
