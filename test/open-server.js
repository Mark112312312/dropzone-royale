// Only for tests: the real server, plus a second port on this computer where a test can look into a running match and move somebody. The real server has nothing like it.
const http = require('http'), DZ = require('../public/shared/data.js'); for (const f of ['cosmetics', 'cosmetics2', 'map', 'maps2', 'maps3', 'edit', 'world', 'move', 'sim', 'bots', 'drills', 'wait', 'reboot', 'meta', 'dropmas', 'live', 'hub']) require('../public/shared/' + f + '.js');
const Hub = DZ.Hub; let hub = null; DZ.Hub = class extends Hub { constructor(o) { super(o); hub = this; } };
http.createServer((q, s) => { let b = ''; q.on('data', d => b += d); q.on('end', () => { let r; try { r = new Function('hub', 'DZ', b)(hub, DZ); } catch (e) { r = 'ERROR ' + e.message; } s.end(JSON.stringify(r ?? null)); }); }).listen(+process.env.LOOK_PORT || 3994, '127.0.0.1');
require('../server/index.js');
