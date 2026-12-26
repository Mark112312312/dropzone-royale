# The desktop app itself: two copies on one computer, each with its own profile, meet in a private match on a server.
# Then one runs with no server at all. Needs desktop/node_modules, and a screen (run it with xvfb-run on a server).
import shutil
from browser import *
fails = []; D = ROOT + '/desktop'; HOME = tempfile.mkdtemp(); EXE = os.environ.get('APP') or D + '/node_modules/electron/dist/electron'
def ok(name, cond, info=''):
    print(('  ok  ' if cond else ' FAIL ') + name + ('' if cond else '  -> ' + str(info)[:500]), flush=True)
    if not cond: fails.append(name)
def app(n, port, server):
    a = [EXE, '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', f'--remote-debugging-port={port}', f'--profile=test{n}', f'--server={server}']; a[1:1] = [] if os.environ.get('APP') else [D]
    q = subprocess.Popen(a, env={**os.environ, 'XDG_CONFIG_HOME': HOME}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); atexit.register(q.kill); return q
def attach(p, port):
    for _ in range(80):
        try:
            b = p.chromium.connect_over_cdp(f'http://127.0.0.1:{port}')
            for c in b.contexts:
                for g in c.pages:
                    if g.url.startswith('dropzone://'): g.on('pageerror', lambda e: ERR.append('PAGE ' + str(e))); return b, g
        except Exception: pass
        time.sleep(.5)
    raise SystemExit('the app did not open')
def until(g, js, t=20000):
    'asked from outside, because the app does not let anything run made-up code inside the page'
    e = time.time() + t / 1000
    while time.time() < e:
        try:
            if g.evaluate('!!(' + js + ')'): return True
        except Exception: pass
        time.sleep(.15)
    return False
LOW = "()=>{X.settings.set('video','preset','Low');X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.reject({name:'off'})}"
s = serve()
with sync_playwright() as p:
    A_ = app(1, 9411, f'http://localhost:{PORT}'); B_ = app(2, 9412, f'http://localhost:{PORT}'); ba, A = attach(p, 9411); bb, B = attach(p, 9412); two = [A, B]
    ok('both windows reach the menu, online', all(until(g, 'window.X&&X.ready&&X.profile', 120000) and g.evaluate('X.net.mode') == 'online' for g in two)); [g.evaluate(LOW) for g in two]
    ok('two different players', A.evaluate('X.profile.id') != B.evaluate('X.profile.id')); ok('the page has no access to the computer', A.evaluate("typeof require+typeof process") == 'undefinedundefined')
    A.evaluate("()=>{X.menu.show('room');document.getElementById('mk').click()}"); until(A, 'X.room'); code = A.evaluate('X.room.code'); A.evaluate("X.net.play.send({m:'room',op:'set',mode:'1v1'})"); B.evaluate("c=>X.menu.join(c)", code); ok('joining with the room code', until(A, 'X.room.mem.length===2') and until(B, 'X.room&&X.room.mem.length===2'))
    A.evaluate("X.net.play.send({m:'room',op:'start'})"); ok('both load the same match', all(until(g, "X.game&&X.game.ready&&X.game.players.size===2", 90000) for g in two)); until(A, "X.game.phase==='fight'", 30000); A.wait_for_timeout(600); A.keyboard.press('ControlLeft'); me = A.evaluate('X.game.id'); see = B.evaluate(f'X.game.players.get({me}).vis'); ok('crouching shows in the other window' if see else 'he crouches (the other player cannot see him from there, so the server does not tell)', until(B, f'X.game.players.get({me}).a.cr') if see else until(A, 'X.game.me.cr')); A.keyboard.press('ControlLeft'); A.evaluate("()=>X.game.setBuild('wall')"); A.wait_for_timeout(300); A.evaluate('()=>X.game.place()'); ok('a wall built in one window stands in the other', until(B, "[...X.game.w.pieces.values()].some(p=>p.type==='wall'&&!p.world)"))
    A.keyboard.press("Control+w"); A.wait_for_timeout(300); ok('Ctrl+W does not close the game', A.evaluate('!!X.game')); A.screenshot(path=OUT + '/desktop.png')
    A.evaluate("()=>{X.settings.set('game','fov',101);X.main.leave()}"); until(A, "!X.game&&!document.getElementById('menu').hidden", 60000); name = A.evaluate('X.profile.name'); B.evaluate('()=>X.main.leave()'); ba.close(); A_.terminate(); A_.wait(timeout=15); time.sleep(1); A_ = app(1, 9413, f'http://localhost:{PORT}'); ba, A = attach(p, 9413); ok('settings and account are still there after closing the app', until(A, 'window.X&&X.ready&&X.profile', 240000) and A.evaluate('X.settings.v.game.fov') == 101 and A.evaluate('X.profile.name') == name, A.evaluate('[X.settings.v.game.fov,X.profile.name]'))
    print('Exit Game'); A.keyboard.press('Escape'); ok('Escape opens the menu in the lobby', until(A, "X.ui.panel==='pause'") and A.evaluate("[...document.querySelectorAll('#panel button')].map(b=>b.textContent).join()") == 'Resume,Settings,Exit Game')
    try: A.evaluate("()=>document.getElementById('m-exit').click()")
    except Exception: pass
    try: code = A_.wait(timeout=20)
    except subprocess.TimeoutExpired: code = 'still running'
    ok('Exit Game closes the program', code == 0, code)
    try: ba.close()
    except Exception: pass
    bb.close(); A_.kill(); B_.kill(); print('no server'); C_ = app(3, 9414, 'http://localhost:1'); bc, C = attach(p, 9414); ok('it still opens when the server cannot be reached', until(C, 'window.X&&X.ready&&X.profile', 120000) and C.evaluate('X.net.mode') == 'local'); ok('and says so on the first screen', 'Playing offline' in C.inner_text('#side'), C.inner_text('#side')[:200]); C.evaluate(LOW); C.evaluate("X.net.play.send({m:'play',mode:'practice'})"); ok('practice works offline', until(C, 'X.game&&X.game.ready&&X.game.off!==null', 90000)); C_.kill()
s.kill(); shutil.rmtree(HOME, True); print('\n'.join(ERR[:8])); ok('no errors in the app', not ERR); print('FAILED: ' + ', '.join(fails) if fails else 'all passed'); os._exit(1 if fails else 0)
