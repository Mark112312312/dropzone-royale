# Graphics settings: presets, every single option, saved settings of older versions, and what each quality costs.
import json
from browser import *
s = serve(); p = sync_playwright().start(); b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
bad = 0
def ok(c, t):
    global bad; print(('ok   ' if c else 'FAIL ') + t, flush=True); bad += 0 if c else 1
def open_(video, w=640, h=360):
    c = b.new_context(viewport={'width': w, 'height': h}); 
    if video is not None: c.add_init_script("if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',%s)" % json.dumps(json.dumps(video)))
    g = page(b, ctx=c, offline=True); ready(g, 120000); g.evaluate("()=>{X.main.stop=true;X.freeLook=true}"); return g
SH = "()=>X.ren.info.programs.filter(p=>p.diagnostics).map(p=>p.name+' '+p.diagnostics.fragmentShader.log+p.diagnostics.vertexShader.log)"
# settings saved by 3.1
g = open_({'video': {'preset': 'High', 'res': 'native', 'shadows': 2, 'aa': True, 'dist': 430, 'grass': 2, 'glow': True, 'fx': 1, 'lens': True, 'vsync': True, 'fps': 0, 'showFps': False}, 'game': {'tuned': True, 'ver': 3}})
v = g.evaluate('X.settings.v.video'); ok(v['aa'] == 2 and v['tex'] == 2 and v['ao'] == 2 and v['preset'] == 'High', 'settings saved by an older version keep their quality'); g.context.close()
g = open_({'video': {'preset': 'Custom', 'shadows': 1, 'aa': False, 'dist': 300, 'grass': 3, 'glow': False}, 'game': {'tuned': True, 'ver': 3}})
v = g.evaluate('X.settings.v.video'); ok(v['aa'] == 0 and v['dist'] == 300 and v['grass'] == 3 and v['glow'] is False and v['ao'] == 1, 'own choices of an older version are kept'); 
# a match to look at
E = g.evaluate; E("m=>{X.net.play.send({m:'play',mode:m,map:m==='creative'?'plot':undefined,rules:{diff:1}})}", 'creative'); g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=120000)
E("()=>{window.fr=n=>{for(let i=0;i<n;i++)X.main.frame(.016)};X.ui.close&&X.ui.close();fr(3)}")
for q in ['Low', 'Medium', 'High', 'Epic']:
    E("q=>{X.settings.set('video','preset',q);fr(2)}", q); r = E("()=>{X.ren.info.autoReset=false;X.ren.info.reset();fr(1);const i=X.ren.info.render,o=[X.settings.v.video.preset,i.calls,i.triangles,X.view.shadows,X.view.ao,X.view.refl,X.view.tex,X.aa,X.view.fxaa,X.post.on];X.ren.info.autoReset=true;return o}")
    ok(r[0] == q and not E(SH) and r[3] == {'Low': 0, 'Medium': 1, 'High': 2, 'Epic': 3}[q], f'{q}: {r[1]} draw calls, {r[2]} triangles, shaders fine')
# every option by itself, through the page people use
E("()=>{X.settings.set('video','preset','High');fr(1);X.ui.pause?X.ui.pause():0}")
E("()=>{const d=document.createElement('div');d.id='tset';document.body.append(d);X.menu.settings(d,'video')}")
def sel(k, val, read): E("([k,v])=>{const s=document.querySelector('#tset #o-'+k);s.value=v;s.dispatchEvent(new Event(s.type==='range'?'input':'change'));fr(1)}", [k, str(val)]); return E(read)
ok(sel('res', '1280x720', 'X.size[1]') == 720 and E('X.ren.domElement.height') == 720, 'resolution')
ok(sel('res', '3840x2160', 'X.size[1]') in range(1430, 1442), 'a window of 360 lines draws at most four times as many'); sel('res', 'native', '0')
ok(sel('scale', .5, 'X.ren.domElement.width') == 320 and sel('scale', 1.5, 'X.ren.domElement.width') == 960 and sel('scale', 1, 'X.ren.domElement.width') == 640, 'render scale')
for k, vals, read in [('shadows', [0, 1, 3, 2], '+X.ren.shadowMap.enabled*X.view.shadows'), ('ao', [0, 1, 3, 2], 'X.view.ao'), ('refl', [0, 2, 1], 'X.view.refl'), ('tex', [0, 1, 2], 'X.view.tex'), ('grass', [0, 1, 3, 4, 2], 'X.view.grass'), ('fx', [0, .4, 1], 'X.view.fx'), ('dist', [150, 700, 430], 'X.view.dist')]:
    ok(all(sel(k, v, read) == v for v in vals) and not E(SH), k)
ok(sel('aa', 0, '[X.aa,X.view.fxaa]') == [False, False] and sel('aa', 1, '[X.aa,X.view.fxaa]') == [False, True] and sel('aa', 2, '[X.aa,X.view.fxaa]') == [True, False], 'anti-aliasing')
for k in ['glow', 'rays', 'motion', 'lens']:
    a = E(f'X.view.{k}'); E("k=>{document.querySelector('#tset #o-'+k).click();fr(2)}", k); m = E(f'X.view.{k}'); E("k=>{document.querySelector('#tset #o-'+k).click();fr(1)}", k); ok(a != m and E(f'X.view.{k}') == a, k)
n = E("()=>{const im=[];X.settings.set('video','tex',0);const c=X.TX.turf.map;im.push(c.image.width,c.anisotropy);X.settings.set('video','tex',2);im.push(c.image.width,c.anisotropy);return im}"); ok(n[0] * 2 == n[2] and n[1] < n[3], f'textures get smaller on Low ({n})')
E("()=>{X.settings.set('video','dyn',60);let t=5e6;for(let i=0;i<400;i++)X.main.adapt(t+=33,.033)}"); a = E('X.view.dynK'); E("()=>{let t=9e6;for(let i=0;i<6000;i++)X.main.adapt(t+=16.4,.0164)}"); c = E('X.view.dynK'); ok(a < .7 and c > a, f'dynamic resolution goes down when slow ({a:.2f}) and up again ({c:.2f})'); E("()=>{X.settings.set('video','dyn',0);X.main.adapt(1e7,.016)}"); ok(E('X.view.dynK') == 1, 'and is whole again when switched off')
ok(E("X.settings.v.video.preset") == 'High', 'back on High after trying everything')
errs = [e for e in ERR if 'favicon' not in e]; ok(not errs, 'no errors ' + str(errs[:3])); b.close(); p.stop(); s.kill(); print('graphics:', 'ALL PASSED' if not bad else f'{bad} FAILED'); sys.exit(1 if bad else 0)
