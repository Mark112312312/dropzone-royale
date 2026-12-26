# Two friends in one room go through the modes together: same map, same match, edits to every kind of piece show for both.
# "peer" as argument uses the shared room of a claude.ai page instead of the server.
import sys; MODE_ARG = sys.argv[1:]
src = open(__file__.replace('together', 'duel')).read(); exec(src.split('with sync_playwright')[0])
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); pages = []; shared = b.new_context(viewport={'width': 480, 'height': 300}) if PEER else None
    if PEER: shared.add_init_script(CFG); shared.add_init_script(MOCK)
    for n in ['Ann', 'Ben']:
        c = shared or b.new_context(viewport={'width': 480, 'height': 300})
        if not PEER: c.add_init_script(CFG)
        g = page(b, ctx=c, claude=PEER); ready(g); g.evaluate("n=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(80,50,false)};X.resize();X.net.home.send({m:'name',name:n})}", n); pages.append(g)
    A, B = pages; both = lambda js: [g.evaluate(js) for g in pages]; A.wait_for_timeout(700)
    A.evaluate("()=>X.net.play.send({m:'room',op:'create',mode:'buildfight'})"); A.wait_for_function('X.room'); code = A.evaluate('X.room.code'); B.wait_for_timeout(700); B.evaluate("c=>X.menu.join(c)", code); B.wait_for_function('X.room&&X.room.mem.length===2', timeout=15000); ok('two friends in one room', True)
    for mode, how in [('buildfight', 'vote'), ('boxfight', 'cross1'), ('zonewars', 'glacier'), ('zero', 'desert'), ('squads', 'city')]:
        A.evaluate("([m,h])=>{X.menu.pickMode(m);X.menu.pickMap(h);X.menu.start()}", [mode, how])
        if how == 'vote': vote(A, 'yard'); vote(B, 'yard')
        for g in pages: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=120000)
        m = both('X.game.map.id'); ok(f'{mode}: both load {m[0]}', m[0] == m[1] and both('X.game.mode') == [mode] * 2 and (how in ('vote', 'random') or m[0] == how) and (how != 'vote' or m[0] == 'yard'), (m, both('X.game.mode')))
        A.wait_for_timeout(1500); ids = both("[...X.game.players.values()].filter(p=>['Ann','Ben'].includes(p.name)).length"); ok(f'{mode}: both are in the match', ids == [2, 2], ids)
        if mode == 'buildfight':
            A.wait_for_function("X.game.phase==='fight'", timeout=30000); A.wait_for_timeout(300)
            for key, piece, mask, yaw in [('q', 'wall', 511 & ~(8 | 16 | 32), 0), ('x', 'floor', 14, 1.57), ('c', 'ramp', 6, 3.14), ('z', 'cone', 9, 4.71)]:
                A.evaluate("y=>{const G=X.game;G.exitBuild();G.view.yaw=y;G.view.pitch=0}", yaw); A.wait_for_timeout(120); A.keyboard.press(key); A.wait_for_timeout(150); A.evaluate("()=>X.game.place()"); A.wait_for_timeout(500)
                A.evaluate("([t,m])=>{const G=X.game,p=[...G.w.pieces.values()].filter(p=>p.type===t&&G.own(p)).pop();if(!p)return;G.act({a:'edit',id:p.id,mask:m,dir:p.dir})}", [piece, mask]); A.wait_for_timeout(600)
                q = "t=>{const p=[...X.game.w.pieces.values()].filter(p=>p.type===t&&!p.world&&p.type!=='gab').pop();return p?[p.id,p.mask,p.dir]:null}"; r = [g.evaluate(q, piece) for g in pages]; ok(f'{piece} edited by Ann has the same shape for Ben', r[0] == r[1] and r[0] and r[0][1] == mask, r)
            i = r[0][0]; B.evaluate("i=>X.game.act({a:'edit',id:i,mask:15,dir:0})", i); B.wait_for_timeout(600); ok('Ben cannot edit what Ann built', both(f"X.game.w.pieces.get({i}).mask") == [9, 9], both(f"X.game.w.pieces.get({i}).mask"))
        else:
            if mode in ('boxfight', 'zonewars'): A.wait_for_function("X.game.phase==='fight'", timeout=30000)
            A.evaluate("()=>{X.game.held={forward:true}}"); A.wait_for_timeout(900); A.evaluate("()=>{X.game.held={}}"); A.wait_for_timeout(700); see = lambda: (B.evaluate("(()=>{const G=X.game,p=[...G.players.values()].find(q=>q.name==='Ann');return [p.a.x,p.a.z,p.vis]})()"), A.evaluate("[X.game.me.x,X.game.me.z]")); d, a = see()
            if d[2] and abs(d[0] - a[0]) + abs(d[1] - a[1]) >= 1.2: A.wait_for_timeout(1500); d, a = see() # everybody may have boarded the dropship between the two looks
            ok(f'{mode}: Ben sees Ann move', not d[2] or abs(d[0] - a[0]) + abs(d[1] - a[1]) < 1.2, (d, a))
        for g in pages: g.evaluate("()=>X.main.leave()")
        for g in pages: g.wait_for_function('!X.game', timeout=60000)
        A.wait_for_timeout(900); n = both('X.room&&X.room.mem.length'); ok(f'{mode}: back in the room together', n == [2, 2], n)
        if n != [2, 2]: break
    b.close()
s.kill(); print('\n'.join(ERR[:10])); ok('no browser errors', not ERR); print('FAILED: ' + ', '.join(fails) if fails else 'all passed'); sys.exit(1 if fails else 0)
