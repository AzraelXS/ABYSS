// ABYSS server: serves the game, and keeps everyone's timeline.
// Each player's device plays out its own timeline (see the SIM notes in index.html). This server
// runs the lobby and the round clock, passes every player's path to the others 20 times a second,
// and holds a saved copy of each timeline so a locked phone or reloaded page returns to its own one.
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { WebSocketServer } = require('ws'), qrcode = require('qrcode-generator');

const PORT = +process.env.PORT || 8080;
const ROUND = +process.env.ROUND || 180;      // seconds in a timed round (rounds can also have no timer)
const PUBLIC = process.env.PUBLIC_URL || '';  // set this if people should join by a name instead of the IP
const MAX = 16;                               // the page can draw this many holes

const lanIP = () => Object.values(os.networkInterfaces()).flat().find(i => i.family === 'IPv4' && !i.internal && !/^172\.1[7-9]\./.test(i.address))?.address || 'localhost';
// People see the address they themselves used (home network or VPN), so the code works for whoever is beside them.
const where = req => PUBLIC || `http://${/^(localhost|127\.|\[::1\])/.test(req.headers.host || 'localhost') ? `${lanIP()}:${PORT}` : req.headers.host}`;

const server = http.createServer((req, res) => {
  const send = (type, body) => { res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }); res.end(body); };
  const url = req.url.split('?')[0];
  if (url === '/' || url === '/index.html') return send('text/html; charset=utf-8', fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').replace('</head>', '<script>window.LAN=1</script></head>'));
  if (url === '/where') return send('text/plain', where(req));
  if (url === '/qr.svg') { const q = qrcode(0, 'M'); q.addData(where(req)); q.make(); return send('image/svg+xml', q.createSvgTag({ cellSize: 4, margin: 12, scalable: true })); }
  res.writeHead(404); res.end();
});

const players = new Map();   // id -> { id, name, color, ws, p, at, save, done }
let round = null;
const live = () => [...players.values()].filter(p => p.ws);
const tell = (p, m) => { if (p.ws && p.ws.readyState === 1) p.ws.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const all = m => { const s = JSON.stringify(m); for (const p of live()) tell(p, s); };
const now = () => (Date.now() - round.began) / 1000;
const who = () => all({ k: 'who', round: ROUND, people: live().map(({ id, name, color }) => ({ id, name, color })) });
const deal = p => { p.slot ??= round.slots++; tell(p, { k: 'round', q: round.q, seed: round.seed, N: round.N, crowd: round.crowd, time: round.time, t: now(), slot: [p.slot % Math.max(round.crowd, 4), Math.max(round.crowd, 4)], save: p.save }); };

function start(timed) {
  if (round) return;
  const n = live().length; if (!n) return;
  round = { q: Date.now(), began: Date.now(), seed: Math.random() * 2 ** 31 | 0, N: n > 6 ? 9 : n > 3 ? 7 : 5, crowd: n, slots: 0, time: timed ? ROUND : 0 };   // time 0: no timer, it ends when everyone is done or gone
  for (const p of players.values()) { p.save = p.p = p.slot = undefined; p.done = p.bye = false; }
  live().forEach(deal); console.log(`round${timed ? '' : ' (no timer)'}: ${live().map(p => p.name || '?').join(', ')}`);
}
setInterval(() => {
  if (!round) return; const t = now(), L = live();
  // a locked phone gets 30 seconds to come back, but once everyone has left through the menu it's over
  if (round.time && t >= round.time || !L.length && (t > 30 || [...players.values()].every(p => p.bye)) || L.length && L.every(p => p.done)) { round = null; all({ k: 'end' }); return; }
  // someone silent for 3 seconds (locked phone) steps out of everyone's timeline until they return
  all({ k: 'ps', t, ps: L.filter(p => p.p && !p.done && Date.now() - p.at < 3000).map(p => [p.id, ...p.p]) });
}, 50);

const num = v => Number.isFinite(v) ? v : 0;
const wss = new WebSocketServer({ server, maxPayload: 1 << 18 });
wss.on('connection', ws => {
  let me = null; ws.alive = true; ws.on('pong', () => ws.alive = true); ws.on('error', () => {});
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.k === 'hi') {
      const first = !me, id = String(m.id).slice(0, 20);
      if (first) {
        if (!players.get(id)?.ws && live().length >= MAX) return ws.close(4002, 'full');
        me = players.get(id) || { id }; players.set(id, me); if (me.ws) me.ws.close(4001, 'opened elsewhere'); me.ws = ws;
      }
      me.bye = false; me.name = String(m.name || '').slice(0, 14); me.color = num(m.color) | 0; who(); if (first && round) deal(me);
    }
    if (!me) return;
    if (m.k === 'go') start(!!m.timed);
    if (m.k === 'bye') me.bye = true;
    if (!round || m.q !== round.q) return;
    if (m.k === 'p' && Array.isArray(m.p)) { me.p = m.p.slice(0, 5).map(num); me.at = Date.now(); }
    if (m.k === 'save') me.save = m.s;
    if (m.k === 'done') me.done = true;
  });
  ws.on('close', () => { if (me && me.ws === ws) { me.ws = null; who(); if (!round) players.delete(me.id); } });
});
setInterval(() => wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 8000);

server.listen(PORT, () => console.log(`ABYSS is up: http://${lanIP()}:${PORT}`));
