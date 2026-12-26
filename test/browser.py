# Opens the real game in Chromium against the real server. Usage: python3 test/browser.py [part ...]
import sys, time, subprocess, os, tempfile, json, atexit
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); PORT = os.environ.get('TEST_PORT', '3988'); OUT = os.environ.get('SHOTS', '/tmp/shots'); os.makedirs(OUT, exist_ok=True)
ERR = []; os.environ.setdefault('NO_WARM', '1')
def serve(root=ROOT, data=None):
    s = subprocess.Popen(['node', root + '/server/index.js'], env={**os.environ, 'PORT': PORT, 'DATA_DIR': data or tempfile.mkdtemp()}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True); atexit.register(s.kill); l = s.stdout.readline(); assert 'running at' in l, 'the server did not start: ' + l; return s
sys.path.insert(0, ROOT + '/claude')
try: import build as claude_page
except ImportError: claude_page = None # the folder claude is not part of the website or the app
def page(b, w=1280, h=720, ctx=None, offline=False, url=None, claude=False, **k):
    'offline = the server never answers. claude = the page as it is on claude.ai'
    c = ctx or b.new_context(viewport={'width': w, 'height': h}, **k); g = c.new_page()
    g.on('pageerror', lambda e: ERR.append('PAGE ' + str(e) + (e.stack or '')[:900])); g.on('console', lambda m: ERR.append('CONSOLE ' + m.text[:2500]) if m.type == 'error' and 'ERR_' not in m.text and '404' not in m.text else None)
    g.route('**/fonts.g*/**', lambda r: r.abort())
    if offline or claude: g.route('**/online.json', lambda r: r.fulfill(status=404))
    if claude: g.route(f'http://localhost:{PORT}/', lambda r: r.fulfill(body=claude_page.page(), content_type='text/html')); g.route('**/js/claude.js', lambda r: r.fulfill(path=ROOT + '/claude/claude.js', content_type='text/javascript'))
    g.goto(url or f'http://localhost:{PORT}/'); return g
def pick(g, mode, play=True):
    'choose a mode on the mode screen, the way a player does'
    g.click('#nav-play'); g.click('#chmode'); g.click(f'.mcard[data-k="{mode}"]'); g.wait_for_timeout(120)
    if mode == 'creative' and g.locator('.mcard[data-map=plot]').count(): g.click('.mcard[data-map=plot]'); g.wait_for_timeout(80) # these tests want the open field, not the hub
    if play: g.click('#mplay')
def vote(g, map):
    g.wait_for_selector(f'#vote .mcard[data-map={map}]', timeout=15000); g.click(f'#vote .mcard[data-map={map}]')
def ready(g, t=60000): g.wait_for_function('window.X&&X.ready&&X.profile', timeout=t)
