# Old and new versions of the game against old and new servers: nobody gets stuck on a version that does not fit the server.
# python3 test/version.test.py      with the desktop app too: xvfb-run -a python3 test/version.test.py app
import shutil, re, urllib.request
from browser import *
fails = []
def ok(name, cond, info=''):
    print(('  ok  ' if cond else ' FAIL ') + name + ('' if cond else '  -> ' + str(info)[:600]), flush=True)
    if not cond: fails.append(name)
def edition(v, net, old=False):
    'a whole copy of the project that calls itself another version'
    d = tempfile.mkdtemp(); atexit.register(shutil.rmtree, d, True)
    for k in ('server', 'public'): shutil.copytree(ROOT + '/' + k, d + '/' + k)
    shutil.copy(ROOT + '/package.json', d); os.symlink(ROOT + '/node_modules', d + '/node_modules'); f = d + '/public/shared/data.js'; s = open(f, encoding='utf8').read(); s = re.sub(r"DZ\.VERSION = '[^']*'", f"DZ.VERSION = '{v}'", s); s = re.sub(r'DZ\.NET = \d+', f'DZ.NET = {net}', s); open(f, 'w', encoding='utf8').write(s); return d
def stop(s): s.terminate(); s.wait(timeout=20)
def get(path, **h):
    q = urllib.request.Request(f'http://localhost:{PORT}{path}', headers=h)
    with urllib.request.urlopen(q) as r: return r.read(), r.headers
here = re.search(r"DZ\.VERSION = '([^']*)'", open(ROOT + '/public/shared/data.js', encoding='utf8').read()).group(1); NET = int(re.search(r'DZ\.NET = (\d+)', open(ROOT + '/public/shared/data.js', encoding='utf8').read()).group(1))
OLD, NEW = edition('2.9.0', NET - 1), edition('9.0.0', NET + 1); data = tempfile.mkdtemp(); INFO = "({v:DZ.VERSION,mode:X.net.mode,why:X.net.why,build:X.net.build,id:X.profile.id})"
def online(g, v, t=60000):
    e = time.time() + t / 1000; r = None
    while time.time() < e:
        try:
            r = g.evaluate("()=>window.X&&X.ready&&X.profile&&X.net?" + INFO + ":null")
            if r and r['v'] == v and r['mode'] == 'online' and r['why'] == '': return r
        except Exception: pass
        time.sleep(.2)
    return r or {}
APP = 'app' in sys.argv; s = serve(OLD, data)
with sync_playwright() as p:
    print('website'); home = tempfile.mkdtemp(); c = p.chromium.launch_persistent_context(home, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], viewport={'width': 900, 'height': 560}); g = c.pages[0]; g.on('pageerror', lambda e: ERR.append('PAGE ' + str(e))); hits = []; g.on('framenavigated', lambda f: hits.append(f.url))
    g.goto(f'http://localhost:{PORT}/'); a = online(g, '2.9.0'); ok('a visitor gets the version of the server and is online, without entering anything', a.get('mode') == 'online' and a.get('build'), a); ok('there is no question for a server address', 'erver address' not in g.inner_text('body'))
    b0, h = get('/'); names = re.findall(r'(?:src|href)="([^"]+\.(?:js|css)[^"]*)"', b0.decode()); ok('the page is never stored, and all of its %d files carry the same stamp' % len(names), h['cache-control'] == 'no-store' and len(names) > 25 and all(n.endswith('?v=' + a['build']) for n in names), names[:4])
    _, h = get('/' + names[-1]); ok('a stamped file may be kept', 'immutable' in h['cache-control']); _, h = get('/js/net.js?v=0000000000'); ok('a file with a stamp of another version may not', h['cache-control'] == 'no-store'); _, h = get('/js/net.js'); ok('a file without a stamp is checked every time', h['cache-control'] == 'no-cache' and h['etag'])
    print('  the server is updated while the page is open'); stop(s); n0 = len(hits); s = serve(NEW, data); b = online(g, '9.0.0', 90000); ok('the open page loads the new version by itself and is online again', b.get('mode') == 'online' and b.get('build') not in ('', a['build']), b); ok('with the same account', a['id'] == b.get('id'), (a, b)); time.sleep(3); ok('it reloads once, not again and again (%d)' % (len(hits) - n0), 1 <= len(hits) - n0 <= 3, hits); ok('the address stays clean', 'fresh' not in g.url, g.url)
    c.close(); stop(s); s = serve(ROOT, data); c = p.chromium.launch_persistent_context(home, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], viewport={'width': 900, 'height': 560}); g = c.pages[0]; g.on('pageerror', lambda e: ERR.append('PAGE ' + str(e))); old = []
    g.goto(f'http://localhost:{PORT}/'); b = online(g, here); ok('a browser full of files from two other versions still gets the right one', b.get('mode') == 'online' and b.get('id') == a['id'], b); c.close()
    print('the check itself'); b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']); g = page(b, 900, 560); ready(g); TALK = "n=>new Promise(r=>{const w=new WebSocket(location.origin.replace('http','ws')+'/ws'),got=[];w.onopen=()=>w.send(JSON.stringify({m:'hello',name:'x',net:n}));w.onmessage=e=>got.push(JSON.parse(e.data).m);w.onclose=e=>r([e.code,got]);setTimeout(()=>{r([0,got])},2500)})"
    for n in (NET - 1, NET + 1, None): q = g.evaluate(TALK, n); ok(f'protocol {n} is refused', q[0] == 4002 and 'old' in q[1] and 'welcome' not in q[1], q)
    q = g.evaluate(TALK, NET); ok(f'protocol {NET} is welcome', 'welcome' in q[1], q)
    print('where the app looks'); FAKE = "window.dropzoneApp={server:'%s',version:'1',platform:'win32',play:u=>{window.PLAY=u}%s};"
    def desk(js, before=''): c = b.new_context(viewport={'width': 900, 'height': 560}); c.add_init_script(js + before); g = page(b, ctx=c); ready(g, 90000); return g
    GOOD = f'http://127.0.0.1:{PORT}'; DEAD = 'http://127.0.0.1:9'
    g = desk(FAKE % (GOOD, ''), f"localStorage.setItem('dropzone.server','{DEAD}');"); q = g.evaluate("[X.net.mode,X.net.server,localStorage.getItem('dropzone.server')]"); ok('an address saved by an old version is thrown away, the official one is used', q == ['online', GOOD, None], q); g.context.close()
    g = desk(FAKE % (GOOD, ''), f"localStorage.setItem('dropzone.ownserver','{DEAD}');"); q = g.evaluate('[X.net.mode,X.net.server]'); ok('an own server that is gone does not stand in the way', q == ['online', GOOD], q); g.click('#nav-settings'); g.click('#st-game'); ok('the address is hidden under advanced settings', not g.is_visible('#o-server')); g.click('details.adv summary'); ok('and can be changed there', g.is_visible('#o-server')); g.context.close()
    g = desk(FAKE % (DEAD, f",lookup:async()=>'{GOOD}'")); q = g.evaluate('[X.net.mode,X.net.server]'); ok('when the official address has moved, the app finds the new one', q == ['online', GOOD], q); g.context.close()
    g = desk(FAKE % (DEAD, ",lookup:async()=>''")); ok('no server at all: says so, keeps trying, asks for nothing', g.evaluate('X.net.mode') == 'local' and 'not answering' in g.inner_text('#side') and 'erver address' not in g.inner_text('body'), g.inner_text('#side')); b.close()
    if APP:
        print('desktop app'); D = ROOT + '/desktop'; subprocess.run(['node', D + '/copy-game.js'], check=True, stdout=subprocess.DEVNULL); HOME = tempfile.mkdtemp(); OFF = f'http://localhost:{PORT}'
        def app(port, server=OFF): q = subprocess.Popen([D + '/node_modules/electron/dist/electron', D, '--no-sandbox', '--enable-unsafe-swiftshader', f'--remote-debugging-port={port}', '--profile=v', f'--server={server}'], env={**os.environ, 'XDG_CONFIG_HOME': HOME}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); atexit.register(q.kill); return q
        def attach(port, start, t=60):
            e = time.time() + t
            while time.time() < e:
                try:
                    b = p.chromium.connect_over_cdp(f'http://127.0.0.1:{port}')
                    for g in [g for c in b.contexts for g in c.pages]:
                        if g.url.startswith(start): return b, g
                    b.close()
                except Exception: pass
                time.sleep(.4)
            raise SystemExit('the app did not get to ' + start)
        def shut(q, b): b.close(); q.terminate(); q.wait(timeout=20); time.sleep(.8)
        q = app(9421); cb, g = attach(9421, 'dropzone://'); a = online(g, here, 120000); ok('same version: the app runs its own files, online', a.get('mode') == 'online' and a.get('build') == '', a); g.evaluate("()=>X.settings.set('game','fov',103)"); time.sleep(2); shut(q, cb); stop(s)
        for d, v, n in ((NEW, '9.0.0', 'newer'), (OLD, '2.9.0', 'older')):
            s = serve(d, data); q = app(9422); cb, g = attach(9422, OFF); r = online(g, v, 120000); ok(f'{n} server: the app opens that version by itself and is online', r.get('mode') == 'online' and r.get('build'), r); ok('  same account and settings', r.get('id') == a['id'] and g.evaluate('X.settings.v.game.fov') == 103, (a, r)); ok('  and that page cannot reach the computer', g.evaluate('typeof require+typeof process') == 'undefinedundefined'); shut(q, cb); stop(s)
        s = serve(ROOT, data); q = app(9423); cb, g = attach(9423, 'dropzone://'); r = online(g, here, 120000); ok('back to the same version: its own files again, same account', r.get('id') == a['id'] and r.get('build') == '', r); print('  the server is updated while the app is open'); stop(s); s = serve(NEW, data); cb.close(); cb, g = attach(9423, OFF, 90); r = online(g, '9.0.0', 120000); ok('the open app changes to the new version by itself', r.get('id') == a['id'], r); shut(q, cb); stop(s)
        os.remove(NEW + '/public/index.html'); s = serve(NEW, data); q = app(9424); time.sleep(12); cb, g = attach(9424, 'dropzone://'); e = time.time() + 90
        while time.time() < e and not (g.evaluate('!!(window.X&&X.ready&&X.profile)')): time.sleep(.3)
        ok('a server whose page is broken: the app stays usable and says what is wrong', 'too old' in g.inner_text('#side'), g.inner_text('#side')); shut(q, cb)
s.kill(); shutil.rmtree(data, True); E = [e for e in ERR if 'WebSocket connection' not in e and '9/online.json' not in e]; print('\n'.join(E[:8])); ok('no errors', not E); print('FAILED: ' + ', '.join(fails) if fails else 'all passed'); os._exit(1 if fails else 0)
