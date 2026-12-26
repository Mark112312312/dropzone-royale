# Helpers for tests with several real browsers in one match: a server that a test can look into, players on keyboards or simulated controllers.
import urllib.request
from browser import *
class Play:
    def __init__(s, env={}, look='3993'):
        s.look_ = look; s.bad = 0; s.data = tempfile.mkdtemp(); s.sv = subprocess.Popen(['node', ROOT + '/test/open-server.js'], env={**os.environ, 'PORT': PORT, 'DATA_DIR': s.data, 'LOOK_PORT': look, 'NO_WARM': '1', 'DROPMAS': 'off', **env}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True); atexit.register(s.sv.kill)
        for _ in range(6):
            if 'running at' in s.sv.stdout.readline(): break
        import threading; s.log = []; threading.Thread(target=lambda: [s.log.append(l) for l in s.sv.stdout], daemon=True).start()
        s.p = sync_playwright().start(); s.b = s.p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'])
    def ok(s, c, t, i=''): print(('ok   ' if c else 'FAIL ') + t + ('' if c else f'  -> {i}'), flush=True); s.bad += 0 if c else 1; return c
    # run a piece of code on the server. m = the newest match, P(name) = a player, put(p,x,z) = stand him there
    M = "const m=[...hub.matches].pop(),P=n=>[...m.players.values()].find(p=>p.name===n);const put=(p,x,z,y)=>{Object.assign(p,{x,z,y:y??m.w.floorAt(x,z,m.w.terrain(x,z)+.4),vx:0,vy:0,vz:0,st:0,ground:true,land:0,slide:0,car:p.car||0})};"
    def look(s, code): r = json.loads(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:{s.look_}/', data=(s.M + code).encode())).read()); assert not (isinstance(r, str) and r.startswith('ERROR')), r + ' in ' + code[:200]; return r
    CFG = "if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',shadows:0,aa:0,tex:0,dist:%d,grass:0,vsync:true,fps:0},game:{tuned:true}}));"
    PAD = "window.PADS=[];Object.defineProperty(navigator,'getGamepads',{value:()=>window.PADS});window.plug=()=>{PADS=[{id:'Xbox 360 Controller (STANDARD GAMEPAD Vendor: 045e)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}]};window.btn=(i,v)=>{PADS[0].buttons[i]={pressed:!!v,value:+v}};window.axis=(i,v)=>{PADS[0].axes[i]=v};"
    def client(s, n, pad=False, w=1100, h=620, big=False, dist=150):
        c = s.b.new_context(viewport={'width': w, 'height': h}, permissions=['microphone']); c.add_init_script(s.CFG % dist + (s.PAD if pad else '')); g = page(s.b, ctx=c); ready(g, 120000); g.evaluate("([n,big])=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});if(!big){X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(80,50,false)};X.resize()}X.net.home.send({m:'name',name:n})}", [n, big]); g.wait_for_function("n=>{if(X.profile&&X.profile.name===n)return true;if(X.net.mode==='online'&&(!window.NT||Date.now()-NT>1500)){window.NT=Date.now();X.net.home.send({m:'name',name:n})}return false}", arg=n, timeout=30000); g.wait_for_timeout(250); return g
    def wait(s, g, js, t, what='', ms=15000):
        try: g.wait_for_function(js, timeout=ms); return s.ok(True, t)
        except Exception: return s.ok(False, t, g.evaluate(what) if what else '')
    def until(s, g, code, t, ms=15000):
        r = None
        for _ in range(ms // 200):
            r = s.look(code)
            if r: s.ok(True, t); return r
            g.wait_for_timeout(200)
        s.ok(False, t, r); return r
    # everybody into one private match. keep = how many computer enemies stay (they stand still, far away)
    def begin(s, mode, gs, map='classic', keep=2, stay='', rules='{size:8,wait:8,fill:true}'):
        A = gs[0]; A.evaluate("m=>X.net.play.send({m:'room',op:'create',mode:m})", mode); A.wait_for_function("m=>X.room&&X.room.mode===m", arg=mode); A.evaluate("([r,m])=>{X.net.play.send({m:'room',op:'set',map:m,rules:(0,eval)('('+r+')')})}", [rules, map]); A.wait_for_timeout(300)
        for g in gs[1:]: g.evaluate("c=>X.menu.join(c)", A.evaluate('X.room.code')); g.wait_for_function('X.room', timeout=15000)
        A.wait_for_function("n=>X.room.mem.length===n", arg=len(gs), timeout=15000); A.evaluate("()=>X.net.play.send({m:'room',op:'start'})")
        for g in gs: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=170000)
        if stay == 'lobby': return
        for i in range(140):
            if s.look("return m.phase") != 'lobby': break
            A.wait_for_timeout(300)
        s.look("const n=m.humans()[0].team;for(const p of [...m.players.values()])if(p.bot){if(p.npc||p.team===n||[...m.players.values()].filter(q=>q.bot&&q.team!==n).length>%d){m.players.delete(p.id);m.all(['Q',p.id])}else p.god=true} return 1" % keep)
        if stay == 'bus': return
        s.look("m.phT=.1; return 1"); A.wait_for_timeout(1500); s.ok(s.look("return m.phase") == 'play', mode + ': the match runs')
        s.look("const v=(m.map.vans||[])[0]||{x:m.map.pois[4].x,z:m.map.pois[4].z-30};m.humans().forEach((p,i)=>put(p,v.x+8+i*2,v.z+7));for(const p of m.players.values())if(p.bot){put(p,v.x-90,v.z-90);p.dummy='still';p.home=[p.x,p.z]}return 1"); A.wait_for_timeout(700)
    # everybody into one private match of a round mode. Computer players stand still, unless calm is False
    def rounds(s, mode, gs, map, rules='{}', calm=True):
        A = gs[0]; A.evaluate("m=>X.net.play.send({m:'room',op:'create',mode:m})", mode); A.wait_for_function("m=>X.room&&X.room.mode===m", arg=mode); A.evaluate("([r,m])=>{X.net.play.send({m:'room',op:'set',map:m,rules:(0,eval)('('+r+')')})}", [rules, map]); A.wait_for_timeout(300)
        for g in gs[1:]: g.evaluate("c=>X.menu.join(c)", A.evaluate('X.room.code')); g.wait_for_function('X.room', timeout=15000)
        A.wait_for_function("n=>X.room.mem.length===n", arg=len(gs), timeout=15000)
        if calm: s.look("globalThis.CALM=1;if(!globalThis.IB){globalThis.IB=DZ.initBot;DZ.initBot=(m,p,o)=>{IB(m,p,{...o,dummy:'still'});p.home=[p.x,p.z]}}return 1")
        A.evaluate("()=>X.net.play.send({m:'room',op:'start'})")
        for g in gs: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=170000)
    # Creative, straight into one of its maps
    def creative(s, gs, map='under'):
        A = gs[0]; A.evaluate("m=>X.net.play.send({m:'room',op:'create',mode:'creative'})", map); A.wait_for_function("()=>X.room&&X.room.mode==='creative'"); A.evaluate("m=>X.net.play.send({m:'room',op:'set',map:m})", map); A.wait_for_timeout(300)
        for g in gs[1:]: g.evaluate("c=>X.menu.join(c)", A.evaluate('X.room.code')); g.wait_for_function('X.room', timeout=15000)
        A.evaluate("()=>X.net.play.send({m:'room',op:'start'})")
        for g in gs: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=170000)
    def done(s, name):
        n = s.look("return [...hub.clients.values()].map(c=>c.gd&&(c.gd.bN||0)+(c.gd.junk||c.gd.time||c.gd.reach||c.gd.flood?100:0)).filter(Boolean)"); s.ok(not n, 'the anti-cheat has nothing against honest players', n)
        errs = [e for e in ERR if 'net::' not in e]; s.ok(not errs, 'no errors in any browser', errs[:4]); bad = [l for l in s.log if 'rror' in l]; s.ok(not bad, 'no errors on the server', bad[:4]); print(f'{name}:', 'ALL PASSED' if not s.bad else f'{s.bad} FAILED', flush=True); s.sv.kill(); s.sv.wait(); os._exit(1 if s.bad else 0)
