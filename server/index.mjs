// The whole server: gives out the game's files and keeps two players in step.   node server/index.mjs
//   node server/index.mjs --backup            make a copy of everything now
//   node server/index.mjs --restore [file]    go back to a copy (the newest one if no file is given)
// Settings, all optional: PORT, DATA_DIR, BACKUP_DIR (see store.mjs), MAX_HOMES.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto'; import dgram from 'node:dgram'; import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws'; import { Store, places, restore } from './store.mjs'; import { Homes } from './homes.mjs'; import { qrText } from '../src/net/qr.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), port = +process.env.PORT || 8830, spots = places(root), store = new Store(spots);
/** This device's own address on the Wi-Fi. Newer Androids do not let programs list their networks, so there is a second way: ask which address would be used to reach another one. Nothing is sent. */
let myIp = ''; const LAN = /^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./; async function lookUp() { const l = []; try { for (const [n, a] of Object.entries(os.networkInterfaces())) for (const x of a) if (x.family === 'IPv4' && !x.internal && LAN.test(x.address)) l.push([/^(wl|ap|swlan|en|Wi-?Fi)/i.test(n) ? 0 : 1, x.address]); } catch {} const via = await new Promise((r) => { try { const s = dgram.createSocket('udp4'), end = (v) => { try { s.close(); } catch {} r(v); }; s.on('error', () => end('')); s.connect(9, '192.0.2.1', () => { let a = ''; try { a = s.address().address; } catch {} end(LAN.test(a) ? a : ''); }); } catch { r(''); } }); return (myIp = via || l.sort((a, b) => a[0] - b[0])[0]?.[1] || ''); }
const where = () => (myIp ? [`http://${myIp}:${port}`] : []);
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? null : process.argv[i + 1] || ''; };
if (arg('restore') !== null) { const from = arg('restore') || store.backups()[0] || store.backups(spots.out)[0]; if (!from) { console.log('There are no copies yet.'); process.exit(1); } try { const aside = restore(spots, from); console.log(`Done. The game now uses the copy ${from}.${aside ? `\nWhat was there before is kept as ${aside}.` : ''}`); process.exit(0); } catch (e) { console.log(e.message); process.exit(1); } }
if (arg('backup') !== null) { await store.start(); const b = store.backup(true); console.log(b ? `Copy made: ${b.to}${b.out ? '\nand also:   ' + b.out : ''}` : 'There is nothing to copy yet.'); store.stop(); process.exit(b ? 0 : 5); }
const homes = new Homes(store, { max: +process.env.MAX_HOMES || 20, where });
const APP = !!process.env.BOBA_APP; if (APP) for (const s of [process.stdout, process.stderr]) s.on('error', () => {}); // inside the Android app nobody may be listening any more while the last things are saved
let ready = false, stopping = false; const version = () => { try { return fs.readFileSync(path.join(root, 'build/version.txt'), 'utf8').trim(); } catch { return 'dev'; } }, V = version();

// ------------------------------------------------------------ files. Only these folders are ever given out.
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }, OK = /^\/(index\.html|manifest\.webmanifest|(build|fonts|icons)\/[\w.-]+)$/, cache = new Map();
function file(url) { const p = path.join(root, url), st = fs.statSync(p), was = cache.get(url); if (was && was.m === st.mtimeMs) return was; const body = fs.readFileSync(p), type = TYPES[path.extname(p)] || 'application/octet-stream', f = { m: st.mtimeMs, body, type, gz: /text|json|svg/.test(type) ? zlib.gzipSync(body, { level: 9 }) : null, tag: '"' + crypto.createHash('sha1').update(body).digest('hex').slice(0, 16) + '"' }; cache.set(url, f); return f; }
const server = http.createServer((q, r) => {
  r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('referrer-policy', 'no-referrer'); let url; try { url = decodeURIComponent(new URL(q.url, 'http://x').pathname); } catch { r.writeHead(400).end(); return; }
  if (url === '/healthz') { r.writeHead(ready && !stopping ? 200 : 503, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify({ ok: ready, game: 'bobahome-together', where: where(), players: wss.clients.size, version: V, run: process.env.BOBA_APP })); return; }
  const pic = /^\/pic\/([A-Z-]+)\/([\w.-]+)\.jpg$/.exec(url); if (pic && ready) { const b = store.jpg(pic[1], pic[2]); if (!b) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=31536000, immutable', 'content-length': b.length }).end(Buffer.from(b)); return; }
  if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405).end(); return; } if (url === '/') url = '/index.html'; if (!OK.test(url)) { r.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); return; }
  try { const f = file(url), long = /^\/(fonts|icons)\//.test(url), h = { 'content-type': f.type, etag: f.tag, vary: 'accept-encoding', 'cache-control': long ? 'public, max-age=2592000' : 'no-cache' }; if (url === '/index.html') h['content-security-policy'] = "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' ws: wss:; worker-src 'self' blob:; frame-ancestors 'self'"; if (q.headers['if-none-match'] === f.tag) { r.writeHead(304, h).end(); return; } const gz = f.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || ''); if (gz) h['content-encoding'] = 'gzip'; const b = gz ? f.gz : f.body; h['content-length'] = b.length; r.writeHead(200, h).end(q.method === 'HEAD' ? undefined : b); } catch { r.writeHead(404, { 'content-type': 'text/plain' }).end('Not found'); }
});

// ------------------------------------------------------------ players
const wss = new WebSocketServer({ noServer: true, maxPayload: 5e6, perMessageDeflate: { threshold: 2048, concurrencyLimit: 4 } }), tries = new Map(), who = (q) => q.socket.remoteAddress || '';
setInterval(() => tries.clear(), 60000).unref();
const often = (ip, n = 240) => { const k = (tries.get(ip) || 0) + 1; tries.set(ip, k); return k > n; };
server.on('upgrade', (q, sock, head) => { let ok = q.url.split('?')[0] === '/play'; const o = q.headers.origin; if (ok && o) try { ok = new URL(o).host === q.headers.host; } catch { ok = false; } if (!ok || stopping) { sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; } wss.handleUpgrade(q, sock, head, (ws) => wss.emit('connection', ws, q)); });
wss.on('connection', (ws, q) => {
  const ip = who(q), c = { home: null, seat: null, sid: null, raw: (s) => { if (ws.readyState === 1) ws.send(s); }, send: (m) => c.raw(JSON.stringify(m)), end: () => ws.close(1000) }; ws.alive = true; let budget = 400; ws.fill = () => { budget = Math.min(400, budget + 150); }; let line = Promise.resolve();
  c.send({ t: 'hi', v: V, ready }); ws.on('pong', () => { ws.alive = true; }); ws.on('error', () => {}); ws.on('close', () => { c.home?.leave(c); c.home = null; });
  ws.on('message', (data, bin) => { ws.alive = true; if (bin || --budget < 0) return; let m; try { m = JSON.parse(data); } catch { return; } if (!m || typeof m !== 'object') return; line = line.then(() => on(m)).catch((e) => { console.warn('message failed:', m.t, e.message); if (['homes', 'join', 'create', 'days', 'day'].includes(m.t)) c.send({ t: 'err', code: 'store', re: m.t }); }); });
  const err = (code, re) => c.send({ t: 'err', code, re }), sit = (h, m) => { const e = h.join(c, m); if (e) return err(e, m.t); h.welcome(c); };
  async function on(m) {
    const h = c.home; switch (m.t) {
      case 'p': if (h) { h.last[c.seat] = m; h.on[c.seat === 'bo' ? 'ba' : 'bo']?.send(m); } return;
      case 'ops': h?.ops(c, m); return;
      case 'clock': h?.clock(c, m); return;
      case 'm': h?.on[c.seat === 'bo' ? 'ba' : 'bo']?.send(m); return;
      case 'prog': if (h && Array.isArray(m.at)) { h.prog[c.seat] = m.at.slice(0, 3); h.on[c.seat === 'bo' ? 'ba' : 'bo']?.send({ t: 'prog', seat: c.seat, at: h.prog[c.seat] }); } return;
      case 'ping': c.send({ t: 'pong', at: m.at }); return;
      case 'homes': if (!ready) return err('store', 'homes'); c.send({ t: 'homes', list: homes.list(), where: where() }); return;
      case 'create': { if (often(ip) || often(ip + '+', 20)) return err('slow', 'create'); if (!ready) return err('store', 'create'); const x = await homes.create(m.doc, { code: m.code, uid: m.uid }); if (typeof x === 'string') return err(x, 'create'); return sit(x, m); }
      case 'join': {
        if (often(ip)) return err('slow', 'join'); if (!ready) return err('store', 'join'); if (h) { h.leave(c); c.home = null; } const x = await homes.open(m.code); if (!x) return err('none', 'join'); if (ws.readyState !== 1) return;
        // This device has seen something newer than the server has (the server restarted before it could save): ask for that copy.
        if (m.uid === x.uid && m.epoch === x.meta.epoch && m.rev > x.rev && !m.asked) { c.send({ t: 'want', have: x.rev }); return; } if (m.doc && m.uid === x.uid && m.epoch === x.meta.epoch && m.rev > x.rev && m.doc.time?.day >= 1 && m.doc.bears?.bo) { x.doc = m.doc; x.rev = m.rev; if (Number.isInteger(m.seq)) x.meta.seqs[m.sid] = Math.max(m.seq, x.meta.seqs[m.sid] || 0); const o = x.on[m.seat === 'bo' ? 'ba' : 'bo']; if (o) x.welcome(o); x.touch(); } return sit(x, m); }
      case 'leave': h?.leave(c); c.home = null; return;
      case 'flush': if (h) await h.flush(); return;
      case 'days': if (h) c.send({ t: 'days', list: store.days(h.code) }); return;
      case 'day': { if (!h) return; await h.flush(); const d = store.day(h.code, m.day | 0); if (!d || !h.replace(d)) err('none', 'day'); return; }
      case 'pics': if (h) c.send({ t: 'pics', list: store.pics(h.code) }); return;
      case 'pic': { const u = /^data:image\/jpeg;base64,([\w+/=]+)$/.exec(m.url || ''); if (!h || !u || !/^[\w.-]{1,40}$/.test(m.id || '') || u[1].length > 2e6) return; store.addPic(h.code, m.id, { kind: String(m.kind || 'photo').slice(0, 20), caption: String(m.caption || '').slice(0, 120), day: m.day | 0, by: c.seat }, Buffer.from(u[1], 'base64')); h.tell({ t: 'pic', id: m.id, by: c.seat }); return; }
      case 'unpic': if (h && typeof m.id === 'string') { store.dropPic(h.code, m.id); h.tell({ t: 'pic', gone: m.id, by: c.seat }); } return;
      case 'replace': if (h && !h.replace(m.doc)) err('bad', 'replace'); return;
    }
  }
});
setInterval(() => { for (const ws of wss.clients) { if (!ws.alive) { ws.terminate(); continue; } ws.alive = false; ws.ping(); } }, 4500).unref(); setInterval(() => { for (const ws of wss.clients) ws.fill?.(); }, 1000).unref();

// ------------------------------------------------------------ starting and stopping
server.on('error', (e) => { console.log(e.code === 'EADDRINUSE' ? `The game is already running here. Open http://localhost:${port}` : e.message); process.exit(e.code === 'EADDRINUSE' ? 3 : 1); });
const hello = () => { const w = where()[0]; console.log(`\n  Bo and Ba’s Home is open!\n\n  On this device:        http://localhost:${port}\n  On the other device:   ${w || '(no Wi-Fi yet. I will keep looking.)'}\n${w && process.stdout.isTTY ? '\n' + qrText(w) : ''}\n  Your game is kept in   ${store.file}\n${APP ? '' : '  To stop, press Ctrl and C together.\n'}`); };
await store.start().catch((e) => { console.error('The database would not open: ' + e.message); process.exit(4); }); ready = true; await lookUp(); server.listen(port, '0.0.0.0', hello);
setInterval(async () => { const was = myIp; await lookUp(); if (myIp && myIp !== was) hello(); }, 20000).unref(); const copy = () => { try { store.backup(); } catch (e) { console.warn('The daily copy did not work:', e.message); } }; setInterval(copy, 1800000).unref();
async function stop(sig) { if (stopping) return; stopping = true; console.log('\nSaving everything…'); setTimeout(() => process.exit(1), 25000).unref(); await homes.close(); copy(); store.stop(); await new Promise((r) => setTimeout(r, 400)); console.log('All saved. Goodbye!'); process.exit(0); }
for (const s of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(s, () => stop(s)); process.on('message', (m) => m === 'stop' && stop('stop')); if (APP) process.stdin.on('end', () => stop('app')).on('error', () => {}).resume(); // inside the Android app: when the app goes, save and go too
 process.on('unhandledRejection', (e) => console.error('unhandled:', e));
