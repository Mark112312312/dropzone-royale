# The gameplay upgrade, played with real keys and mouse: editing every piece, sights, movement settings, all modes and maps, practice.
from browser import *
s = serve(); fails = []; ONLY = sys.argv[1:]
def ok(name, cond, info=''):
    print(('  ok  ' if cond else ' FAIL ') + name + ('' if cond else '  -> ' + str(info)), flush=True)
    if not cond: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    c = b.new_context(viewport={'width': 1000, 'height': 560})
    c.add_init_script("if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',res:'native',shadows:0,aa:0,tex:0,dist:150,grass:0,vsync:true,fps:30,lens:false,glow:false}}))")
    g = page(b, ctx=c, offline=True); ready(g); E = g.evaluate; k = g.keyboard; W = g.wait_for_timeout
    FREE = "()=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(160,92,false);X.cam.aspect=innerWidth/innerHeight;X.cam.updateProjectionMatrix()};X.resize()}"
    E(FREE)
    def enter(mode, map=None):
        pick(g, mode, False)
        if map: g.click(f'#pg-modes .mcard[data-map="{map}"]'); W(80)
        g.click('#mplay')
    def live(): g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=90000); E(FREE); W(500)
    def leave(): E("()=>X.main.leave()"); g.wait_for_function('!X.game&&!document.getElementById("menu").hidden', timeout=60000); W(150)
    MY = "[...X.game.w.pieces.values()].filter(p=>!p.world)"
    AIM = """([i])=>{const G=X.game,e=G.edit;if(!e)return;const p=e.p,n=DZ.EDIT.GRID[p.type],c=(i%n+.5)/n,r=((i/n|0)+.5)/n,X0=p.ix*4,Y0=p.iy*3.2,Z0=p.iz*4;let x,y,z;if(p.type==='wall'){x=p.ax?X0:X0+c*4;z=p.ax?Z0+c*4:Z0;y=Y0+r*3.2}else{x=X0+c*4;z=Z0+r*4;y=Y0+(p.type==='cone'?.7:0);if(p.type==='ramp'){const[a,b]=DZ.DIR[e.base];y=Y0+1.6+(a*(c-.5)+b*(r-.5))*3.2}}for(let k=0;k<6;k++){const s=DZ.shoulder(G.me,G.w),dx=x-s.x,dy=y-s.y,dz=z-s.z;G.view.yaw=Math.atan2(-dx,-dz);G.view.pitch=Math.max(-1.45,Math.min(1.45,Math.atan2(dy,Math.hypot(dx,dz))));G.me.yaw=G.view.yaw;G.me.pitch=G.view.pitch}}"""
    def drag(*tiles):
        E(AIM, [tiles[0]]); W(130); g.mouse.down(); W(110)
        for t in tiles[1:]: E(AIM, [t]); W(130)
        g.mouse.up(); W(110)
    def tap(btn=0): E("b=>{const o={button:b,bubbles:true,cancelable:true},s=document.getElementById('stage');s.dispatchEvent(new MouseEvent('mousedown',o));s.dispatchEvent(new MouseEvent('mouseup',o))}", btn); W(120)
    def look(yaw, pitch): E("([a,b])=>{X.game.view.yaw=a;X.game.view.pitch=b}", [yaw, pitch]); W(120)

    if not ONLY or 'edit' in ONLY:
        print('editing with the mouse'); enter('creative'); live(); g.mouse.move(500, 280)
        def fresh(key, yaw=0, pitch=0):
            E("()=>{X.game.cancelEdit();X.game.exitBuild()}"); look(yaw, pitch); k.press(key); W(150); tap(); W(300); t = {'q': 'wall', 'v': 'floor', 'c': 'ramp', 'z': 'cone'}[key]; return E(MY + ".filter(p=>p.type===%r).pop()" % t + "?.id")
        PC = lambda i: E("i=>{const p=X.game.w.pieces.get(i);return p&&{mask:p.mask,dir:p.dir,door:p.door,type:p.type}}", i)
        w = fresh('q'); ok('a wall stands', w is not None and w < 1e9, w)
        def edit(i, *drags, how='g'):
            k.press('f'); W(220); got = E("X.game.edit&&X.game.edit.p.id")
            if got != i: return ('wrong piece', got, i)
            for d in drags: drag(*d)
            m = E("X.game.edit.mask"); k.press(how); W(320); return m
        F = 511
        for name, dr, want in [('window', [[4]], F & ~16), ('double window', [[3], [5]], F & ~40), ('large window', [[3, 4, 5]], F & ~56), ('left doorway', [[0, 3]], F & ~9), ('centre doorway', [[1, 4]], F & ~18), ('right doorway', [[2, 5]], F & ~36), ('four-tile corner', [[8, 7, 4, 5]], F & ~(256 | 128 | 16 | 32)), ('custom shape', [[0], [8], [4]], F & ~(1 | 256 | 16))]:
            r = edit(w, *dr); q = PC(w); ok('wall: ' + name, q and q['mask'] == want, (r, q)); k.press('f'); W(200); tap(2); W(80)
            if E("!!X.game.edit"): k.press('g'); W(250)
            if PC(w)['mask'] != F: ok('reset after ' + name, False, PC(w))
        k.press('f'); W(200); drag(4); drag(4); ok('clicking a chosen tile again unselects it', E("X.game.edit.mask") == F, E("X.game.edit.mask")); drag(3, 4); ok('the preview shows the new shape before it happens', E("X.game.prev.visible&&X.game.w.pieces.get(X.game.edit.p.id).mask") == F); k.press('y'); W(250); ok('Y cancels and nothing changes', PC(w)['mask'] == F and not E("!!X.game.edit"))
        k.press('f'); W(200); drag(4); k.press('f'); W(300); ok('F also confirms', PC(w)['mask'] == F & ~16, PC(w))
        E("()=>X.settings.set('game','editRelease',true)"); k.press('f'); W(200); drag(1); ok('confirm on release', PC(w)['mask'] == F & ~18 and not E("!!X.game.edit"), PC(w)); E("()=>X.settings.set('game','editRelease',false)")
        k.press('f'); W(200); drag(0); drag(2); drag(3); drag(5); drag(6); drag(7); drag(8); m = E("X.game.edit.mask"); k.press('g'); W(200); ok('removing every tile is refused with a reason', m != 0 and PC(w) or E("!!X.game.edit") and PC(w)['mask'] != 0, (m, PC(w))); k.press('y'); W(200)
        E("()=>{X.game.exitBuild()}"); look(1.57, 0); hold = lambda key, ms: (k.down(key), W(ms), k.up(key)); hold('w', 900)
        f = fresh('v', 0, -.35); r = edit(f, [0]); ok('floor: corner', PC(f) and PC(f)['mask'] == 14, (r, PC(f))); r = edit(f, [3]); ok('floor: diagonal', PC(f)['mask'] == 6, (r, PC(f))); r = edit(f, [0, 1]); ok('floor: custom', bin(PC(f)['mask']).count('1') in (1, 3), (r, PC(f)))
        E("()=>{X.game.exitBuild()}"); look(1.57, 0); hold('w', 1000); n = fresh('c', 0, 0); q0 = PC(n); ok('stairs stand', q0 and q0['mask'] == 3, q0)
        r = edit(n, [6, 3, 0]); ok('stairs: half width', PC(n)['mask'] in (1, 2), (r, PC(n))); r = edit(n, [6, 7, 8] if q0['dir'] == 0 else [0, 3, 6]); ok('stairs: turned to another direction', PC(n)['dir'] != q0['dir'], (r, q0, PC(n))); r = edit(n, [6, 3, 0, 1, 2]); ok('stairs: corner flight', PC(n)['mask'] in (4, 5), (r, PC(n))); r = edit(n, [6, 3, 0, 1, 2, 5, 8]); ok('stairs: U shape', PC(n)['mask'] in (6, 7), (r, PC(n)))
        k.press('f'); W(200); d0 = E("X.game.edit.dir"); k.press('r'); W(100); ok('R turns stairs while editing', E("X.game.edit.dir") == (d0 + 1) % 4); tap(2); ok('right click goes back to full stairs', E("X.game.edit.mask") == 3 and E("X.game.edit.dir") == q0['dir'], E("[X.game.edit.mask,X.game.edit.dir]")); k.press('g'); W(300); ok('and confirming keeps them', PC(n)['mask'] == 3, PC(n))
        E("()=>{X.game.exitBuild()}"); look(1.57, 0); hold('w', 1000); o = fresh('z', 0, -.2); r = edit(o, [0]); ok('roof: corner', PC(o) and PC(o)['mask'] == 14, (r, PC(o))); r = edit(o, [3]); ok('roof: diagonal', PC(o)['mask'] == 6, (r, PC(o))); g.screenshot(path=OUT + '/edit-roof.png')
        srv = E("()=>new Promise(r=>{r([...X.game.w.pieces.values()].filter(p=>!p.world&&p.id>=1e9).length)})"); ok('the server confirmed every piece', srv == 0, srv); leave()

    if not ONLY or 'aim' in ONLY:
        print('sights and weapons'); enter('creative'); live()
        E("()=>X.game.exitBuild()"); seen = {}
        for gun in E("Object.keys(DZ.WEAPONS)"):
            E("k=>X.game.act({a:'tool',op:'gun',k,r:2})", gun); W(330); cur = E("(()=>{const G=X.game,i=G.inv.findIndex(v=>v&&v.k===%r);return i})()" % gun)
            if cur < 0: seen[gun] = 'not given'; continue
            k.press(str(cur + 2)); W(420); z0 = E("X.cam.fov"); m0 = E("X.game.magNow()"); g.mouse.down(button='right'); W(620); z1 = E("X.cam.fov"); zm = E("X.game.view.zoom"); g.mouse.down(); W(160); g.mouse.up(); W(200); m1 = E("X.game.magNow()"); g.mouse.up(button='right'); W(160); mel = E("!!DZ.WEAPONS[%r].melee" % gun)
            seen[gun] = 'ok' if z1 < z0 - 3 and zm > .9 and m1 < m0 else (cur, round(z0), round(z1), zm, m0, m1)
        bad = {a: v for a, v in seen.items() if v != 'ok'}; ok('all %d guns: equip, aim, fire' % len(seen), not bad and len(seen) >= 20, bad); leave()

    if not ONLY or 'move' in ONLY:
        print('movement settings'); enter('creative'); live(); E("()=>X.game.exitBuild()"); V = "Math.hypot(X.game.me.vx,X.game.me.vz)"; set_ = lambda a, v: E("([a,v])=>X.settings.set('game',a,v)", [a, v]); look(0, 0)
        k.down('w'); W(900); run = E(V); k.up('w'); W(400); set_('sprintDef', True); k.down('w'); W(1100); v1 = E(V); k.down('Shift'); W(500); v2 = E(V); k.up('Shift'); k.up('w'); W(500); ok('sprint by default, sprint key slows down', v1 > run * 1.15 and v2 < v1 * .92, (run, v1, v2)); set_('sprintDef', False)
        set_('tSprint', True); k.down('w'); W(200); k.press('Shift'); W(900); v1 = E(V); k.up('w'); W(500); ok('toggle sprint', v1 > run * 1.15, (run, v1)); set_('tSprint', False); set_('autoSprint', True); look(3.14, 0); k.down('w'); W(2200); v1 = E(V); k.up('w'); W(500); ok('auto sprint', v1 > run * 1.15, (run, v1)); set_('autoSprint', False)
        set_('tCrouch', True); k.press('ControlLeft'); W(300); a = E("X.game.me.cr"); k.press('ControlLeft'); W(300); ok('toggle crouch', a and not E("X.game.me.cr")); set_('tCrouch', False); k.down('ControlLeft'); W(300); a = E("X.game.me.cr"); k.up('ControlLeft'); W(300); ok('hold to crouch', a and not E("X.game.me.cr"))
        set_('slideCrouch', False); k.down('Shift'); k.down('w'); W(1000); k.press('ControlLeft'); W(120); a = E("X.game.me.slide"); W(300); set_('slideCrouch', True); k.press('ControlLeft'); W(120); b2 = E("X.game.me.slide"); k.up('w'); k.up('Shift'); ok('crouch-to-slide can be turned off', not a > 0 and b2 > 0, (a, b2)); W(900)
        MV = "()=>dispatchEvent(new MouseEvent('mousemove',{movementX:100,movementY:0}))"
        def turn(): y = E("X.game.view.yaw"); E(MV); W(150); return abs(E("X.game.view.yaw") - y)
        t0 = turn(); E("()=>X.settings.set('mouse','sens',2)"); t1 = turn(); E("()=>X.settings.set('mouse','sens',1)"); E("()=>X.settings.set('mouse','x',.5)"); t2 = turn(); E("()=>X.settings.set('mouse','x',1)"); ok('sensitivity settings change turning', t1 > t0 * 1.8 and t2 < t0 * .6, (t0, t1, t2)); k.press('q'); W(150); E("()=>X.settings.set('mouse','build',.5)"); t3 = turn(); E("()=>X.settings.set('mouse','build',1)"); ok('building sensitivity', t3 < t0 * .6, t3); tap(); W(300); E("()=>{X.game.view.yaw=Math.round(X.game.view.yaw/(Math.PI/2))*Math.PI/2}"); W(100); k.press('f'); W(200); E("()=>X.settings.set('mouse','edit',.4)"); t4 = turn() if E("!!X.game.edit") else 9; E("()=>X.settings.set('mouse','edit',1)"); ok('editing sensitivity', t4 < t0 * .5, t4); k.press('y'); k.press('h')
        k.press('2'); W(400); g.mouse.down(button='right'); W(500); E("()=>X.settings.set('mouse','ads',.3)"); a = turn(); E("()=>X.settings.set('mouse','ads',.75)"); b2 = turn(); g.mouse.up(button='right'); ok('aiming sensitivity', a < b2 * .6, (a, b2)); leave()
        E("()=>new Promise(r=>setTimeout(r,200))")

    if not ONLY or 'save' in ONLY:
        print('every setting survives a refresh')
        want = E('''()=>{const S=X.settings,w={};for(const g of ['mouse','game','audio','video'])for(const k in S.DEF[g]){if(['preset','res','fps','tuned','mic','shadows','aa','dist','lens','ver'].includes(k))continue;const d=S.DEF[g][k];let v=typeof d==='boolean'?!d:typeof d==='number'?(k==='fov'?101:k==='diff'?2:k==='grass'?1:Math.round((d>.5?d-.2:d+.2)*100)/100):k==='aimView'?'shoulder':k==='reticle'?'#5dff7a':d;S.set(g,k,v);w[g+'.'+k]=S.v[g][k]}const keys=['edit','confirmEdit','resetEdit','cancelEdit','rotateEdit','slide'];keys.forEach((k,i)=>{S.bind(k,'F'+(i+6));w['binds.'+k]='F'+(i+6)});return w}''')
        W(400); g.reload(); ready(g); got = E("ks=>ks.map(k=>{const[g,q]=k.split('.');return X.settings.v[g][q]})", list(want)); bad = {k: (want[k], v) for k, v in zip(want, got) if want[k] != v}; ok('all %d settings and keys come back' % len(want), not bad and len(want) > 40, (len(want), bad))
        for t in ['video', 'audio', 'mouse', 'binds', 'game']:
            g.click('#nav-settings'); g.click('#st-' + t); W(80); g.click('#st-reset') if t != 'video' else None; W(80)
        ok('and reset returns the defaults', E("X.settings.v.binds.edit") == 'KeyF' and E("X.settings.v.game.fov") == E("X.settings.DEF.game.fov") and E("X.settings.v.mouse.ads") == .75); E(FREE)

    if not ONLY or 'modes' in ONLY:
        print('every mode on every map'); E("()=>{X.settings.set('game','diff',1)}")
        for mode in ['solo', 'duos', 'squads', 'zero', 'zerosq', 'buildfight', 'boxfight', 'zonewars', 'practice', 'creative']:
            pick(g, mode, False); maps = E("[...document.querySelectorAll('#pg-modes .mcard[data-map]')].map(c=>c.dataset.map)"); real = [m for m in maps if m not in ('vote', 'random')] or [None]; done = []
            for m in (real if mode in ('solo', 'buildfight', 'boxfight', 'zonewars') else real[:1]):
                enter(mode, m); live(); info = E("({id:X.game.map.id,n:X.game.players.size,ph:X.game.phase,t:X.game.team,b:X.game.rules.build})"); W(700); done.append(info['id']); good = (m is None or info['id'] == m) and E("X.game.alive")
                if mode.startswith('zero'): k.press('q'); W(150); good = good and not E("X.game.build")
                if not good: ok(f'{mode} on {m}', False, info)
                g.screenshot(path=f'{OUT}/mode-{mode}-{info["id"]}.png'); leave()
            ok(f'{mode} plays on {", ".join(done)}', len(set(done)) == len(done))
        enter('solo', 'vote'); g.wait_for_selector('#vote .mcard'); n = g.locator('#vote .mcard').count(); vote(g, 'frost'); live(); ok('map voting: the winning map loads', n == 4 and E("X.game.map.id") == 'frost', (n, E("X.game.map.id"))); leave(); enter('solo', 'random'); live(); ok('random map', E("X.game.map.id") in ['island', 'desert', 'frost', 'city']); leave()

    if not ONLY or 'practice' in ONLY:
        print('practice stations'); enter('practice'); live(); hold = lambda key, ms: (k.down(key), W(ms), k.up(key)); n0 = E("Object.keys(DZ.DRILLS).length"); st = E("X.game.map.drills.map(d=>d.k)"); ok('six stations on the island', sorted(st) == sorted(E("Object.keys(DZ.DRILLS)")) and n0 == 6, st)
        k.press('p'); W(300); g.screenshot(path=OUT + '/practice-panel.png'); txt = g.inner_text('#panel'); ok('the panel lists every station', all(E("k=>X.game.map.drills.find(d=>d.k===k).n", x) in txt for x in st), txt[:300]); k.press('p') ; W(150)
        for x in st:
            k.press('p'); W(200); g.click('#panel button:has-text("%s")' % E("k=>X.game.map.drills.find(d=>d.k===k).n", x)); W(500)
            if g.is_visible('#panel'): k.press('Escape'); W(100)
            k.press('e'); W(400); on = g.is_visible('#drill'); W(1700); ok('station ' + x + ' starts and shows its timer', on, g.inner_text('#prompt') if g.locator('#prompt').count() else ''); g.screenshot(path=f'{OUT}/drill-{x}.png')
        leave()
    b.close()
s.kill(); print('\n'.join(ERR[:10])); ok('no browser errors', not ERR); print('FAILED: ' + ', '.join(fails) if fails else 'all passed'); sys.exit(1 if fails else 0)
