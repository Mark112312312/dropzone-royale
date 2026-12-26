# The Escape menu: in the lobby and in a match, Return to Lobby, Exit Game in the browser with the title screen, and that the server really lets go of the player.
import json, urllib.request
from browser import *
s = serve(); p = sync_playwright().start(); b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
bad = 0
def ok(c, t):
    global bad; print(('ok   ' if c else 'FAIL ') + t, flush=True); bad += 0 if c else 1
CFG = "if(!localStorage.getItem('dropzone.settings'))localStorage.setItem('dropzone.settings',JSON.stringify({video:{preset:'Low',shadows:0,aa:0,tex:0,dist:150,grass:0,vsync:true,fps:30},game:{tuned:true}}))"
c = b.new_context(viewport={'width': 960, 'height': 540}); c.add_init_script(CFG); g = page(b, ctx=c); ready(g, 120000); E = g.evaluate; k = g.keyboard; W = g.wait_for_timeout
E("()=>{X.freeLook=true;document.getElementById('stage').requestPointerLock=()=>Promise.resolve()}")
health = lambda: json.loads(urllib.request.urlopen(f'http://localhost:{PORT}/health').read()); btns = lambda: E("[...document.querySelectorAll('#panel button')].map(b=>b.textContent)")
k.press('Escape'); W(150); ok(btns() == ['Resume', 'Settings', 'Exit Game'], f'lobby menu has {btns()}'); k.press('Escape'); W(100); ok(E('document.getElementById("panel").hidden'), 'Escape closes it again')
k.press('Escape'); W(100); g.click('#m-settings'); W(150); ok(g.is_visible('#pg-settings') and E('document.getElementById("panel").hidden'), 'Settings opens the settings page'); k.press('Escape'); W(100); g.click('#m-resume'); W(100); ok(g.is_visible('#pg-settings'), 'Resume leaves you where you were'); g.click('#nav-play')
E("()=>X.net.play.send({m:'play',mode:'creative',map:'plot',rules:{diff:1}})"); g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=120000); W(400)
k.press('Escape'); W(150); ok(btns() == ['Resume', 'Settings', 'Players: mute or report', 'Go to the Creative hub', 'Return to Lobby', 'Exit Game'], f'match menu has {btns()}'); E("()=>{window.kk=[X.game.me.x,X.game.me.z]}"); k.down('w'); W(400); k.up('w'); ok(E('Math.hypot(X.game.me.x-kk[0],X.game.me.z-kk[1])') < .05, 'keys do not move the player while the menu is open')
g.click('#m-settings'); W(200); ok(g.is_visible('#panel #o-preset'), 'Settings opens in the match'); k.press('Escape'); W(100); ok('Resume' in btns(), 'Escape goes back from the settings to the menu'); k.press('Escape'); W(100); ok(E('!X.ui.panel'), 'and then to the game'); k.down('w'); W(500); k.up('w'); ok(E('Math.hypot(X.game.me.x-kk[0],X.game.me.z-kk[1])') > .5, 'and the player moves again')
k.press('Escape'); W(100); g.click('#m-lobby'); g.wait_for_function('!X.game&&!document.getElementById("menu").hidden', timeout=60000); ok(True, 'Return to Lobby'); W(600)
# a real match asks first
E("()=>X.net.play.send({m:'play',mode:'solo',rules:{diff:0}})")
try: g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=25000)
except Exception: E("()=>{const v=document.querySelector('#vote .mcard');if(v)v.click()}"); g.wait_for_function('X.game&&X.game.ready&&X.game.off!==null', timeout=90000)
W(400); k.press('Escape'); W(150); g.click('#m-lobby'); W(100); ok(g.is_visible('#m-yes') and E('!!X.game'), 'leaving a match asks first'); g.click('#m-no'); W(100); ok('Resume' in btns(), 'staying is possible'); g.click('#m-exit'); W(100); ok('Exit the game' in g.inner_text('#panel'), 'so does Exit Game')
before = health(); g.click('#m-yes'); g.wait_for_selector('#title:not([hidden])', timeout=8000); W(700); after = health()
ok(before['players'] >= 1 and after['players'] == 0, f"the server let go of the player ({before['players']} -> {after['players']})"); ok(E("X.main.stop===true&&document.getElementById('menu').hidden&&document.getElementById('hud').hidden"), 'the title screen is alone on the page'); g.screenshot(path='/tmp/v/title.png') if os.path.isdir('/tmp/v') else 0; W(3000); ok(health()['players'] == 0, 'and nothing reconnects behind it')
g.click('#t-play'); W(500); ready(g, 120000); ok(E("X.net.mode") == 'online' and not E('!!X.game'), 'Play loads the game again and it is online'); ok(health()['players'] == 1, 'one player again')
errs = [e for e in ERR if 'favicon' not in e]; ok(not errs, 'no errors ' + str(errs[:3])); b.close(); p.stop(); s.kill(); print('escape:', 'ALL PASSED' if not bad else f'{bad} FAILED'); sys.exit(1 if bad else 0)
