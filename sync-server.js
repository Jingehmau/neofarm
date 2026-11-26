/* Servidor da NeoFarm no homedroid: save + jogo (atualizações sem APK) */
const http = require('http');
const fs = require('fs');
const path = require('path');
const SAVE_FILE = process.env.SAVE_FILE || './neofarm-save.json';
const GAME_DIR = process.env.GAME_DIR || './game';
const PORT = +(process.argv[2] || 8098);
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
function send(res, code, body, ctype, extra) {
  res.writeHead(code, Object.assign({}, cors, { 'Content-Type': ctype || 'text/plain' }, extra || {}));
  res.end(body);
}
http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }

  if (url === '/api/save') {
    if (req.method === 'GET') {
      fs.readFile(SAVE_FILE, 'utf8', (e, d) => send(res, 200, e ? 'null' : d, 'application/json', { 'Cache-Control': 'no-store' }));
      return;
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', c => { body += c; if (body.length > 8e6) req.destroy(); });
      req.on('end', () => {
        try {
          const o = JSON.parse(body);
          if (!o || !o.data) throw new Error('invalid');
          fs.writeFileSync(SAVE_FILE, JSON.stringify({ updatedAt: Date.now(), data: o.data }));
          send(res, 200, '{"ok":true}', 'application/json');
        } catch (e) { send(res, 400, '{"ok":false}', 'application/json'); }
      });
      return;
    }
  }

  if (url === '/neofarm' || url === '/neofarm/') {
    const f = path.join(GAME_DIR, 'index.html');
    fs.readFile(f, (e, d) => e ? send(res, 404, 'not found', 'text/plain') : send(res, 200, d, types['.html'], { 'Cache-Control': 'no-store' }));
    return;
  }
  if (url.startsWith('/neofarm/')) {
    const rel = url.slice('/neofarm/'.length);
    const f = path.join(GAME_DIR, path.normalize(rel).replace(/^(\.\.[\/\\])+/, ''));
    if (!f.startsWith(path.resolve(GAME_DIR))) { send(res, 403, 'forbidden', 'text/plain'); return; }
    fs.readFile(f, (e, d) => e ? send(res, 404, 'not found', 'text/plain') : send(res, 200, d, types[path.extname(f)] || 'application/octet-stream', { 'Cache-Control': 'no-store' }));
    return;
  }
  send(res, 404, 'not found', 'text/plain');
}).listen(PORT, '0.0.0.0', () => console.log('NeoFarm: jogo em /neofarm e save em /api/save (porta ' + PORT + ')'));
