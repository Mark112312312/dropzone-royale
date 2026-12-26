# What is new in version 4, in the real game: climbing with real keys, dances that the other player sees, the Dropmas lodge, contrails, room options and the winter maps.
import sys, os
os.environ['TEST_NOW'] = str(1797660000000 + 2 * 86400000 + 3600000) # the server believes it is day 3 of Dropmas, whatever the computers say
from browser import *
data = tempfile.mkdtemp(); s = serve(data=data); p = sync_playwright().start(); b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); bad = 0
def ok(c, t, i=''):
    global bad; print(('ok   ' if c else 'FAIL ') + t + ('' if c else f'  -> {i}'), flush=True); bad += 0 if c else 1
CFG = "if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',shadows:0,aa:0,tex:0,dist:150,grass:0,vsync:true,fps:0},game:{tuned:true}}));"
SMALL = "()=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'});X.resize=()=>{X.ren.setPixelRatio(1);X.ren.setSize(80,50,false)};X.resize()}"
def client(name, clock=None, offline=False):
    c = b.new_context(viewport={'width': 1100, 'height': 640}); c.add_init_script(CFG)
    if clock: c.add_init_script(f"{{const D=Date,o={clock};Date=class extends D{{constructor(...a){{a.length?super(...a):super(D.now()+o)}}static now(){{return D.now()+o}}}}}}")
    g = page(b, ctx=c, offline=offline); ready(g, 120000); g.evaluate(SMALL); 
    if name: g.evaluate("n=>X.net.home.send({m:'name',name:n})", name)
    return g
wait = lambda g, ms: g.wait_for_timeout(ms)

print('climbing with the keyboard')
g = client(None, offline=True); E = g.evaluate; E("()=>X.net.play.send({m:'play',mode:'creative',map:'plot',rules:{diff:1}})"); g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=120000); wait(g, 1200)
E("()=>{const G=X.game;G.view.yaw=0;G.view.pitch=0}"); wait(g, 200); g.keyboard.press('q'); wait(g, 250); E("()=>X.game.place()"); wait(g, 700); E("()=>X.game.exitBuild()"); y0 = E('X.game.me.y'); n = E("[...X.game.w.pieces.values()].filter(p=>!p.world).length"); ok(n == 1, 'a wall stands in front of me', n)
def climb(keys, t=2600):
    for q in keys: g.keyboard.down(q)
    top, kind, slung = y0, 0, 0
    for i in range(t // 60):
        wait(g, 60); r = E("()=>{const G=X.game,m=G.me;return [m.y,m.man,m.ground,G.mePl.m.hand.visible,m.man>0?1:0]}"); top = max(top, r[0]); kind = max(kind, r[4])
        if r[0] > y0 + 3 and r[2]: break
    for q in keys: g.keyboard.up(q)
    return top, kind
def back(): E("()=>{const G=X.game;G.view.yaw=0}"); g.keyboard.down('s'); wait(g, 900); g.keyboard.up('s'); wait(g, 500)
top, kind = climb(['w', 'Space']); ok(top > y0 + 3 and kind, f'W and Space at a wall: hands on the edge, then up ({top - y0:.2f} m)', (top - y0, kind)); wait(g, 900); r = E("[X.game.me.y,X.game.me.x,X.game.me.z]"); ok(abs(r[0] - y0) < .05 or r[0] > y0 + 3, 'and it ends on solid ground, not in the wall', r)
E("()=>X.settings.set('game','climb','key')"); E("()=>{const G=X.game,m=G.me;G.view.yaw=m.z<0?Math.PI:0}"); wait(g, 200); r0 = E('X.game.me.y'); ok(E("X.opt('climb')") == 'key' or E("X.settings.v.game.climb") == 'key', 'the climb setting is stored')
E("()=>X.settings.set('game','climb','auto')"); g.close(); g.context.close()

print('Dropmas: the lodge')
A = client('Ann'); wait(A, 500); f = A.evaluate('X.festi'); ok(f and f['on'] and f['day'] == 3, 'the server says it is day 3', f); ok(A.is_visible('#nav-lodge') and '3' in A.inner_text('#nav-lodge'), 'the menu shows the way to the lodge and three presents waiting', A.inner_text('#nav-lodge')); ok(A.evaluate('X.game||X.fest') is True, 'the lobby is in winter')
A.click('#nav-lodge'); A.wait_for_selector('#day-14', timeout=30000); wait(A, 800); ok(A.evaluate('X.lodge.on'), 'the lodge opens from the main menu'); st = A.evaluate("[...document.querySelectorAll('.day')].map(e=>e.className.includes('ready')?'r':e.className.includes('open')?'o':'l').join('')"); ok(st == 'rrrlllllllllll', 'three can be opened, eleven are locked', st)
A.click('#day-9'); wait(A, 500); ok(A.evaluate("X.profile.own.length") == 0 and 'Unlocks in' in A.inner_text('#lo-card'), 'a locked present stays locked', A.inner_text('#lo-card'))
A.evaluate("()=>{for(let i=0;i<5;i++)X.net.home.send({m:'gift',n:3})}"); wait(A, 900); own = A.evaluate('X.profile.own'); ok(own == ['pick:candycane'], 'five requests at once give one present', own); ok('Candy cane' in A.inner_text('#pg-lodge'), 'and the room shows what it was')
A.click('#day-1'); wait(A, 900); ok('wrap:tinsel' in A.evaluate('X.profile.own'), 'a click on a present opens it'); A.click('#lo-wear'); wait(A, 500); ok(A.evaluate('X.profile.look.wrap') == 'tinsel', 'and it can be worn at once', A.evaluate('X.profile.look.wrap'))
for k in ['bell', 'tree', 'fire', 'globe', 'cat', 'horn']: A.click('#lo-' + k); wait(A, 80)
ok(A.evaluate('X.lodge.on') and not [e for e in ERR if 'PAGE' in e], 'bell, lights, fire, snow globe, cat and record player all answer', ERR[:2])
A.click('#nav-play'); wait(A, 700); ok(not A.evaluate('X.lodge.on') and '1' in A.inner_text('#nav-lodge'), 'back in the lobby, one present left', A.inner_text('#nav-lodge')); A.reload(); ready(A, 120000); A.evaluate(SMALL); wait(A, 700); ok(sorted(A.evaluate('X.profile.own')) == ['pick:candycane', 'wrap:tinsel'] and A.evaluate("X.lodge.state(3)") == 'open', 'after a reload they are still opened and still mine', A.evaluate('X.profile.own'))
W = client('Zed', clock=11 * 86400000); wait(W, 500); W.click('#nav-lodge'); W.wait_for_selector('#day-14', timeout=30000); wait(W, 500); st = W.evaluate("[...document.querySelectorAll('.day.ready')].length"); W.evaluate("()=>{for(let n=4;n<15;n++)X.net.home.send({m:'gift',n})}"); wait(W, 900); ok(st == 3 and W.evaluate('X.profile.own.length') == 0, 'a computer whose clock is eleven days ahead still has three presents, not fourteen', (st, W.evaluate('X.profile.own'))); W.context.close()

print('emotes, seen by the other player')
B = client('Ben'); wait(B, 400); A.evaluate("()=>X.net.play.send({m:'room',op:'create',mode:'solo'})"); A.wait_for_function('X.room'); wait(A, 300); A.evaluate("()=>X.menu.show('room')"); wait(A, 300); ok(A.is_visible('#r-size') and A.is_visible('#r-wait') and A.is_visible('#r-map'), 'a private match lets the leader set the map, the number of players and the waiting time'); A.select_option('#r-map', 'hero'); wait(A, 200); A.select_option('#r-size', '6'); wait(A, 200); A.select_option('#r-wait', '180'); wait(A, 300)
B.evaluate("c=>X.menu.join(c)", A.evaluate('X.room.code')); B.wait_for_function('X.room&&X.room.mem.length===2', timeout=15000); ok(B.evaluate('[X.room.map,X.room.rules.size,X.room.rules.wait].join()') == 'hero,6,180', 'the friend sees the same settings', B.evaluate('[X.room.map,X.room.rules.size,X.room.rules.wait].join()')); A.click('#rstart')
for q in (A, B): q.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=150000)
wait(A, 1500); ok(A.evaluate('X.game.map.id') == 'hero' and A.evaluate('X.game.map.fest') == 1 and B.evaluate('X.game.map.fest') == 1, 'both are on the winter version of the map'); ok(A.evaluate('X.game.phase') == 'lobby', 'and wait on the waiting island', A.evaluate('X.game.phase')); ok('Starts in' in A.inner_text('#tm'), 'with a countdown', A.inner_text('#tm'))
def seen(want, ms=9000):
    'what Ben sees Ann do, given time to arrive'
    for i in range(ms // 150):
        r = B.evaluate(see, 'Ann')
        if r and r[0] == want and r[1] == want: return r
        wait(B, 150)
    return r
see = "n=>{const p=[...X.game.players.values()].find(q=>q.name===n);return p&&p.vis?[p.a.em,p.m?p.m.em:null,Math.hypot(p.a.x-X.game.me.x,p.a.z-X.game.me.z)]:null}"
wheel = A.evaluate('X.profile.look.wheel'); ok('islander' in wheel and 'bigl' in wheel and 'heroland' in wheel, 'the new emotes are on a new player’s wheel', wheel)
for k in ['islander', 'bigl', 'heroland']:
    A.evaluate("k=>X.game.emote(k)", k); r = seen(k); ok(r and r[0] == k and r[1] == k, f'Ben sees Ann do “{k}”', r)
A.keyboard.down('w'); wait(A, 350); A.keyboard.up('w'); ok(A.evaluate('X.game.em') == '' and seen('')[0] == '', 'walking ends it, for both')
A.evaluate("()=>X.game.emote('islander')"); wait(A, 500); A.keyboard.press('q'); wait(A, 300); ok(A.evaluate('X.game.em') == '' and seen('')[0] == '', 'so does taking out the building plan', (A.evaluate('X.game.em'), B.evaluate(see, 'Ann'))); A.evaluate("()=>X.game.exitBuild()"); wait(A, 200)
A.evaluate("()=>X.game.emote('islander')"); wait(A, 400); A.keyboard.press('Space'); wait(A, 300); ok(A.evaluate('X.game.em') == '' and seen('')[0] == '', 'and jumping')
A.evaluate("()=>X.game.emote('citrus')"); wait(B, 1200); ok(seen('')[0] == '', 'an emote Ann does not own is refused by the server', B.evaluate(see, 'Ann'))
ok(B.evaluate("[...X.game.players.values()].find(q=>q.name==='Ann').look.pick") == 'field' and B.evaluate("[...X.game.players.values()].find(q=>q.name==='Ann').look.wrap") == 'tinsel', 'Ben sees the wrap Ann got for Dropmas'); wrapped = B.evaluate("DZ.COSMETICS.wrap.tinsel.fest"); ok(wrapped == 1, 'which is present number one')

print('nothing went wrong on the way'); real = [e for e in ERR if 'net::' not in e]; ok(not real, 'no errors in either browser', real[:3])
print('FAILED' if bad else 'all good', bad); b.close(); p.stop(); s.kill(); sys.exit(1 if bad else 0)
