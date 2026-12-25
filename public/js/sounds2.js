// More sounds: things landing, climbing on wood, brick and metal, weather, and winter.
(() => { const { DEFS, loops, knock, lp, n, ex, sn, TAU } = X.audio.kit;
DEFS.drop = [.2, () => { const a = knock(170, 34, .7)(), b = knock(240, 44, .5)(); return t => a(t) + (t > .09 ? b(t - .09) * .4 : 0); }];
DEFS.vault = [1.6, () => { const a = lp(), b = lp(); return t => a(n(), .06) * sn(TAU * 46 * t) * Math.min(1, t * 5) * ex(-Math.max(0, t - 1) * 8) * 2.4 + (t > 1.05 ? (sn(TAU * 118 * (t - 1.05)) * 1.2 + b(n(), .3)) * ex(-(t - 1.05) * 10) : 0) + (t < .12 ? (sn(TAU * 900 * t) + n() * .4) * ex(-t * 40) : 0); }];
DEFS.grabw = [.24, () => { const a = knock(155, 30, .9, .22)(), b = lp(); return t => a(t) + b(n(), .1) * ex(-t * 18) * .8 + (t > .05 ? sn(TAU * 210 * (t - .05)) * ex(-(t - .05) * 40) * .4 : 0); }];
DEFS.grabs = [.22, () => { const a = lp(), b = lp(); return t => { const w = n(); return (a(w, .45) - b(w, .12)) * (ex(-t * 26) + .4 * ex(-((t - .09) ** 2) * 900)) + sn(TAU * 110 * t) * ex(-t * 40) * .5; }; }];
DEFS.grabm = [.4, () => { const a = lp(); return t => (sn(TAU * 268 * t) + .55 * sn(TAU * 611 * t) + .3 * sn(TAU * 1180 * t)) * ex(-t * 13) * .7 + a(n(), .4) * ex(-t * 45); }];
DEFS.leap = [.9, () => { const a = lp(), b = lp(); return t => { const w = n(), k = Math.min(1, t * 9) * ex(-t * 4.2); return (a(w, .12 + .3 * ex(-t * 5)) - b(w, .03)) * k * 1.6 + sn(TAU * 70 * t) * ex(-t * 16) * .5; }; }];
DEFS.bounce = [.16, () => t => sn(TAU * (120 + 90 * ex(-t * 40)) * t) * ex(-t * 26) + n() * ex(-t * 160) * .4];
DEFS.jbell = [1.4, () => t => { let v = 0; for (const [s, k] of [[0, 1], [.11, 1.26], [.2, 1.5]]) { const u = t - s; if (u > 0) for (const [f, a, d] of [[1046, .5, 3.4], [2890, .28, 6], [4720, .16, 11]]) v += sn(TAU * f * k * u) * ex(-u * d) * a; } return v * .6; }];
DEFS.purr = [2.2, () => { const a = lp(); return t => { const g = Math.min(1, t * 5) * Math.min(1, (2.2 - t) * 3), b = .55 + .45 * sn(TAU * .9 * t); return a(n(), .09) * (.5 + .5 * sn(TAU * 25 * t)) * g * b * 3.4; }; }];
DEFS.whoof = [1, () => { const a = lp(), b = lp(); return t => { const w = n(); return (a(w, .1 + .2 * ex(-t * 6)) - b(w, .015)) * Math.min(1, t * 12) * ex(-t * 3.4) * 1.8 + (Math.random() < .003 ? n() * ex(-t * 3) : 0); }; }];
DEFS.fold = [.35, () => { const a = lp(), b = lp(); return t => { const w = n(); return (a(w, .35) - b(w, .1)) * (ex(-((t - .06) ** 2) * 900) + .7 * ex(-((t - .2) ** 2) * 500)); }; }];
DEFS.cloth = [.3, () => { const a = lp(), b = lp(); return t => { const w = n(), k = sn(Math.min(1, t / .28) * Math.PI) * (.6 + .4 * sn(t * 70)); return (a(w, .32) - b(w, .1)) * k; }; }];
DEFS.pullup = [.34, () => { const a = lp(), b = lp(), c = knock(95, 26, .5, .12)(); return t => { const w = n(); return (a(w, .24) - b(w, .06)) * sn(Math.min(1, t / .2) * Math.PI) * .8 + (t > .13 ? c(t - .13) : 0); }; }];
})();
