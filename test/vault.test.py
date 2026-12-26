# Secret Agents Island in the real game: guards that keep to their post, the captain's keycard, and a vault that opens for everybody.
import urllib.request
from browser import *
import browser
LOOK = '3994'; data = tempfile.mkdtemp(); sv = subprocess.Popen(['node', ROOT + '/test/open-server.js'], env={**os.environ, 'PORT': PORT, 'DATA_DIR': data, 'LOOK_PORT': LOOK, 'NO_WARM': '1', 'DROPMAS': 'off'}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True); atexit.register(sv.kill); assert 'running at' in sv.stdout.readline()
def look(code): return json.loads(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{LOOK}/', data=code.encode())).read())
p = sync_playwright().start(); b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); bad = 0
def ok(c, t, i=''):
    global bad; print(('ok   ' if c else 'FAIL ') + t + ('' if c else f'  -> {i}'), flush=True); bad += 0 if c else 1
CFG = "if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',shadows:0,aa:0,tex:0,dist:150,grass:0,vsync:true,fps:0},game:{tuned:true}}));"
def client(n):
    c = b.new_context(viewport={'width': 1100, 'height': 620}); c.add_init_script(CFG); g = page(b, ctx=c); ready(g, 120000); g.evaluate("n=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});if(!window.BIG){X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(80,50,false)};X.resize()}X.net.home.send({m:'name',name:n})}", n); return g
A, B = client('Ann'), client('Ben'); A.wait_for_timeout(500); A.evaluate("()=>X.net.play.send({m:'room',op:'create',mode:'duos'})"); A.wait_for_function('X.room'); A.evaluate("()=>{X.net.play.send({m:'room',op:'set',map:'agents',rules:{size:4,wait:10,fill:true}})}"); A.wait_for_timeout(300); B.evaluate("c=>X.menu.join(c)", A.evaluate('X.room.code')); B.wait_for_function('X.room&&X.room.mem.length===2', timeout=15000); A.evaluate("()=>X.net.play.send({m:'room',op:'start'})")
for g in (A, B): g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=150000)
M = "const m=[...hub.matches][0],P=n=>[...m.players.values()].find(p=>p.name===n);"
for i in range(80):
    if look(M + "return m.phase") != 'lobby': break
    A.wait_for_timeout(400)
look(M + "for(const p of m.players.values())if(p.bot&&!p.npc){m.players.delete(p.id);m.all(['Q',p.id])} m.phT=.1; return 1"); A.wait_for_timeout(1500); ok(look(M + "return m.phase") == 'play', 'the match runs', look(M + "return m.phase"))
guards = look(M + "return [...m.players.values()].filter(p=>p.npc==='guard').length"); ok(guards >= 20, f'{guards} guards are on the island')
vault = look(M + "const v=m.map.vaults[0];return v"); print('    vault', vault)
# put both players next to a captain, unarmed
spot = look(M + "const c=[...m.players.values()].find(p=>p.npc==='guard'&&p.boss)||[...m.players.values()].find(p=>p.npc==='guard'&&p.look.skin==='chief');if(!c)return null;for(const n of ['Ann','Ben']){const p=P(n);p.st=0;p.god=true;p.x=c.x+(n==='Ann'?6:7);p.z=c.z+5;p.y=m.w.floorAt(p.x,p.z,c.y+1);p.vx=p.vy=p.vz=0;p.dirty=true}return [c.id,c.name,c.x,c.y,c.z,c.look.skin]"); print('    captain', spot); ok(spot and spot[5] == 'chief', 'the captain has his own outfit', spot); A.wait_for_timeout(2500)
r = A.evaluate("id=>{const p=X.game.players.get(id);return p?[p.name,p.vis,p.bot]:null}", spot[0]); ok(r and r[1], 'Ann sees him', r); ok(r and '(AI)' in r[0], 'and that he is computer controlled', r)
look(M + f"const c=m.players.get({spot[0]});m.kill(c,P('Ann'),'ar');return 1"); A.wait_for_timeout(1200); key = look(M + "const l=[...m.loot.values()].find(l=>l.k==='key');return l?[l.id,l.x,l.y,l.z]:null"); ok(key, 'he drops a keycard', key)
look(M + f"const p=P('Ann');p.x={key[1]};p.z={key[3]}+1;p.y={key[2]};p.dirty=true;return 1"); A.wait_for_timeout(900); A.evaluate("i=>X.game.act({a:'int',k:'l',id:i})", key[0]); A.wait_for_timeout(900); inv = look(M + "return P('Ann').inv.map(q=>q&&q.k)"); ok('key' in inv, 'Ann picks it up', inv)
x, y, z, door = vault['x'], vault['y'], vault['z'], vault['door']; gone = "i=>!!(X.game.w.props[i]||{gone:1}).gone"; ok(not A.evaluate(gone, door) and not B.evaluate(gone, door), 'the vault door is shut for both')
look(M + f"const p=P('Ben');p.x={x};p.z={z};p.y={y};p.dirty=true;return 1"); B.wait_for_timeout(1500); B.keyboard.press('e'); B.wait_for_timeout(900); ok(not B.evaluate(gone, door), 'Ben has no card, so it stays shut')
look(M + f"const b=P('Ben');b.x+=9;b.dirty=true;const p=P('Ann');p.x={x};p.z={z};p.y={y};p.dirty=true;return 1"); A.wait_for_timeout(1800); ok(A.evaluate("()=>X.game.near_&&X.game.near_.k") == 'v', 'the game offers Ann to open it', A.evaluate("()=>X.game.near_")); A.keyboard.press('e'); A.wait_for_timeout(1000); ok(not A.evaluate(gone, door), 'the door takes its time'); A.wait_for_timeout(3500)
ok(A.evaluate(gone, door) and B.evaluate(gone, door), 'E opens it, for both players'); ok('key' not in look(M + "return P('Ann').inv.map(q=>q&&q.k)"), 'and the card is used up')
c = look(M + "const c=[...m.chests.values()].find(c=>c.v===1);return c?[c.id,c.x,c.y,c.z,c.open]:null"); ok(c and not c[4], 'there are chests inside', c); look(M + f"const p=P('Ann');p.x={c[1]};p.z={c[3]}+.9;p.y={c[2]};p.dirty=true;return 1"); A.wait_for_timeout(1500); A.keyboard.press('e'); A.wait_for_timeout(1200); ok(look(M + f"return !!m.chests.get({c[0]}).open"), 'and they can be opened now')
if os.environ.get('BIG'): A.screenshot(path=OUT + '/vault.png')
real = [e for e in ERR if 'net::' not in e]; ok(not real, 'no errors in either browser', real[:2])
print('FAILED' if bad else 'all good', bad); b.close(); p.stop(); sv.kill(); sys.exit(1 if bad else 0)
