# A keyboard player and a controller player in one private 1v1, on two browsers with internet delay. The controller is simulated.
import json
from browser import *
s = serve(); p = sync_playwright().start(); b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
bad = 0
def ok(c, t, i=''):
    global bad; print(('ok   ' if c else 'FAIL ') + t + ('' if c else f'  -> {str(i)[:600]}'), flush=True); bad += 0 if c else 1
CFG = "if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',shadows:0,aa:0,tex:0,dist:150,grass:0,vsync:true,fps:0},game:{tuned:true},audio:{master:0}}));"
LAG = "{const W=WebSocket,d=()=>45+Math.random()*20;window.WebSocket=class extends W{send(m){const n=performance.now(),t=this._o=Math.max(this._o||0,n+d());(this._oq=this._oq||[]).push(m);setTimeout(()=>{const x=this._oq.shift();if(this.readyState===1)super.send(x)},t-n)}set onmessage(f){const q=[];super.onmessage=e=>{const n=performance.now(),t=this._i=Math.max(this._i||0,n+d());q.push(e);setTimeout(()=>f(q.shift()),t-n)}}get onmessage(){return super.onmessage}};window.WebSocket.OPEN=1}"
PAD = "window.pads=[{id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:18},()=>({value:0,pressed:false})),vibrationActuator:{playEffect:()=>Promise.resolve()}}];navigator.getGamepads=()=>pads;window.B=(n,v)=>{const b=pads[0].buttons[n];b.value=+v;b.pressed=v>.5};window.AX=(...a)=>{pads[0].axes=a};"
def player(extra=''):
    c = b.new_context(viewport={'width': 480, 'height': 300}); c.add_init_script(CFG + LAG + extra); g = page(b, ctx=c); ready(g, 120000)
    g.evaluate("""()=>{X.main.stop=true;X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.resolve();const d=X.draw;X.draw=()=>{};
      setInterval(()=>{const n=performance.now();if(window.l0)X.main.frame(Math.min(.05,(n-l0)/1000));window.l0=n},8);
      window.wait=ms=>new Promise(r=>setTimeout(r,ms));window.tap=async(n,ms=70)=>{B(n,1);await wait(ms);B(n,0);await wait(60)};window.foe=()=>[...X.game.players.values()].find(p=>p.id!==X.game.id);
      window.mine=()=>[...X.game.w.pieces.values()].filter(p=>p.piece&&!p.world).map(p=>[p.type,p.ix,p.iy,p.iz,p.ax,p.dir,p.mask,p.mat].join(' ')).sort();
      window.face=()=>{const G=X.game,q=foe().a,s=DZ.shoulder(G.me,G.w),dx=q.x-s.x,dz=q.z-s.z;G.view.yaw=Math.atan2(-dx,-dz);G.view.pitch=Math.atan2(q.y+1.15-s.y,Math.hypot(dx,dz))}}"""); return g
K = player(); C = player(PAD); two = [K, C]; K.wait_for_timeout(500)
C.evaluate("tap(13,60)"); ok(C.evaluate("X.pad.on&&X.pad.type") == 'ps' and not K.evaluate('X.pad.on'), 'one plays with the controller, the other with the keyboard')
K.evaluate("()=>X.net.play.send({m:'room',op:'create',mode:'1v1'})"); K.wait_for_function('X.room', timeout=20000); code = K.evaluate('X.room.code'); C.evaluate("c=>X.net.joinCode(c)", code); K.wait_for_function('X.room&&X.room.mem.length===2', timeout=20000); C.evaluate("()=>X.net.play.send({m:'room',op:'ready',on:1})"); K.wait_for_timeout(700)
for i in range(6):
    K.evaluate("()=>{if(!X.game&&!X.loading)X.net.play.send({m:'room',op:'start'})}") # refused while somebody is not ready yet
    try: K.wait_for_function('X.game||X.loading', timeout=8000); break
    except Exception: C.evaluate("()=>X.net.play.send({m:'room',op:'ready',on:1})"); K.wait_for_timeout(600)
for g in two: g.wait_for_function('X.game&&X.game.ready&&X.game.players.size===2', timeout=120000)
for g in two: g.wait_for_function("X.game.phase==='fight'", timeout=60000)
ok(True, 'both are in the same match'); same = lambda: K.evaluate('mine()') == C.evaluate('mine()')
def agree(t=4000):
    e = time.time() + t / 1000
    while time.time() < e:
        if same(): return True
        K.wait_for_timeout(120)
    return False
x0 = K.evaluate('[foe().a.x,foe().a.z]'); C.evaluate("async()=>{AX(0,-1,0,0);await wait(900);AX(0,0,0,0);await wait(400)}"); q = C.evaluate('[X.game.me.x,X.game.me.z]'); K.wait_for_timeout(100); [K.wait_for_timeout(150) for _ in range(20) if abs(K.evaluate('foe().a.z') - q[1]) > .1]; x1 = K.evaluate('[foe().a.x,foe().a.z]'); ok(((x1[0] - x0[0]) ** 2 + (x1[1] - x0[1]) ** 2) ** .5 > 2 and abs(x1[0] - q[0]) + abs(x1[1] - q[1]) < .3, 'walking with the stick arrives on the other screen, at the same place', [x0, x1, q])
C.evaluate("tap(11)"); K.wait_for_timeout(350); cr = K.evaluate('foe().a.cr'); C.evaluate("tap(11)"); K.wait_for_timeout(350); ok(cr and not K.evaluate('foe().a.cr'), 'so does crouching')
C.evaluate("async()=>{const G=X.game;G.view.pitch=0;await tap(1);await tap(7);await wait(300);await tap(6);await wait(300);G.view.yaw+=1.57;await wait(60);await tap(5);await wait(200);await tap(4);await wait(300);await tap(14);G.view.yaw+=1.57;await wait(60);await tap(7);await wait(600)}"); ok(agree() and len(K.evaluate('mine()')) >= 4, 'everything built with the controller is the same for both', [K.evaluate('mine()'), C.evaluate('mine()')])
# somewhere with nothing in front, a wall of its own
ed = C.evaluate("""async()=>{const G=X.game;if(G.build)await tap(1);const to=Math.atan2(G.me.x,G.me.z);for(const a of [0,.8,-.8,1.6,-1.6,3.1]){const y=to+a,s=DZ.shoulder(G.me,G.w);if(G.w.cast(s.x,s.y,s.z,-Math.sin(y),0,-Math.cos(y),16).t>=15){G.view.yaw=y;break}}G.view.pitch=0;AX(0,-1,0,0);await wait(900);AX(0,0,0,0);await wait(400);const had=new Set(G.w.pieces.keys());await tap(1);await tap(7,40);await wait(500);if(G.build)await tap(1);let p=[...G.w.pieces.values()].find(p=>p.type==='wall'&&p.piece&&!p.world&&!had.has(p.id));if(!p)return [[false,0],[false,0],[false,0]];const at=(c,r)=>{for(let k=0;k<5;k++){const s=DZ.shoulder(G.me,G.w),x=p.ix*4+(p.ax?0:(c+.5)*4/3),y=p.iy*3.2+(r+.5)*3.2/3,z=p.iz*4+(p.ax?(c+.5)*4/3:0),dx=x-s.x,dy=y-s.y,dz=z-s.z;G.view.yaw=Math.atan2(-dx,-dz);G.view.pitch=Math.atan2(dy,Math.hypot(dx,dz))}};
  const out=[];for(const [c,r] of [[1,1],[0,1],[2,1]]){at(c,r);await wait(60);B(1,1);await wait(230);B(1,0);await wait(40);const e=!!G.edit&&G.edit.p.type==='wall';if(e)p=G.edit.p;at(c,r);await wait(40);B(7,1);await wait(70);B(7,0);await wait(50);await tap(1,50);await wait(150);out.push([e,p.mask])}return out}"""); ok(all(e[0] for e in ed) and ed[0][1] != 511 and ed[2][1] != ed[0][1] and agree(), 'three quick edits in a row arrive as well', [ed, K.evaluate('mine()'), C.evaluate('mine()')])
K.evaluate("async()=>{const G=X.game;G.view.pitch=0;for(const k of ['q','c']){dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+k.toUpperCase()}));dispatchEvent(new KeyboardEvent('keyup',{code:'Key'+k.toUpperCase()}));await wait(80);G.held.place=true;G.press('place');await wait(60);G.held.place=false;await wait(200)}G.exitBuild()}"); ok(agree(), 'and what the keyboard player builds', [K.evaluate('mine()'), C.evaluate('mine()')])
# shooting: the controller player walks up to the other and holds R2
C.evaluate("()=>{const G=X.game;if(G.build||G.edit)G.exitBuild();const i=G.inv.findIndex(v=>v&&v.k==='ar');G.slot(i<0?G.inv.findIndex(v=>v&&v.kind==='w'):i)}")
r = C.evaluate("""async()=>{const G=X.game,h=()=>foe().alive;const t0=performance.now();let hit=0;const on=G.msg;window.hits=0;const f=X.ui.dmg;X.ui.dmg=e=>{window.hits+=e[1];f(e)};while(performance.now()-t0<70000&&!window.over){face();const s=DZ.shoulder(G.me,G.w),q=foe().a,d=Math.hypot(q.x-s.x,q.z-s.z),y=G.view.yaw,p=G.view.pitch,c=G.w.cast(s.x,s.y,s.z,-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p),d);const see=c.t>=d-.6;if(see&&d<60){AX(0,d>14?-1:0,0,0);B(7,1)}else{B(7,0);AX(Math.sin(performance.now()/900)>.0?.6:-.6,-1,0,0);if(Math.random()<.02)await tap(0,60)}await wait(25);if(window.hits>=60)window.over=1}B(7,0);AX(0,0,0,0);X.ui.dmg=f;return window.hits}"""); ok(r >= 60, f'shots with R2 count on the server ({r} damage)', r)
errs = [e for e in ERR if 'favicon' not in e]; ok(not errs, 'no errors', errs[:3]); b.close(); p.stop(); s.kill(); print('crossplay:', 'ALL PASSED' if not bad else f'{bad} FAILED'); sys.exit(1 if bad else 0)
