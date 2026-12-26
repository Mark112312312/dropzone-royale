# Building and editing the way people play it, in a private room with a second player watching, and with internet delay.
# python3 test/building.test.py [one way delay in ms]
import random
from browser import *
MS = int(sys.argv[1]) if len(sys.argv) > 1 else 60; s = serve(); fails = []
def ok(name, cond, info=''):
    print(('  ok  ' if cond else ' FAIL ') + name + ('' if cond else '  -> ' + str(info)), flush=True)
    if not cond: fails.append(name)
# every message takes MS (and a little more or less) each way. The queue keeps them in order, as a real connection does
LAG = "{const W=WebSocket,d=()=>%d+Math.random()*%d;window.WebSocket=class extends W{send(m){const n=performance.now(),t=this._o=Math.max(this._o||0,n+d());(this._oq=this._oq||[]).push(m);setTimeout(()=>{const x=this._oq.shift();if(this.readyState===1)super.send(x)},t-n)}set onmessage(f){const q=[];super.onmessage=e=>{const n=performance.now(),t=this._i=Math.max(this._i||0,n+d());q.push(e);setTimeout(()=>f(q.shift()),t-n)}}get onmessage(){return super.onmessage}};window.WebSocket.OPEN=1}" % (MS, MS // 4 + 1)
CFG = "if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',shadows:0,aa:false,dist:150,grass:0,vsync:true,fps:0},audio:{mic:false,master:0}}))"
HANDS = """()=>{window.G=X.game;const G=X.game;G.view.pitch=0;
/* plays a script once per frame, without drawing: a hand on the keys and the mouse */
window.play=async(f,ms)=>{const R=X.ren,r=R.render;R.render=()=>{};X.main.stop=true;const t0=performance.now();let l=t0;try{while(performance.now()-t0<ms){await new Promise(q=>setTimeout(q,7));const n=performance.now();if(f&&f((n-t0)/1000)===false)break;X.main.frame(Math.min(.05,(n-l)/1000));l=n}}finally{R.render=r;if(f)for(const k in G.held)G.held[k]=0}};
window.wait=ms=>play(null,ms);window.key=c=>{dispatchEvent(new KeyboardEvent('keydown',{code:c,bubbles:true}))};window.up=c=>{dispatchEvent(new KeyboardEvent('keyup',{code:c,bubbles:true}))};window.tap=c=>{key(c);up(c)};
const st=document.getElementById('stage');window.down=b=>st.dispatchEvent(new MouseEvent('mousedown',{button:b||0,bubbles:true}));window.rise=b=>st.dispatchEvent(new MouseEvent('mouseup',{button:b||0,bubbles:true}));window.wheel=d=>st.dispatchEvent(new WheelEvent('wheel',{deltaY:d||120,bubbles:true,cancelable:true}));
window.mine=()=>[...G.w.pieces.values()].filter(p=>!p.world);window.at=(t,x,y,z,ax)=>mine().find(p=>p.type===t&&p.ix===x&&p.iy===y&&p.iz===z&&(ax===undefined||p.ax===ax));
window.count=()=>{const c={};for(const p of mine())c[p.type]=(c[p.type]||0)+1;return c};
/* turns the view so the crosshair is on a point */
window.look=(x,y,z)=>{for(let i=0;i<4;i++){const[s]=G.eyeRay(),dx=x-s.x,dy=y-s.y,dz=z-s.z;G.view.yaw=Math.atan2(-dx,-dz);G.view.pitch=Math.atan2(dy,Math.hypot(dx,dz))}};
/* tile c,r of a wall in the xy plane (ax 0) */
window.tile=(p,c,r)=>p.type==='wall'?[p.ix*4+(p.ax?0:(c+.5)*4/3),p.iy*3.2+(r+.5)*3.2/3,p.iz*4+(p.ax?(c+.5)*4/3:0)]:[p.ix*4+(c+.5)*2,p.iy*3.2+(p.type==='cone'?.7:0),p.iz*4+(r+.5)*2];
window.clear=async()=>{G.exitBuild();G.pre={};G.act({a:'tool',op:'clear'});await wait(500);await play(t=>!(G.me.ground&&G.me.y<1.5&&t>.4),9000)};
/* walks to the middle of the square it is in and stands still */
window.mid=async()=>{G.view.yaw=0;G.view.pitch=0;await play(t=>{const x=((G.me.x/4)%1+1)%1-.5,z=((G.me.z/4)%1+1)%1-.5;G.held.walk=1;G.held.right=x<-.05?1:0;G.held.left=x>.05?1:0;G.held.back=z<-.05?1:0;G.held.forward=z>.05?1:0;const go=G.held.right||G.held.left||G.held.back||G.held.forward;return !(!go&&t>.4&&Math.hypot(G.me.vx,G.me.vz)<.1)},5000)};
window.home=async()=>{await clear();if(Math.hypot(G.me.x,G.me.z)>45)await play(()=>{G.view.pitch=0;G.view.yaw=Math.atan2(G.me.x,G.me.z);G.held.forward=G.held.sprint=1;return Math.hypot(G.me.x,G.me.z)>25},15000);await mid();return [Math.floor(G.me.x/4),Math.floor(G.me.z/4)]};
/* what this player's game holds, ghosts and all */
window.all=()=>[...G.w.pieces.values()].filter(p=>!p.world).map(p=>[p.id,p.type,p.ix,p.iy,p.iz,p.ax,p.dir,p.mask,p.mat,p.owner,G.rising.has(p)?'growing':Math.round(p.hp)].join(' ')).sort();
window.set=(g,k,v)=>X.settings.set(g,k,v);}"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pages = []
    for n in ['Ann', 'Ben']:
        c = b.new_context(viewport={'width': 480, 'height': 300}); c.add_init_script(CFG); c.add_init_script(LAG); g = page(b, ctx=c); ready(g); g.evaluate("()=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(120,75,false);X.cam.aspect=1.6;X.cam.updateProjectionMatrix()};X.resize()}"); pages.append(g); g.evaluate("n=>X.net.home.send({m:'name',name:n})", n)
    A, B = pages; both = lambda js: [g.evaluate(js) for g in pages]; A.wait_for_timeout(800)
    pick(A, 'creative', False); A.evaluate("()=>X.net.play.send({m:'room',op:'make',mode:'creative'})") if False else pick(A, '1v1'); A.click('#mk'); A.wait_for_function('X.room'); code = A.inner_text('.code'); pick(B, '1v1'); B.fill('#jcode', code); B.click('#pg-room form button'); B.wait_for_function('X.room&&X.room.mem.length===2', timeout=8000)
    A.select_option('#r-mode', 'creative'); A.wait_for_timeout(500); A.select_option('#r-map', 'plot'); A.wait_for_timeout(300); A.click('#rstart')
    for g in pages: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=90000); g.evaluate(HANDS)
    ok('two players in one creative room', both('X.game.mode') == ['creative'] * 2 and all(n >= 2 for n in both('[...X.game.players.values()].filter(p=>!p.bot).length')), both('X.game.players.size')); print('  delay each way', MS, 'ms, ping shown', A.evaluate('X.net.ping&&X.net.ping()') if A.evaluate("typeof X.net.ping==='function'") else '')
    js = A.evaluate
    def same(name, wait=1500):
        for g in pages: g.evaluate("ms=>wait(ms)", wait // 2)
        for i in range(60):
            w = both('all()')
            if w[0] == w[1] and not any('growing' in x for x in w[0]): break
            for g in pages: g.evaluate("wait(300)")
        d = [x for x in w[0] if x not in w[1]][:4], [x for x in w[1] if x not in w[0]][:4]; ok('%s: both games hold the same %d builds' % (name, len(w[0])), w[0] == w[1] and len(w[0]) > 0, d); return w[0]

    print('fast building')
    r = js("async()=>{await home();const y=G.me.y,n=mine().length;await play(t=>{G.held.forward=G.held.sprint=1;if(t<.02){key('KeyC')}if(!G.dn){G.dn=1;down()}},4000);G.dn=0;rise();return [G.me.y-y,mine().length-n]}"); ok('ramp rush: %.0f m up with %d stairs in 4 s' % tuple(r), r[0] > 20, r)
    r = js("async()=>{await home();const y=G.me.y;let i=0,l=0;await play(t=>{G.held.forward=G.held.sprint=1;if(t<.02){tap('KeyC');down()}if(t-l>.09){l=t;tap(['KeyC','KeyQ','KeyX'][i++%3])}},4000);rise();return [G.me.y-y,count()]}"); ok('protected ramp rush: %.0f m up, %s' % (r[0], r[1]), r[0] > 20 and r[1].get('wall', 0) >= 6 and r[1].get('floor', 0) >= 5, r)
    N90 = """async o=>{await home();const y0=G.me.y;let turn=0,st=0,a=0,from=0,held=false;const lv=()=>(G.me.y-y0)/3.2,hold=v=>{if(v!==held){held=v;v?down():rise()}};tap('KeyC');hold(true);
     await play(t=>{G.held.forward=G.held.sprint=1;G.held.jump=0;hold(st>1||(st===1&&G.build!=='ramp')||t<.05);const u=t-a;
      if(st===0){if(G.build!=='ramp')tap('KeyC');if(lv()>turn+.70){st=1;a=t;from=G.view.yaw}else if(u>2.5)return false}
      else if(st===1){G.held.jump=u<.08?1:0;const k=Math.min(1,Math.max(0,(u-o.wait)/o.turn));G.view.yaw=from+k*Math.PI/2*o.dir;if(u>o.wait*.6&&G.build==='ramp'&&k<1)tap('KeyX');if(k>=1){st=2;a=t;tap('KeyQ')}}
      else if(st===2){if(u>o.tap){st=3;a=t;tap('KeyC')}}
      else{if(u>.05&&G.me.ground){turn++;st=0;a=t}else if(u>1.2)return false}
      if(turn>=o.n)return false},o.n*2200);const T=(performance.now()/1000);hold(false);return [turn,lv(),count()]}"""
    for d in (1, -1):
        t0 = time.time(); r = js(N90, dict(n=6, dir=d, wait=.16, turn=.14, tap=.06)); tries = 1
        while r[0] < 6 and tries < 3: r = js(N90, dict(n=6, dir=d, wait=.16, turn=.14, tap=.06)); tries += 1 # a script has no eyes: now and then it steps off its own tower
        ok('90s to the %s: %d of 6 turns, %.1f levels up' % ('left' if d > 0 else 'right', r[0], r[1]), r[0] == 6 and r[1] > 5, r)
    same('90s')
    r = js("async()=>{const c=await home();tap('KeyQ');down();const t0=performance.now();await play(t=>{G.view.yaw=Math.min(6.2,t*9)},700);tap('KeyC');await wait(60);rise();const n=[at('wall',c[0],0,c[1],0),at('wall',c[0],0,c[1]+1,0),at('wall',c[0],0,c[1],1),at('wall',c[0]+1,0,c[1],1)].filter(Boolean).length;return [n,count()]}"); ok('box up: walls on all four sides in 0.7 s by turning with the button held', r[0] == 4, r)
    js(N90, dict(n=4, dir=1, wait=.16, turn=.14, tap=.06)); js('G.me.y') > 8 or js(N90, dict(n=4, dir=1, wait=.16, turn=.14, tap=.06)); r = js("""async()=>{const y0=0;G.exitBuild();await play(t=>{G.held.forward=G.held.sprint=1;G.held.jump=t<.1?1:0;return !(G.me.vy<-6)},3000);const y=G.me.y,vy=G.me.vy;G.view.pitch=-1.2;tap('KeyX');down();await play(t=>!G.me.ground,2500);rise();await wait(500);return [y-y0,vy,G.me.y-y0,G.me.ground]}"""); ok('falling: a floor built under you in mid air catches you %.0f m up' % r[2], r[3] and r[2] > 2.5 and r[0] > 8, r)
    r = js("""async()=>{const c=await home();/* the other player's ramp stands in front, I am lower: side ramp, wall and roof over his */await play(t=>{G.held.forward=G.held.sprint=1;if(t<.02){tap('KeyC');down()}},900);const y1=G.me.y;down();await play(t=>{G.held.forward=G.held.sprint=1;G.held.right=t<.5?1:0;const k=Math.floor(t/.1);if(k!==G.kk){G.kk=k;tap(['KeyC','KeyX','KeyQ','KeyC'][k%4])}},2500);rise();return [y1,G.me.y,count()]}"""); ok('high ground retake: sidestep and climb on, from %.0f to %.0f m' % (r[0], r[1]), r[1] > r[0] + 6 and r[2].get('ramp', 0) >= 4, r)
    r = js("async()=>{await home();const L=[];tap('KeyQ');await wait(30);const RR=X.ren.render;X.ren.render=()=>{};for(const k of ['KeyX','KeyC','KeyZ','KeyQ']){const t=performance.now();tap(k);X.main.frame(.001);L.push([G.build,G.ghost.visible,performance.now()-t])}X.ren.render=RR;return L}"); ok('switching pieces changes the blueprint in the same frame', [x[0] for x in r] == ['floor', 'ramp', 'cone', 'wall'] and all(x[2] < 30 for x in r), r)

    print('editing')
    # builds a wall in front, opens the grid with F, drags over tiles with the mouse and confirms with F
    js("""()=>{window.wallAhead=async()=>{const c=await home();G.view.yaw=0;G.view.pitch=0;tap('KeyQ');down();await wait(40);rise();await wait(60);return at('wall',c[0],0,c[1],0)};
    window.drag=async(p,L,ms=25)=>{let first=true;for(const[c,r]of L){look(...tile(p,c,r));if(first){down();first=false}await wait(ms)}rise();await wait(12)};
    window.edit=async(p,L,ms)=>{look(...tile(p,...L[0]));tap('KeyF');await wait(10);if(!G.edit||G.edit.p!==p)return 'no edit opened';await drag(p,L,ms);if(G.edit)tap('KeyF');await wait(10);return G.edit?'still open: '+G.edit.bad:p.mask}}""")
    FULL = 511; M = lambda *t: FULL & ~sum(1 << (r * 3 + c) for c, r in t)
    for name, L in dict(window=[[1, 1]], door=[[1, 0], [1, 1]], double_window=[[0, 1], [2, 1]], half_wall=[[0, 1], [1, 1], [2, 1], [2, 2], [1, 2], [0, 2]], corner=[[2, 2], [1, 2], [2, 1]], arch=[[0, 0], [1, 0], [1, 1], [0, 1]]).items():
        r = js("async a=>{const p=await wallAhead();if(!p)return 'no wall';if(a.two){look(...tile(p,...a.L[0]));tap('KeyF');await wait(10);await drag(p,[a.L[0]]);await drag(p,[a.L[1]]);tap('KeyF');await wait(10);return p.mask}return edit(p,a.L)}", {'L': L, 'two': name == 'double_window'}); ok(name.replace('_', ' ') + ' edit', r == M(*map(tuple, L)), (r, M(*map(tuple, L))))
    same('arch')
    r = js("""async()=>{const p=await wallAhead(),a=await edit(p,[[1,0],[1,1]]);G.exitBuild();const z=G.me.z;look(p.ix*4+2,1.6,p.iz*4);await play(()=>{G.held.forward=1},1300);return [a,z,G.me.z,p.iz*4]}"""); ok('walking through a door edit', r[2] < r[3] - 1 < r[1], r)
    r = js("""async()=>{const p=await wallAhead(),a=await edit(p,[[0,0],[1,0],[1,1],[0,1]]);G.exitBuild();const s=(x,y)=>{const h=G.w.cast(p.ix*4+x,y,p.iz*4+1.5,0,0,-1,3);return h.ref!==p};return [s(1.33,1.9),s(1.33,.5),s(.12,2.05),s(2.55,2.05),s(1.33,2.3),s(3.4,1)]}"""); ok('shots pass through the arch and stop at its round shoulders', r == [True, True, False, False, False, False], r)
    r = js("""async()=>{set('game','editRelease',true);set('game','scrollReset','edit');const out=[];const p=await wallAhead();for(let i=0;i<5;i++){look(...tile(p,1,1));const t=performance.now();tap('KeyF');await wait(8);await drag(p,[[1,1]],14);const a=p.mask,ta=performance.now()-t;tap('KeyF');await wait(8);wheel();await wait(8);out.push([a,p.mask,!!G.edit,Math.round(ta),Math.round(performance.now()-t)])}return out}"""); ok('edit, then scroll reset, five times in a row without waiting (%s ms per round)' % [x[4] for x in r], all(x[0] == M((1, 1)) and x[1] == FULL and not x[2] for x in r), r)
    same('scroll reset', 1000)
    r = js("""async()=>{set('game','scrollReset','any');const p=await wallAhead();await edit(p,[[1,1]]);const a=p.mask;look(...tile(p,1,1));wheel();const b=p.mask;await wait(400);const c=p.mask;set('game','scrollReset','edit');return [a,b,c]}"""); ok('scroll reset without opening the grid', r == [M((1, 1)), FULL, FULL], r)
    r = js("""async()=>{set('game','resetRelease',true);const p=await wallAhead();await edit(p,[[1,1]]);const a=p.mask;look(...tile(p,1,1));tap('KeyF');await wait(8);const k=X.settings.v.binds.resetEdit;if(k.startsWith('Mouse'))down(+k[5]);else key(k);const mid=[p.mask,!!G.edit];if(k.startsWith('Mouse'))rise(+k[5]);else up(k);await wait(8);const o=[a,mid,p.mask,!!G.edit,k];set('game','resetRelease',false);return o}"""); ok('reset confirms when the key is let go', r[0] == M((1, 1)) and r[1] == [M((1, 1)), True] and r[2] == FULL and not r[3], r)
    # double and triple edits: a box, and one after the other through its walls
    r = js("""async()=>{const c=await home();tap('KeyQ');down();await play(t=>{G.view.yaw=Math.min(6.2,t*9)},700);tap('KeyC');rise();G.exitBuild();await wait(350);const W=[at('wall',c[0],0,c[1],0),at('wall',c[0]+1,0,c[1],1),at('wall',c[0],0,c[1]+1,0)];if(!W.every(Boolean))return 'no box '+JSON.stringify(count());const t=performance.now(),o=[];for(const w of W)o.push(await edit(w,[[1,0],[1,1]],14));return [o,Math.round(performance.now()-t)]}"""); D = M((1, 0), (1, 1)); ok('double and triple edit: three walls opened in a row (%s ms)' % (r[1] if isinstance(r, list) else ''), isinstance(r, list) and r[0] == [D, D, D], r); same('triple edit', 1000)
    r = js("""async()=>{await wait(1100);const c=await home();G.view.pitch=0;tap('KeyQ');await wait(1000);tap('KeyF');await wait(20);if(!G.edit||!G.edit.p.pre)return 'no pre-edit';await drag(G.edit.p,[[1,0],[1,1]]);if(G.edit)tap('KeyF');await wait(20);down();await wait(30);rise();const a=mine().map(p=>p.mask);G.view.yaw=Math.PI;await wait(40);down();await wait(30);rise();await wait(500);return [a,mine().map(p=>p.mask)]}"""); ok('pre-edit: the next walls come out as doors', r == [[D], [D, D]], r); w = same('pre-edit', 800)
    r = js("""async()=>{set('game','noPre',true);G.exitBuild();await wait(1100);await home();tap('KeyQ');await wait(1000);tap('KeyF');await wait(30);const a=!!G.edit;set('game','noPre',false);G.endEdit();return a}"""); ok('pre-edits can be turned off', r is False, r)
    r = js("""async()=>{set('game','quickBuild',true);const c=await home();key('KeyQ');await play(t=>{G.view.yaw=Math.min(6.2,t*9)},700);up('KeyQ');const n=count().wall||0;await wait(300);G.view.yaw=.8;const m=count().wall||0;set('game','quickBuild',false);return [n,m]}"""); ok('automatic build confirmation: holding the piece key builds, letting go stops', r[0] >= 4 and r[1] == r[0], r)
    r = js("""async()=>{const c=await home();G.view.pitch=-.9;tap('KeyX');down();await wait(40);rise();await wait(80);const f=mine().find(p=>p.type==='floor');const a=await edit(f,[[0,0]],20);G.view.pitch=0;G.view.yaw=0;tap('KeyC');down();await wait(40);rise();await wait(120);const s=mine().find(p=>p.type==='ramp');const mask=s&&s.mask;const d0=s&&s.dir;return [a,mask,d0]}"""); ok('floor quarter edit', r[0] == 14 or r[0] in (13, 11, 7), r)

    print('two players building at once')
    # both build, edit, reset and break at the same time. Afterwards everything must be the same in both games, and in a game that joins afresh
    WILD = """async o=>{G.act({a:'tool',op:'clear'});await wait(300);let seed=o.seed;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,K=['KeyQ','KeyX','KeyC','KeyZ'];let l=0,e=0,x=0;const S={put:0,ed:0,rs:0,hit:0};down();
     await play(t=>{G.held.forward=R()<.96?1:0;G.held.sprint=1;G.held.jump=R()<.03?1:0;G.view.yaw+=(R()-.48)*.12;G.view.pitch=Math.max(-.9,Math.min(.5,G.view.pitch+(R()-.5)*.12));if(t-l>.08){l=t;tap(K[Math.floor(R()*4)]);G.held.place=1}
      if(t-e>.11){e=t;const M=mine().filter(p=>p.owner===G.id&&Math.hypot((p.ix+.5)*4-G.me.x,(p.iz+.5)*4-G.me.z)<7),p=M[Math.floor(R()*M.length)];if(p){for(let i=0;i<2;i++){const F=DZ.FULL[p.type],m=i?F:p.type==='wall'?[511&~16,511&~18,511&~27,511&~56,511&~416][Math.floor(R()*5)]:p.type==='ramp'?1+Math.floor(R()*2):[14,13,11,7,12][Math.floor(R()*5)];if(!DZ.EDIT.check(p.type,m,p.dir)&&m!==p.mask){const was=p.mask;if(p.id>=1e9)p.want={mask:m,dir:p.dir};else G.sendEdit(p,m,p.dir);G.applyEdit(p,m,p.dir,was,m===F);i?S.rs++:S.ed++}if(R()<.5)break}}}
      },o.ms);rise();S.put=G.nonce;G.exitBuild();return S}"""
    for g, sd in zip(pages, (11, 77)): g.evaluate("a=>{window.res=null;("+WILD+")(a).then(r=>window.res=r,e=>window.res=String(e.stack))}", dict(seed=sd, ms=9000))
    for g in pages: g.wait_for_function('window.res', timeout=60000)
    r = both('res'); print('  Ann', r[0], ' Ben', r[1]); w = same('wild building', 2500); ok('nothing is left over as a ghost', both('X.game.ghosts.size') == [0, 0], both('X.game.ghosts.size')); ok('no two builds in one place', len({tuple(x.split()[1:6]) for x in w}) == len(w))
    # breaking: Ben shoots Ann's and his own builds with explosions of the creative tools, both see the same rest
    n0 = len(w); B.evaluate("""async()=>{G.slot(-1);await play(t=>{const L=mine().map(p=>[p,Math.hypot((p.ix+.5)*4-G.me.x,((p.iy+.5)*3.2-G.me.y-1)*4,(p.iz+.5)*4-G.me.z)]).sort((a,b)=>a[1]-b[1]);if(!L.length)return false;const p=L[0][0];look((p.ix+(p.type==='wall'&&p.ax?0:.5))*4,p.iy*3.2+(p.type==='wall'||p.type==='ramp'?1.6:.05),(p.iz+(p.type==='wall'&&!p.ax?0:.5))*4);G.held.forward=L[0][1]>2.2?1:0;G.held.fire=1},9000)}"""); w = same('after breaking', 2500); ok('breaking took builds away in both games (%d -> %d)' % (n0, len(w)), len(w) < n0, n0)
    B.reload(); ready(B); B.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=90000); B.evaluate("()=>{X.freeLook=true}"); B.evaluate(HANDS); fresh = B.evaluate('all()'); a = js('all()'); hp = lambda L: sorted(x.rsplit(' ', 1)[0] for x in L); ok('a game that loads everything again from the server has the same %d builds' % len(a), hp(fresh) == hp(a), ([x for x in hp(fresh) if x not in hp(a)][:4], [x for x in hp(a) if x not in hp(fresh)][:4]))
    b.close()
s.kill(); print('\n'.join(ERR[:10])); ok('no browser errors', not ERR); print('FAILED: ' + ', '.join(fails) if fails else 'all passed'); sys.exit(1 if fails else 0)
