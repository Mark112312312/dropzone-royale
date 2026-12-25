# Two browsers, one server: a private 1v1 from room code to rematch. With "peer" as argument the two browsers
# play through a stand-in for the shared room of a claude.ai page, with no server involved.
from browser import *
PEER = 'peer' in sys.argv; s = serve(); fails = []
def ok(name, cond, info=''):
    print(('  ok  ' if cond else ' FAIL ') + name + ('' if cond else '  -> ' + str(info)), flush=True)
    if not cond: fails.append(name)
MOCK = """{const id=Math.random().toString(36).slice(2),P=new Map,L=[];let me={},snap=[],t=null;const bc=new BroadcastChannel('dz');const mk=()=>{snap=[{peer:id,sameTab:true,kind:'viewer',presence:me},...P.values()];L.forEach(f=>f({peers:snap}))};bc.onmessage=e=>{P.set(e.data.id,{peer:e.data.id,sameTab:false,kind:'viewer',presence:JSON.parse(e.data.p)});mk()};
window.claude={use:async n=>n==='room'?{peers:()=>snap,onPeers:f=>{L.push(f);setTimeout(mk)},presence:async p=>{const n={...me,...p},j=JSON.stringify(n);window.maxP=Math.max(window.maxP||0,new TextEncoder().encode(j).length);if(new TextEncoder().encode(j).length>4096)throw {code:'invalid_argument'};me=n;if(!t)t=setTimeout(()=>{t=null;bc.postMessage({id,p:JSON.stringify(me)})},34);mk()}}:null}}"""
CFG = "if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',shadows:0,aa:false,dist:150,grass:0,vsync:true,fps:30},audio:{mic:false}}))"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'])
    pages = []; shared = b.new_context(viewport={'width': 480, 'height': 300}, permissions=['microphone']) if PEER else None
    if PEER: shared.add_init_script(CFG); shared.add_init_script(MOCK)
    for n in ['Ann', 'Ben']:
        c = shared or b.new_context(viewport={'width': 480, 'height': 300}, permissions=['microphone'])
        if not PEER: c.add_init_script(CFG)
        c.add_init_script("window.TINY=1"); g = page(b, ctx=c, claude=PEER); ready(g); g.evaluate("()=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(120,75,false);X.cam.aspect=1.6;X.cam.updateProjectionMatrix()};X.resize()}"); pages.append(g)
        g.evaluate("n=>X.net.home.send({m:'name',name:n})", n)
    A, B = pages; both = lambda js: [g.evaluate(js) for g in pages]; A.wait_for_timeout(500)
    ok('both signed in', both('X.profile.name') == ['Ann', 'Ben'], both('X.profile.name')); print('  connection:', both('X.net.mode'))
    pick(A, '1v1'); A.click('#mk'); A.wait_for_function('X.room'); code = A.inner_text('.code'); ok('host gets a five-letter code', len(code) == 5, code)
    A.select_option('#r-map', 'neon'); A.wait_for_timeout(200); A.select_option('#r-wins', '2'); A.wait_for_timeout(200); A.select_option('#r-w0', 'revolver'); A.wait_for_timeout(300)
    pick(B, '1v1'); B.fill('#jcode', 'QQQQQ'); B.click('#pg-room form button'); B.wait_for_timeout(400); ok('wrong code explains itself', len(B.inner_text('#toasts')) > 10); B.fill('#jcode', code.lower()); B.click('#pg-room form button')
    try: B.wait_for_function('X.room&&X.room.mem.length===2', timeout=8000)
    except Exception: pass
    ok('friend joins with the code', both('X.room&&X.room.mem.length') == [2, 2], both('X.room&&X.room.mem.length')); ok('friend sees the rules', B.evaluate("X.room.map==='neon'&&X.room.rules.wins===2&&X.room.rules.weapons[0][0]==='revolver'") and B.is_disabled('#r-map'))
    if not PEER:
        ok('microphone turns on', all(g.evaluate("X.voice.enable(true)") for g in pages)); [B.wait_for_timeout(500) for _ in range(40) if not all(x == 'connected' for x in both("[...X.voice.peers.values()].map(p=>p.pc.connectionState)[0]"))]; ok('voice connects between the two', all(x == 'connected' for x in both("[...X.voice.peers.values()].map(p=>p.pc.connectionState)[0]")), both("[...X.voice.peers.values()].map(p=>p.pc.connectionState)"))
    A.click('#rstart')
    for g in pages: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=90000)
    ok('both load the same map', both('X.game.map.id') == ['neon', 'neon']); A.wait_for_function("X.game.phase==='fight'", timeout=30000); B.wait_for_timeout(700)
    ok('both start the round', both('X.game.phase') == ['fight', 'fight'], both('X.game.phase')); pos = both("[X.game.me.x,X.game.me.z]"); ok('spawned at opposite ends', abs(pos[0][1] - pos[1][1]) > 50, pos)
    f = lambda g: g.evaluate("()=>{const G=X.game,p=[...G.players.values()].find(q=>q.id!==G.id);return [p.a.x,p.a.z,p.vis]}"); fa = f(A); ok('Ann sees Ben where he is', abs(fa[0] - pos[1][0]) < .5 and abs(fa[1] - pos[1][1]) < .5, (fa, pos))
    A.keyboard.press('q'); A.wait_for_timeout(200); A.evaluate("()=>X.game.place()"); A.wait_for_timeout(700); W = "[...X.game.w.pieces.values()].filter(p=>!p.world).map(p=>[p.type,p.ix,p.iy,p.iz,p.mask])"; w = both(W); ok('a wall built by Ann stands in Ben’s game', len(w[0]) == 1 and w[0] == w[1], w)
    A.evaluate("()=>{const G=X.game;G.startEdit();G.edit.mask=511&~16;G.confirmEdit();G.exitBuild()}"); A.wait_for_timeout(700); w = both(W); ok('her edit shows up for him too', w[1] and w[1][0][4] == (511 & ~16), w); A.keyboard.press('b') if False else A.evaluate("()=>X.game.emote('islander')"); A.wait_for_timeout(700); ok('Ben sees Ann dancing', B.evaluate("[...X.game.players.values()].find(q=>q.id!==X.game.id).a.em") == 'islander')
    # Ben runs over and shoots with the mouse button
    B.keyboard.press('2'); AIM = """()=>{const G=X.game,p=[...G.players.values()].find(q=>q.id!==G.id),d=Math.hypot(p.a.x-G.me.x,p.a.z-G.me.z);G.view.yaw=Math.atan2(-(p.a.x-G.me.x),-(p.a.z-G.me.z))+Math.atan2(.62,d);G.view.pitch=Math.atan2(p.a.y+1.2-G.me.y-1.72,d);return d}"""
    def hunt(h, prey, t=40):
        r0 = h.evaluate("X.game.score[X.game.id]||0"); t0 = time.time()
        while time.time() - t0 < t and h.evaluate("X.game.score[X.game.id]||0") == r0 and h.evaluate("X.game.phase") == 'fight':
            d = h.evaluate(AIM); h.evaluate("d=>{const G=X.game;G.held.forward=d>7;G.held.sprint=d>16;if(d<11){G.held.fire=!G.held.fire}else G.held.fire=false}", d); h.wait_for_timeout(90)
        h.evaluate("()=>{X.game.held={}}"); return h.evaluate("X.game.score[X.game.id]||0") == r0 + 1
    A.evaluate("()=>{X.game.held.right=true}"); A.wait_for_timeout(900); A.evaluate("()=>{X.game.held={}}"); ok('Ben eliminates Ann with real shots', hunt(B, A), both("[X.game.hp,X.game.sh,X.game.phase,X.game.score]")); A.wait_for_timeout(400); ok('both show the same score', sorted(both("Object.values(X.game.score).join()"))[0] == sorted(both("Object.values(X.game.score).join()"))[1], both("X.game.score"))
    A.wait_for_function("X.game.phase==='fight'&&X.game.round===2", timeout=20000); A.wait_for_timeout(500); ok('next round: both alive, builds cleared', both("X.game.alive") == [True, True] and both(W) == [[], []], both(W)); ok('Ben wins round two', hunt(B, A)); 
    for g in pages: g.wait_for_function("X.ui.panel==='end'", timeout=15000)
    A.wait_for_timeout(900); t = [g.inner_text('#panel') for g in pages]; ok('results on both sides', 'You lost' in t[0] and 'You win' in t[1], t); ok('both earn XP', all('XP' in x for x in t), t)
    B.click('text=Rematch'); A.wait_for_timeout(500); ok('rematch offer arrives', 'accept' in A.inner_text('#panel'), A.inner_text('#panel')); A.click('text=accept'); A.wait_for_function("X.game.phase==='fight'", timeout=20000); B.wait_for_timeout(500); ok('rematch starts from zero', all(v == '0,0' for v in both("Object.values(X.game.score).join()")) and both('X.game.phase') == ['fight', 'fight'], both("X.game.score"))
    if PEER: print('  largest room message', both('window.maxP'), 'bytes'); 
    A.evaluate("()=>X.main.leave()"); A.wait_for_function("!X.game&&X.room", timeout=60000); B.wait_for_function("X.game.phase==='end'", timeout=15000); ok('leaving mid-match ends it for the other player', B.evaluate("X.game.left_") == 1)
    if PEER: B.evaluate("()=>{X.main.leave()}"); B.wait_for_function("!X.game", timeout=60000); B.wait_for_timeout(600); ok('both are back in the room together', both('X.room&&X.room.mem.length') == [2, 2], both('X.room&&X.room.mem.length'))
    b.close()
s.kill(); print('\n'.join(ERR[:10])); ok('no browser errors', not ERR); print('FAILED: ' + ', '.join(fails) if fails else 'all passed'); sys.exit(1 if fails else 0)
