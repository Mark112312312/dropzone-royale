# Two browsers in one duos battle royale through the page room, no server: checks the size limit and that the friend keeps up.
import sys; sys.argv = [sys.argv[0], 'peer']
src = open(__file__.replace('peer_duos', 'duel')).read(); exec(src.split('with sync_playwright')[0])
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); c = b.new_context(viewport={'width': 480, 'height': 300}); c.add_init_script(CFG); c.add_init_script(MOCK); pages = []
    for n in ['Ann', 'Ben']: g = page(b, ctx=c, claude=True); ready(g); g.evaluate("()=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(80,50,false)};X.resize()}"); pages.append(g)
    A, B = pages; A.wait_for_timeout(800); A.evaluate("()=>X.net.play.send({m:'room',op:'create',mode:'duos'})"); A.wait_for_function('X.room'); code = A.evaluate('X.room.code'); B.wait_for_timeout(600); ok('open rooms are listed for a friend', B.evaluate("X.net.openRooms().length") == 1); B.evaluate("c=>X.menu.join(c)", code); B.wait_for_function('X.room&&X.room.mem.length===2', timeout=10000); A.evaluate("()=>X.menu.show('play')"); A.evaluate("()=>X.menu.start()"); A.wait_for_selector('#vote .mcard', timeout=15000); M0 = A.evaluate("()=>{const L=[...document.querySelectorAll('#vote .mcard')].map(c=>c.dataset.map);return L.includes('frost')?'frost':L[0]}"); vote(A, M0); vote(B, M0)
    for g in pages: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=120000)
    ok('both vote and get the same map', [q.evaluate('X.game.map.id') for q in pages] == [M0, M0], [q.evaluate('X.game.map.id') for q in pages]); ok('friends are on the same team', A.evaluate("X.game.team") == B.evaluate("X.game.team")); A.wait_for_function("X.game.phase==='bus'", timeout=40000); A.wait_for_timeout(5000)
    for g in pages: g.evaluate("()=>{X.game.held.jump=true}")
    A.wait_for_timeout(1500)
    for g in pages: g.evaluate("()=>{X.game.held={forward:true};X.game.view.pitch=-1}")
    B.wait_for_function("X.game.me.st===0", timeout=60000); mx = 0; back = 0
    for i in range(24): B.wait_for_timeout(500); mx = max(mx, *[g.evaluate("window.maxP") for g in pages]); back = max(back, A.evaluate("Math.max(0,...X.net.stats().out)")); 
    lag = B.evaluate("X.game.pend.length"); la = [A.evaluate("X.game.left"), B.evaluate("X.game.left")]; print('  largest message', mx, 'bytes; chunks waiting at worst', back, '; unconfirmed inputs', lag, '; left', la)
    ok('messages stay under the 4 KB limit', mx <= 4096, mx); ok('the friend keeps up', lag < 40 and abs(la[0] - la[1]) <= 1 and back < 60, (lag, la, back)); d = B.evaluate("(()=>{const G=X.game,p=[...G.players.values()].find(q=>q.team===G.team&&q.id!==G.id);return [p.name,p.vis,p.alive]})()"); ok('he sees his teammate', d[0] == 'Player' or d[0] == 'Ann', d); b.close()
s.kill(); print('\n'.join(ERR[:8])); ok('no browser errors', not ERR); print('FAILED: ' + ', '.join(fails) if fails else 'all passed')
