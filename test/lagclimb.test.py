# Climbing over a slow connection, with a second player watching: python3 test/lagclimb.test.py [one way delay in ms]
import sys
MS = int(sys.argv[1]) if len(sys.argv) > 1 else 90; src = open(__file__.replace('lagclimb', 'building')).read(); i = src.index('LAG = '); LAG = None
from browser import *
ns = {'MS': MS}; exec(src[i:src.index('\n', i)], ns); LAG = ns['LAG']; bad = 0
def ok(c, t, i=''):
    global bad; print(('ok   ' if c else 'FAIL ') + t + ('' if c else f'  -> {i}'), flush=True); bad += 0 if c else 1
CFG = "if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',shadows:0,aa:0,tex:0,dist:150,grass:0,vsync:true,fps:0},game:{tuned:true}}));"
s = serve(); p = sync_playwright().start(); b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']); G = []
for n in ('Ann', 'Ben'):
    c = b.new_context(viewport={'width': 480, 'height': 300}); c.add_init_script(CFG); c.add_init_script(LAG); g = page(b, ctx=c); ready(g, 120000); g.evaluate("n=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(80,50,false)};X.resize();X.net.home.send({m:'name',name:n})}", n); G.append(g)
A, B = G; A.wait_for_timeout(900); A.evaluate("()=>X.net.play.send({m:'room',op:'create',mode:'creative'})"); A.wait_for_function('X.room'); A.evaluate("()=>X.net.play.send({m:'room',op:'set',map:'plot'})"); A.wait_for_timeout(500); B.evaluate("c=>X.menu.join(c)", A.evaluate('X.room.code')); B.wait_for_function('X.room&&X.room.mem.length===2', timeout=20000); A.evaluate("()=>X.net.play.send({m:'room',op:'start'})")
for g in G: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=150000)
A.wait_for_timeout(2000); print(f'{MS} to {MS + 40} ms each way')
WATCH = "()=>{window.T=[];window.S=[];const G=X.game,m=G.msg.bind(G),id=[...G.players.values()].find(q=>q.name==='Ann').id;G.msg=d=>{if(d.m==='s'){const e=d.pl.find(q=>q[0]===id);if(e)S.push([e[2],e[13]?e[13][1]:-1])}return m(d)};window.I=setInterval(()=>{const p=G.players.get(id);if(p&&p.vis)T.push([p.a.y,p.a.climb?p.a.climb.u:-1,G.frameN,0,performance.now()])},25)}"
MINE = "()=>{window.M=[];window.J=setInterval(()=>{const m=X.game.me;M.push([m.y,m.man>0?1:0])},16)}"
A.evaluate("()=>{const G=X.game;G.view.yaw=0;G.view.pitch=0}"); A.wait_for_timeout(300); A.keyboard.press('q'); A.wait_for_timeout(400); A.evaluate("()=>X.game.place()"); A.wait_for_timeout(1200); A.evaluate("()=>X.game.exitBuild()"); A.wait_for_timeout(500); y0 = A.evaluate('X.game.me.y'); ok(A.evaluate("[...X.game.w.pieces.values()].filter(p=>!p.world).length") == 1, 'a wall stands there')
B.evaluate(WATCH); A.evaluate(MINE); A.keyboard.down('w'); A.keyboard.down('Space'); A.wait_for_timeout(420); 
for i in range(40):
    A.wait_for_timeout(60)
    if A.evaluate("y=>M.some(m=>m[0]>y+3)", y0): break
A.keyboard.up('w'); A.keyboard.up('Space'); A.wait_for_timeout(1500); m = A.evaluate('M'); t = B.evaluate('T'); top = max(q[0] for q in m) - y0; on = [q[0] for q in m if q[1]]
ok(top > 3 and len(on) > 5, f'Ann climbs the wall ({top:.2f} m)', top); jump = max([abs(b_ - a) for a, b_ in zip(on, on[1:])] or [9]); back = max([a - b_ for a, b_ in zip(on, on[1:])] or [9]); ok(back < .12, f'and is never thrown back on the way (at most {max(0, back):.2f} m)', back)
r = B.evaluate('S'); u = [q[1] for q in r if q[1] >= 0]; ys = [q[0] for q in r]; js = max([abs(b_ - a) for a, b_ in zip(ys, ys[1:])] or [9]); ok(len(u) >= 8 and u == sorted(u), f'Ben is told about every part of the climb: {len(u)} steps, in order', u); ok(js < 1, f'and no teleport: at most {js:.2f} m from one message to the next', js); print(f'     on this computer Ben gets {(t[-1][2] - t[0][2]) / (t[-1][4] - t[0][4]) * 1000:.0f} pictures per second')
for i in range(30):
    a, bb = A.evaluate('[X.game.me.x,X.game.me.y,X.game.me.z]'), B.evaluate("(()=>{const p=[...X.game.players.values()].find(q=>q.name==='Ann');return [p.a.x,p.a.y,p.a.z]})()")
    if max(abs(x - y) for x, y in zip(a, bb)) < .25: break
    A.wait_for_timeout(200)
ok(max(abs(x - y) for x, y in zip(a, bb)) < .25, 'both agree where Ann ends up', (a, bb))
print('FAILED' if bad else 'all good', bad, [e for e in ERR if 'net::' not in e][:2]); b.close(); p.stop(); s.kill(); sys.exit(1 if bad else 0)
