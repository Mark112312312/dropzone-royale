# What people see on the claude.ai page: the owner gets invite buttons, and a public-link visitor is told why codes do not work.
from browser import *
s = serve(); fails = []
def ok(name, cond, info=''):
    print(('  ok  ' if cond else ' FAIL ') + name + ('' if cond else '  -> ' + str(info)), flush=True)
    if not cond: fails.append(name)
TAG = "customElements.define('claude-share',class extends HTMLElement{connectedCallback(){this.hidden=false;this.addEventListener('click',()=>{window.SHARED=(window.SHARED||0)+1})}});"
ROOM = "{let me={},L=[];const mk=()=>[{peer:'me1',sameTab:true,kind:'viewer',presence:me}];window.claude={use:async n=>n==='room'?{peers:mk,onPeers:f=>{L.push(f);setTimeout(()=>f({peers:mk()}))},presence:async p=>{me={...me,...p};L.forEach(f=>f({peers:mk()}))}}:null}}"
NONE = "window.claude={use:n=>new Promise(r=>setTimeout(()=>r(null),window.SLOW||0))}"
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    def visit(js, w=1100, h=640): c = b.new_context(viewport={'width': w, 'height': h}); c.add_init_script(js); g = page(b, ctx=c, claude=True); ready(g); g.wait_for_timeout(500); return g
    g = visit(TAG + ROOM); ok('owner: invite button on the Play screen', g.is_visible('#pals claude-share button')); g.click('#pals claude-share button'); ok('it opens the share window', g.evaluate('window.SHARED') == 1); g.screenshot(path=OUT + '/inv-play.png')
    pick(g, '1v1'); g.wait_for_timeout(200); ok('owner: invite button before making a room', g.is_visible('#pg-room claude-share button')); g.click('#mk'); g.wait_for_function('X.room'); g.wait_for_timeout(200); ok('owner: invite button beside the room code', g.is_visible('#pg-room claude-share button')); g.screenshot(path=OUT + '/inv-room.png')
    pick(g, 'duos', False); g.close()
    g = visit(ROOM); pick(g, '1v1'); g.wait_for_timeout(200); ok('someone who cannot invite sees no invite button', not g.is_visible('claude-share button')); g.fill('#jcode', 'ABCDE'); g.click('#pg-room form button'); g.wait_for_timeout(200); ok('wrong code says so', 'No open room' in g.inner_text('#toasts'), g.inner_text('#toasts')); g.close()
    g = visit(NONE); pick(g, '1v1'); g.wait_for_timeout(200); t = g.inner_text('#pg-room'); ok('public-link visitor is told what to do', 'public link' in t and 'invite' in t.lower(), t); g.fill('#jcode', 'ABCDE'); g.click('#pg-room form button'); g.wait_for_timeout(200); ok('and again when a code fails', 'public link' in g.inner_text('#toasts')); g.screenshot(path=OUT + '/inv-public.png'); g.close()
    g = visit("window.SLOW=90000;" + NONE); pick(g, '1v1'); g.wait_for_timeout(200); g.fill('#jcode', 'ABCDE'); g.click('#pg-room form button'); g.wait_for_timeout(200); ok('while connecting it asks you to wait', 'Still connecting' in g.inner_text('#toasts'), g.inner_text('#toasts')); g.close()
    c = b.new_context(viewport={'width': 1100, 'height': 640}); g = page(b, ctx=c); ready(g); ok('nothing from claude.ai in the website', not g.query_selector('claude-share') and not g.evaluate('!!X.net.claude') and 'claude' not in g.content().lower())
    c = b.new_context(viewport={'width': 1100, 'height': 640}); g = page(b, ctx=c, offline=True); ready(g); t = g.inner_text('#side'); ok('without a server the game says so in its own words', 'Playing offline' in t and 'game server' in t and 'public link' not in g.inner_text('body'), t); g.click('#private'); t = g.inner_text('#pg-room'); ok('the room page does not offer a code that cannot work', 'computer' in t and g.is_disabled('#jcode'), t); g.click('#mk'); g.wait_for_function('X.room'); g.wait_for_timeout(200); ok('and shows none', 'Room code' not in g.inner_text('#pg-room')); g.unroute('**/online.json'); ok('it goes online by itself when the server answers', bool(g.wait_for_function("window.X&&X.ready&&X.net.mode==='online'", timeout=60000))); b.close()
s.kill(); print('\n'.join(ERR[:10])); ok('no browser errors', not ERR); print('FAILED: ' + ', '.join(fails) if fails else 'all passed'); sys.exit(1 if fails else 0)
