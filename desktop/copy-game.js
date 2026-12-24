// Copies the game into the desktop app before it is packed, so the installed app has every file it needs.
const fs = require('fs'), path = require('path'), from = path.join(__dirname, '..', 'public'), to = path.join(__dirname, 'game');
fs.rmSync(to, { recursive: true, force: true });
fs.cpSync(from, to, { recursive: true, filter: f => !/(download|paid)\.html$/.test(f) });
console.log('Copied the game into desktop/game');
