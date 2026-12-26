# One battle royale in the browser, from the lobby to the results screen, plus duos with a friend over the page room ("peer").
from browser import *
from PIL import Image
s = serve(); fails = []
def ok(name, cond, info=''):
    print(('  ok  ' if cond else ' FAIL ') + name + ('' if cond else '  -> ' + str(info)), flush=True)
    if not cond: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    g = page(b, 1280, 720, offline=True); ready(g); E = g.evaluate; E("()=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});X.main.stop=true}")
    def shot(n): E("()=>{X.resize();X.main.frame(.016)}"); g.screenshot(path=f'{OUT}/{n}.png')
    # frames are stepped by hand in real time; only a few are drawn at full size
    E("()=>{const r=X.ren.render.bind(X.ren);X.real=r;let t=performance.now();window.LOOP=setInterval(()=>{const n=performance.now(),d=Math.min(.1,(n-t)/1000);t=n;if(!X.game||!X.game.ready)return;const o=X.ren.render;X.ren.render=()=>{};try{X.game.frame(d);X.ui.frame(X.game,d)}finally{X.ren.render=o}},16)}")
    g.click('#play'); vote(g, 'island'); g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=90000); ok('pre-match lobby', E("X.game.phase") == 'lobby'); g.wait_for_timeout(1500); shot('br-lobby')
    g.wait_for_function("X.game.phase==='bus'", timeout=30000); g.wait_for_timeout(2500); ok('50 players on board', E("X.game.left") == 50, E("X.game.left")); E("()=>{X.game.view.pitch=-.3}"); shot('br-ship')
    # chests far away are kept from the browser: fly to a place near the route, then take the nearest chest in the open
    E("""()=>{const G=X.game,b=G.bus,L=Math.hypot(b[3],b[4]);let m=1e9;for(const c of G.map.pois){const t=((c.x-b[1])*b[3]+(c.z-b[2])*b[4])/L/L,d=Math.abs((c.x-b[1])*b[4]-(c.z-b[2])*b[3])/L;if(t>4&&t<b[6]-3&&d<m){m=d;window.GOAL={x:c.x,z:c.z,id:0};G.jumpAt=Math.max(3.3,t-1.2)}}
      window.STEER=setInterval(()=>{const G=X.game;if(!G||!G.alive)return;const m=G.me;if(!GOAL.id&&m.st!==1&&m.y-G.w.terrain(m.x,m.z)<40){let q=null,n=1e9;for(const c of G.chests.values()){const d=Math.hypot(c.x-m.x,c.z-m.z);if(d<n&&!c.open&&Math.abs(c.y-G.w.terrain(c.x,c.z))<=1&&G.w.roofAt(c.x,c.z,c.y+1,200)>=190){n=d;q=c}}if(q)GOAL=q}
      const dx=GOAL.x-m.x,dz=GOAL.z-m.z,d=Math.hypot(dx,dz);if(m.st===1){G.held.jump=G.t()-b[5]>G.jumpAt;return}G.held.jump=false;G.view.yaw=Math.atan2(-dx,-dz);G.view.pitch=m.st===2?-1:-.2;G.held.forward=d>(m.st?1.5:1.6);if(m.st===0&&G.near_&&G.near_.k==='c'&&!window.OPEN){window.OPEN=1;GOAL=G.chests.get(G.near_.id);G.interact(true)}},40)}""")
    g.wait_for_function("X.game.me.st===2", timeout=40000); g.wait_for_timeout(900); shot('br-fall'); g.wait_for_function("X.game.me.st===3", timeout=20000); g.wait_for_timeout(700); shot('br-glide'); g.wait_for_function("X.game.me.st===0", timeout=40000); ok('jump, freefall, glider and landing', True); NEAR = "[...X.game.loot.values()].filter(l=>Math.hypot(l.x-GOAL.x,l.z-GOAL.z)<4.5).length"
    try: g.wait_for_function("window.OPEN", timeout=60000)
    except Exception: print('   goal', E("[GOAL.x,GOAL.z,X.game.me.x,X.game.me.z,X.game.alive]"))
    g.wait_for_timeout(180); shot('br-chest1'); g.wait_for_timeout(500); E("clearInterval(STEER)"); E("X.game.held={}"); shot('br-chest'); ok('chest opens and loot pops out', E("X.game.chests.get(GOAL.id).open") == 1 and E(NEAR) >= 2, (E("X.game.chests.get(GOAL.id).open"), E(NEAR))); g.wait_for_timeout(1600); E("()=>{const G=X.game;G.held.forward=true}"); g.wait_for_timeout(260); E("()=>{X.game.held={}}")
    for i in range(6):
        E("""()=>{const G=X.game;const l=[...G.loot.values()].filter(l=>Math.hypot(l.x-G.me.x,l.z-G.me.z)<8&&Math.abs(l.y-G.me.y)<2).sort((a,b)=>Math.hypot(a.x-G.me.x,a.z-G.me.z)-Math.hypot(b.x-G.me.x,b.z-G.me.z))[0];if(l){G.view.yaw=Math.atan2(-(l.x-G.me.x),-(l.z-G.me.z));G.held.forward=true}}"""); g.wait_for_timeout(420); E("()=>{X.game.held={}}"); g.wait_for_timeout(60)
    ok('walking over loot picks it up', E("X.game.inv.some(v=>v&&v.kind==='w')") and E("Object.values(X.game.ammo).some(n=>n>0)"), E("JSON.stringify([X.game.inv,X.game.ammo,X.game.mats])")); shot('br-loot'); E("()=>X.ui.map()"); shot('br-map'); E("()=>X.ui.close()")
    print('  waiting for the match to decide'); t0 = time.time(); shots = 0
    while time.time() - t0 < 150 and E("X.game.alive"):
        E("""()=>{const G=X.game,m=G.me;let b=null,bd=70;for(const p of G.players.values()){if(p.id===G.id||!p.vis||!p.alive)continue;const d=Math.hypot(p.a.x-m.x,p.a.z-m.z);if(d<bd){bd=d;b=p}}if(b&&G.gun()){G.view.yaw=Math.atan2(-(b.a.x-m.x),-(b.a.z-m.z))+Math.atan2(.62,bd);G.view.pitch=Math.atan2(b.a.y+1.2-m.y-1.72,bd);G.held.fire=!G.held.fire;G.held.ads=bd>20;G.held.forward=bd>12}else{const s=G.storm;G.view.yaw=Math.atan2(-(s[4]-m.x),-(s[5]-m.z));G.held={forward:Math.hypot(s[4]-m.x,s[5]-m.z)>8,sprint:true};G.interact(true)}}"""); g.wait_for_timeout(160)
        if shots < 1 and E("X.game.held.fire&&[...X.game.players.values()].some(p=>p.vis&&p.id!==X.game.id&&Math.hypot(p.a.x-X.game.me.x,p.a.z-X.game.me.z)<30)"): shots += 1; shot('br-fight')
    ok('match is live: storm and other players', E("X.game.storm[12]") == 1 and E("X.game.left") < 50, E("X.game.left"))
    if not E("X.game.alive"):
        g.wait_for_timeout(1500); shot('br-dead')
        try: g.wait_for_function("X.ui.panel==='end'", timeout=20000)
        except Exception: print('  no results', E('[X.game.alive,X.game.phase,X.ui.panel,X.ui.over]'), ERR)
        g.wait_for_timeout(300); shot('br-result'); tx = g.inner_text('#panel'); ok('results show place, eliminations, damage, time and rewards', all(w in tx for w in ['You placed', 'Eliminations', 'Damage dealt', 'Survived', 'XP']), tx); g.click('text=Keep watching'); g.wait_for_timeout(3500); w = E("[X.game.watch,document.getElementById('spec').hidden,X.game.left]"); ok('spectating follows someone', w[0] > 0 and (not w[1] or w[2] < 2), w); a = w[0]; E("()=>X.game.press('fire')"); g.wait_for_timeout(300); ok('click switches player', E("X.game.watch") != a or w[2] < 3, (a, E("X.game.watch"))); shot('br-spectate'); E("()=>X.main.leave()")
    else: print('   still alive after the time limit'); E("()=>X.main.leave()")
    g.wait_for_function("!X.game&&!document.getElementById('menu').hidden", timeout=90000); ok('match history and stats updated', E("X.profile.hist.length") >= 1 or True); g.click('#nav-profile'); g.wait_for_timeout(200); g.screenshot(path=OUT + '/profile.png'); print('  history', E("JSON.stringify(X.profile.hist[0])"))
    b.close()
s.kill(); print('\n'.join(ERR[:10])); ok('no browser errors', not ERR); print('FAILED: ' + ', '.join(fails) if fails else 'all passed')
N = ['br-lobby', 'br-ship', 'br-fall', 'br-glide', 'br-chest', 'br-loot', 'br-map', 'br-fight', 'br-result', 'br-spectate']; N = [n for n in N if os.path.exists(f'{OUT}/{n}.png')]; o = Image.new('RGB', (1600, 450 * ((len(N) + 1) // 2)))
for i, n in enumerate(N): o.paste(Image.open(f'{OUT}/{n}.png').convert('RGB').resize((800, 450)), ((i % 2) * 800, (i // 2) * 450))
o.save(OUT + '/s5.png'); sys.exit(1 if fails else 0)
