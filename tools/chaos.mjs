// The story with two bots while everything goes wrong: reloads, the server killed or switched off, the Wi-Fi dropping.   PLAN=1 node tools/duo.mjs tools/chaos.mjs
import { bot, state } from './bot.mjs'; import { diff } from '../src/net/sync.js';
const PLANS = {
  1: { opening: ['reload', 'ba'], soup: ['kill', 1500], letter: ['reload', 'bo'], plant: ['offline', 'ba', 2500], key: ['stop', 4000], village: ['reload', 'both'], end: ['reload', 'ba'] },
  2: { opening: ['stop', 2500], door: ['reload', 'bo'], morning: ['reload', 'ba'], read: ['offline', 'bo', 2500], dig: ['kill', 1500], water: ['reload', 'both'], gateopen: ['reload', 'bo'], share: ['stop', 3000], end: ['kill', 1500] },
};
export default async ({ bo, ba, both, sleep, until, log, server }) => {
  const P = { bo, ba }, plan = { ...PLANS[process.env.PLAN || 1] }, start = (p) => p.ev(bot, { speed: 3, lazy: 60 }); await bo.open(); await bo.ready(); await ba.open(); await ba.ready();
  await until(async () => (await both(() => !!document.querySelector('#room .go .btn:not([disabled])'))).every(Boolean)); await both(() => [...document.querySelectorAll('#room .go .btn')][0].click()); await start(bo); await start(ba); const t0 = Date.now(); let last = '', same = Date.now(), worst = 0; const ORDER = ['opening', 'door', 'soup', 'bed', 'morning', 'letter', 'read', 'dig', 'plant', 'water', 'bramble', 'key', 'gate', 'gateopen', 'village', 'loaf', 'share', 'end', 'free'];
  for (;;) {
    await sleep(150); let a, b; try { [a, b] = await both(state); } catch { await sleep(300); continue; } const k = a.step + '|' + b.step; if (k !== last) { last = k; same = Date.now(); worst = Math.max(worst, Math.abs(ORDER.indexOf(a.step) - ORDER.indexOf(b.step))); }
    const ev = plan[a.step] || plan[b.step]; if (ev) {
      const s = plan[a.step] ? a.step : b.step; delete plan[s]; log(((Date.now() - t0) / 1000).toFixed(1).padStart(5), s.padEnd(9), ev.join(' ')); const [what, who, ms] = ev; await sleep(200 + Math.random() * 500);
      if (what === 'reload') { const l = who === 'both' ? [bo, ba] : [P[who]]; await Promise.all(l.map(async (p) => { await p.reload(); await start(p); })); } else if (what === 'offline') { const p = P[who]; await p.ev(() => { __G.duo.link.ws.close(); const W = window.WebSocket; window.WebSocket = class { constructor() { setTimeout(() => this.onclose?.(), 50); } get readyState() { return 3; } close() {} }; window.__W = W; }); await sleep(ms); await p.ev(() => { window.WebSocket = window.__W; }); } else { await server[what](); await sleep(who); await server.start(); } same = Date.now();
    }
    if (a.step === 'free' && b.step === 'free' && !Object.keys(plan).length) break; if (Date.now() - same > 25000) { log('STUCK', JSON.stringify(a), '\n', JSON.stringify(b)); await bo.shot('c1'); await ba.shot('c2'); process.exitCode = 1; throw new Error('stuck'); }
  }
  const w = await until(async () => { const r = (await both(() => { const L = __G.duo.link; return JSON.stringify([L.base, L.fly.length, L.rev, __G.state]); })).map(JSON.parse); return r[0][2] === r[1][2] && !r[0][1] && !r[1][1] ? r : null; }, 12000, 'both to be at the same place'), dif = [...diff(w[0][0], w[1][0]), ...diff(w[0][3], w[1][3])], S = await bo.ev(() => ({ inv: __G.state.inv, brass: __G.state.flags.brasskey, day: __G.time.day, n: __G.state.story.n, box: __G.state.post.box.length, snacks: __G.state.stats.snacks })); log('finished in', ((Date.now() - t0) / 1000).toFixed(0), 's; most steps apart:', worst, '; differences:', dif.length, JSON.stringify(dif).slice(0, 500), JSON.stringify(S)); if (dif.length || worst > 1) throw new Error('not equal');
};
