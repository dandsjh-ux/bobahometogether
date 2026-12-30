// The twelve neighbours: where they are all day, what they say, gifts, five teacups of friendship and what each cup brings.
import { Actor } from '../core/actor.js';
import { clamp, listText } from '../core/util.js';
import { PEOPLE, CUPS, cupsFor } from '../data/people.js';
import { SHOPS, GREEN, BANDSTAND, VILLAGE_WELL, BOARD, HOME, WOOD_CLEARING, frontOf } from '../world/layout.js';
import { item, itemName, baseId, qualityOf, ITEMS } from '../data/items.js';
import { FURN } from '../data/furniture.js';
import { outfit } from '../data/outfits.js';
import { SCENES, CUP_RECIPE, CUP_GIFT } from '../data/scenes.js';
import { BREAKFAST } from '../data/guests.js';
import marla from '../data/dialogue/marla.js'; import oswin from '../data/dialogue/oswin.js'; import pim from '../data/dialogue/pim.js'; import juniper from '../data/dialogue/juniper.js'; import nori from '../data/dialogue/nori.js'; import clementine from '../data/dialogue/clementine.js'; import quill from '../data/dialogue/quill.js'; import tilly from '../data/dialogue/tilly.js'; import alder from '../data/dialogue/alder.js'; import maple from '../data/dialogue/maple.js'; import tansy from '../data/dialogue/tansy.js'; import fig from '../data/dialogue/fig.js';
const LINES = { marla, oswin, pim, juniper, nori, clementine, quill, tilly, alder, maple, tansy, fig }, IDS = Object.keys(PEOPLE);
const FEST = { picnic: 'blossom', seedfair: 'seedfair', regatta: 'regatta', derby: 'derby', harvest: 'harvest', moon: 'moon', snowbear: 'snowbear', longnight: 'longnight' };
const at = (x, z, face, anim, tag = 'out') => ({ x, z, face, anim, tag }); const ring = (deg, r, anim) => { const a = deg * Math.PI / 180; return at(GREEN.x + Math.sin(a) * r, GREEN.z + 3 + Math.cos(a) * r, a + Math.PI, anim); };
const work = (id, anim) => { const p = frontOf(SHOPS.find((s) => s.keeper === id), 1.5, 2.1); return at(p.x, p.z, p.face, anim, 'shop'); };
const DAY = { // four stops each: morning, midday, late afternoon, evening
  marla: [work('marla'), work('marla', 'drink'), work('marla'), ring(40, 5.5, 'eat')], oswin: [work('oswin', 'read'), at(136.6, 38, Math.PI, 'read'), work('oswin'), ring(80, 6)],
  pim: [work('pim'), work('pim'), at(126, 38, 2, 'plant'), at(134.4, 24.4, 2.6, 'eat')], juniper: [work('juniper', 'knit'), work('juniper'), ring(100, 6.5, 'knit'), work('juniper', 'yawn')],
  nori: [work('nori'), at(143, 47, 0, 'wave'), work('nori'), at(137, 33.6, 1.5)], clementine: [work('clementine', 'drink'), work('clementine'), work('clementine', 'drink'), ring(130, 6.2, 'sit')],
  quill: [work('quill', 'read'), work('quill'), at(125, 21, 0.6, 'scratch'), work('quill', 'read')], tilly: [work('tilly'), work('tilly'), work('tilly', 'scratch'), ring(-40, 5.8)],
  alder: [work('alder'), work('alder'), at(148, 46.5, -2.2), work('alder', 'yawn')], maple: [work('maple', 'read'), at(140.6, 34.2, -1.6, 'wave'), work('maple'), ring(-80, 6, 'yawn')],
  tansy: [ring(-20, 6.4, 'sit'), ring(-20, 6.4, 'sit'), ring(0, 6.6, 'sit'), ring(-20, 6.4, 'yawn')], fig: [null, at(BANDSTAND.x - 1, BANDSTAND.z + 3.6, 0, 'dance'), at(BANDSTAND.x + 1.4, BANDSTAND.z + 3.8, 0.3, 'read'), at(BANDSTAND.x, BANDSTAND.z + 3.7, 0, 'dance')],
};
const VISIT = { garden: at(22.6, 30.2, 0.4), hammock: at(HOME.hammock.x + 1.3, HOME.hammock.z + 1.5, 0, 'yawn'), pond: at(35.6, 27.4, 2.2), field: at(18, 34, 0.4, 'scratch') };
export default {
  id: 'people', defaults: () => ({ p: {}, just: {}, visitor: null, guest: null, stayed: {} }),
  init(G) {
    this.G = G; G.people = this; this.s = G.state.people; this.a = {}; this.opts = []; this.t = 0; this.near = 0; this.mut = 20; for (const id of IDS) this.s.p[id] ??= { pts: 0, known: [], used: {}, th: {} };
    const J = (k, o = {}) => (this.s.just[k] = { d: G.time.day, ...o });
    G.bus.on('built', (id) => J(FURN[id] ? 'x' : ['kitchen', 'bathroom'].includes(id) ? id : 'house', { room: id })); G.bus.on('cook', (d, k) => J('cook', { dish: itemName(k || d) })); G.bus.on('catch', (f) => J('catch', { fish: ITEMS[f]?.name || f?.name || f })); G.bus.on('tool', () => J('tool')); G.bus.on('plotdone', (p) => J('plot', { plot: p?.name || 'land' })); G.bus.on('keepsake', (k) => J('keepsake', { friend: G.farm?.keepsakeName?.(k) || 'old thing' }));
    this._no = { loc: 'none', hidden: true, pos: { x: 1e4, z: 1e4 } }; for (const id of IDS) { G.world.addSpot({ id: 'n_' + id, r: 2, h: 1.6, priority: 0.35, icon: 'talk', label: () => (this.s.p[id].met ? PEOPLE[id].first : 'Say hello'), when: () => !this.a[id]?.busyStory && !this.a[id]?.busy, act: () => this.menu(id) }); Object.defineProperty(G.world.spots.get('n_' + id), 'actor', { get: () => this.a[id] || this._no }); }
  },
  start() { for (const id of ['tansy', 'marla']) this.actor(id); this._plan(true); },
  // ------------------------------------------------------------ who is where
  /** The walking neighbour. Made the first time anyone needs them. */
  actor(id) { const p = PEOPLE[id]; if (!p) return null; if (this.a[id]) return this.a[id]; const G = this.G, a = new Actor(G, { id, name: p.first, kind: p.animal, voice: p.voice, colour: p.colour, x: 132, z: 40, loc: 'out', speed: { pim: 4.4, maple: 4.2, tansy: 1.1, clementine: 1.6 }[id] || 2.4 }); a.hidden = true; a.person = id; this.a[id] = a; const w = this.where(id); this._put(a, w); return a; },
  seg() { const h = this.G.time.min / 60; return h < 11 ? 0 : h < 15 ? 1 : h < 18 ? 2 : h < 21.5 ? 3 : 4; },
  where(id) {
    const G = this.G, g = this.seg(), dos = G.time.dayOfSeason, u = this.s.guest; if (u?.id === id && u.d === G.time.day && G.time.min >= 300 && G.time.min < 540) return u.spot; if (G.evenings?.isMarket?.()) { const m = this._market(id); if (m) return m; } if (g === 4) return null; if (id === 'tansy' && G.time.day === 1 && !G.state.story?.done?.arrive && G.time.min > 1080) return null; if (G.festivals?.today?.() && G.time.min >= 600 && G.time.min < 1140) { const i = IDS.indexOf(id); return ring(i * 30 + 15, 7.6 + (i % 2), i % 3 ? undefined : 'happy'); }
    if (this.s.visitor?.id === id && this.s.visitor.d === G.time.day && G.time.min >= 840 && G.time.min < 1020) { const v = VISIT[this.s.visitor.at]; return { ...v, home: true }; }
    if (['fig', 'pim'].includes(id) && dos % 7 === 5 && g === 3) return id === 'fig' ? at(133.2, 24.4, -1, 'eat') : DAY.pim[3]; const w = DAY[id][g]; if (!w) return null;
    if (G.time.wet && w.tag !== 'shop' && !['nori', 'clementine', 'fig', 'tansy'].includes(id) && g < 3) return DAY[id].find((q) => q?.tag === 'shop'); if (id === 'alder' && g === 2 && dos % 3 === 0) return at(WOOD_CLEARING.x + 3, WOOD_CLEARING.z + 3, -2, 'sit', 'wood'); return w;
  },
  /** Who comes to the night market: Fig always, three neighbours behind their own stalls, and five others who change from night to night. */
  _market(id) {
    if (id === 'fig') return at(BANDSTAND.x, BANDSTAND.z + 3.7, 0, 'dance'); const C = this.G.charms, own = C?.standing(id); if (own) return at(own.x, own.z, own.face, undefined, 'market'); const d = this.G.time.day, who = IDS.filter((q) => q !== 'fig' && !C?.standing(q) && (this.s.guest?.id !== q)), i = [0, 1, 2, 3, 4].findIndex((k) => who[(d * 3 + k * 2) % who.length] === id); if (i < 0) return null;
    const [x, z, f, an] = [[3.4, 7.6, -2.4, 'happy'], [-3.8, 7.4, 2.5, 'happy'], [6.6, 4.6, -2, 'eat'], [-6.4, 5, 2, 'eat'], [5.2, 9.4, -2.7, 'sit']][i]; return at(BANDSTAND.x + x, BANDSTAND.z + z, f, an, 'market');
  },
  _put(a, w) { if (!w) { a.hidden = true; a.wh = null; return; } a.hidden = false; a.wh = w; const loc = w.loc || 'out', f = this.G.world.gridOf(loc).nearestFree(w.x, w.z, 3) || w; a.place(f.x, f.z, w.face, loc); a.idle(); if (w.anim) a.play(w.anim); },
  /** Send everyone to their stop: walking if someone could see, otherwise simply there. */
  _plan(jump) {
    const P = this.G.player.pos; for (const id in this.a) {
      const a = this.a[id]; if (a.busyStory || a.busy) continue; const w = this.where(id), o = a.wh; if (!jump && ((!w && !o) || (w && o && w.x === o.x && w.z === o.z && w.anim === o.anim))) continue;
      if ((w?.loc || 'out') !== a.loc) { if (a.loc === this.G.world.loc && !a.hidden && !jump) this._bye(a); else this._put(a, w); continue; }
      const d = Math.hypot(a.pos.x - P.x, a.pos.z - P.z), far = !w ? 0 : Math.hypot(w.x - P.x, w.z - P.z); if (jump || a.hidden || !w || d > 40 || far > 60 || this.G.world.loc !== 'out') { this._put(a, w); continue; } a.wh = w; a.idle(); a.walkTo(w.x, w.z, { face: w.face }).then((ok) => { if (a.wh !== w || a.busy) return; if (!ok) { if (a.distTo(this.G.player) > 14) this._put(a, w); return; } if (w.anim) a.play(w.anim); });
    }
  },
  atWork(id) { return this.where(id)?.tag === 'shop'; },
  minute(G) { this._plan(); },
  morning(G, news) { this._visitor(); this._guest(news); this._plan(true); },
  /** The room upstairs, or beside the parlour, that has been made a guest room. */
  guestRoom() { const R = this.G.house?.s?.rooms || {}; return ['side', 'west', 'east', 'attic'].find((r) => this.G.builder?.has(r) && R[r]?.kind === 'guest'); },
  /** With a guest room ready, a neighbour from the second cup up sometimes stays the night and is there for breakfast until nine. */
  _guest(news) {
    const G = this.G, s = this.s, day = G.time.day, r = G.dayRng('guest'), first = !Object.keys(s.stayed ??= {}).length; s.guest = null; if (!this.guestRoom() || G.festivals?.today?.()) return;
    const last = Math.max(-9, ...Object.values(s.stayed)); if (!first && (day - last < 3 || r() > 0.5)) return; const c = IDS.filter((id) => this.cups(id) >= 2 && s.visitor?.id !== id).sort((a, b) => (s.stayed[a] || 0) - (s.stayed[b] || 0)); if (!c.length) return;
    const id = c[Math.floor(r() * Math.min(3, c.length))], k = G.builder.has('kitchen'); s.stayed[id] = day; s.guest = { id, d: day, ate: false, spot: k ? { x: 0.9, z: 0.6, face: 0, loc: 'h_kitchen', tag: 'guest' } : { x: 1.6, z: 0.9, face: 0, loc: 'h_main', tag: 'guest' } };
    news?.push({ icon: 'bed', text: `${PEOPLE[id].first} stayed the night! Come and have breakfast in the ${k ? 'kitchen' : 'cottage'} before nine o’clock.` });
  },
  async _bye(a) { if (a.busyStory) return; a.busyStory = true; a.play('wave', { dur: 1.6 }); a.say('[happy] Thank you so much for having me to stay!'); await this.G.sched.wait(2.2); await this.G.ui.fade?.(() => { a.busyStory = false; this._put(a, this.where(a.person)); }, ''); a.busyStory = false; },
  /** Breakfast for three: a kind word, a page of the storybook and something left on the pillow. */
  async breakfast(id) {
    const G = this.G, a = this.actor(id), B = BREAKFAST[id], u = this.s.guest; if (a.busy || G.locked) return; a.busy = 'talk'; u.ate = true; const own = !G.cam.taken; a.stop(); a.faceTo(G.player); G.player.faceTo(a);
    if (own) G.cam.shot({ x: (a.pos.x + G.player.pos.x) / 2, z: (a.pos.z + G.player.pos.z) / 2, y: a.pos.y + 0.8, yaw: G.cam.yaw, pitch: 0.5, dist: 6 }, 0.8);
    try {
      a.play('wave', { dur: 1.4 }); await a.talk(B.lines); if (G.partner.loc === G.player.loc) { G.partner.play('happy', { dur: 1.4 }); await G.partner.talk('[love] May I have some more toast, please?'); }
      await G.ui.narrate([{ text: B.page }], { title: 'Breakfast for three', art: 'teacup' }); const [g, n] = B.gift; G.add(g, n); G.audio.sfx('gift'); this.addFriend(id, 20); G.stat('guests'); this.s.p[id].hi = G.time.day; this.s.p[id].n = 1; G.bus.emit('chat', id);
    } finally { if (own) G.cam.release(); a.busy = null; a.idle(); G.save(); }
  },
  /** From the second cup, a neighbour may drop by in the afternoon. */
  _visitor() { const G = this.G, r = G.dayRng('visitor'); this.s.visitor = null; if (G.time.wet || G.festivals?.today?.()) return; const c = IDS.filter((id) => this.cups(id) >= 2); if (!c.length || r() > 0.45) return; const k = Object.keys(VISIT); this.s.visitor = { id: c[Math.floor(r() * c.length)], at: k[Math.floor(r() * k.length)], d: G.time.day }; },
  update(G, dt) {
    this.t -= dt; if (this.t > 0) return; const step = 0.4 - this.t; this.t = 0.4; const P = G.player; if (P.loc !== 'out') return;
    for (const id of IDS) { const w = this.a[id] ? this.a[id].wh : this.where(id); if (!w) continue; const x = this.a[id] ? this.a[id].pos.x : w.x, z = this.a[id] ? this.a[id].pos.z : w.z, d = Math.hypot(x - P.pos.x, z - P.pos.z); if (!this.a[id]) { if (d < 48 && !G.locked) { this.actor(id); break; } continue; } const a = this.a[id]; if (!a.busyStory && !a.busy) a.hidden = d > 52; }
    this.mut -= step; if (this.mut < 0 && !G.locked && !G.ui.busy && !G.ui.bubbles.size) { this.mut = 9 + Math.random() * 14; const l = Object.values(this.a).filter((a) => !a.hidden && !a.busy && !a.busyStory && a.distTo(P) < 11); const a = l[Math.floor(Math.random() * l.length)]; if (a) { const L = LINES[a.person], p = this.s.p[a.person]; if (p.met && a.waved !== G.time.day) { a.waved = G.time.day; a.say(this._f(L.wave[Math.floor(Math.random() * L.wave.length)], a.person)); a.play('wave', { dur: 1.4 }); } else a.say(this._f(L.mutter[Math.floor(Math.random() * L.mutter.length)], a.person), { kind: 'think' }); } }
  },
  // ------------------------------------------------------------ words
  _tags(id) {
    const G = this.G, T = G.time, a = this.a[id], c = this.cups(id), near = G.partner.loc === G.player.loc && G.partner.distTo(G.player) < 9, F = G.farm?.counts?.() || {}, out = new Set([['spring', 'summer', 'autumn', 'winter'][T.season], G.who, T.weather, near ? 'near' : 'apart', 'at:' + (a?.wh?.tag || 'out')]);
    if (T.wet) out.add('wet').add('rain'); if (T.weather === 'storm') out.delete('rain'); if (T.hour < 8.5) out.add('early'); if (T.hour < 11) out.add('morning'); if (T.hour >= 18 || T.hour < 5) out.add('evening'); if (T.hour >= 21 || T.hour < 5) out.add('night'); for (let i = 1; i <= c; i++) out.add('c' + i); if (T.dayOfSeason % 7 === 5) out.add('friday'); if (T.s.tired) out.add('tired'); if (['sleep', 'lie'].includes(G.partner.anim)) out.add('nap');
    for (const k in this.s.just) if (T.day - this.s.just[k].d <= 2) out.add('just:' + k); const B = G.builder; if (B) { let n = 0; for (const r of ['kitchen', 'bathroom', 'bedroom', 'living', 'sunroom', 'side', 'west', 'east', 'attic', 'cellar', 'tower']) if (B.has(r)) { n++; out.add('room:' + r); const k = G.house?.s?.rooms?.[r]?.kind; if (k) out.add('room:' + k); } if (n >= 3) out.add('rooms3'); }
    const A = G.state.animals || {}, list = Array.isArray(A.list) ? A.list : Object.values(A.list || {}); if (list.length) out.add('animals'); if (list.some((q) => q.kind === 'hen')) out.add('birds'); if (list.some((q) => q.kind === 'duck')) out.add('ducks'); if (this._pet()) out.add('pet'); const pl = G.farm?.clearedCount?.() ?? 0; if (pl >= 3) out.add('plots3'); if (pl >= 6) out.add('plots6'); if ((F.flowers || G.farm?.flowers?.()?.length || 0) >= 4) out.add('garden').add('flowers');
    if (Object.keys(G.state.shops?.museum || {}).length) out.add('museum'); if (G.state.post?.read) out.add('read'); if (G.open('cove')) out.add('open:cove'); const fs = G.festivals?.next?.(), td = G.festivals?.today?.(), ls = G.festivals?.last?.(); for (const k in FEST) { if (td?.id === FEST[k]) out.add('on:' + k); else if (fs?.festival?.id === FEST[k] && fs.inDays <= 3) out.add('pre:' + k); if (ls && ls.id === FEST[k] && ls.ago <= 2) out.add('post:' + k); } return out;
  },
  _pet() { const p = this.G.state.animals?.pets || this.G.state.animals?.pet; const q = Array.isArray(p) ? p[0] : p && typeof p === 'object' ? (p.name ? p : Object.values(p)[0]) : null; return q?.name || null; },
  _f(t, id) { const G = this.G, J = this.s.just, hi = G.partner.id === 'bo'; return t.replace(/\{(\w+)\}/g, (_, k) => ({ me: G.player.name, mate: G.partner.name, mhim: hi ? 'him' : 'her', mhe: hi ? 'he' : 'she', dish: J.cook?.dish || 'supper', fish: J.catch?.fish || 'fish', plot: J.plot?.plot || 'land', friend: J.keepsake?.friend || 'old thing', room: J.house?.room || 'room', pet: this._pet() || 'little one', tomorrow: 'tomorrow' }[k] ?? '')); },
  /** Pick the most fitting line not heard lately. rows: [conditions, line, line…] */
  _pick(id, rows, bag, tags = this._tags(id)) { const u = (this.s.p[id].used[bag] ??= []); const ok = rows.map((r, i) => ({ r, i, c: r[0] ? r[0].split(' ') : [] })).filter((o) => o.c.every((c) => tags.has(c))); if (!ok.length) return null; const w = ok.map((o) => { const back = u.lastIndexOf(o.i), age = back < 0 ? 99 : u.length - back; return (o.c.some((c) => c.includes(':')) ? 9 : o.c.length ? 3 : 1.4) * (age > 24 ? 1 : age / 60) * (back === u.length - 1 && back >= 0 ? 0 : 1) + 1e-4; }); let q = Math.random() * w.reduce((a, b) => a + b, 0), k = 0; while (k < ok.length - 1 && (q -= w[k]) > 0) k++; u.push(ok[k].i); if (u.length > 40) u.shift(); return ok[k].r.slice(1).map((t) => this._f(t, id)); },
  say(id, text) { return this.actor(id)?.say(this._f(text, id)); },
  // ------------------------------------------------------------ talking
  /** Other parts add things to do with someone: {id, who, icon, text, when(), act()} */
  addOption(o) { this.opts = this.opts.filter((q) => !(q.id === o.id && q.who === o.who)); this.opts.push(o); },
  async menu(id) {
    if (this.s.guest?.id === id && !this.s.guest.ate && this.actor(id).wh?.tag === 'guest') return this.breakfast(id);
    const G = this.G, a = this.actor(id), p = this.s.p[id], L = LINES[id], day = G.time.day, most = G.duo.on ? 6 : 3; if (a.busy || G.locked) return; a.busy = 'talk'; const mine = (this.mine ??= {}), new2 = G.duo.on && id === 'marla' && G.story.s.step === 'village' && !G.state.story.n[G.who]?.marla; // each player says hello to Marla on the first day a.stop(); const back = a.heading; a.idle(); a.faceTo(G.player); G.player.faceTo(a); if (G.partner.loc === 'out' && G.partner.distTo(a) < 6 && !G.partner.walking && !G.partner.lift) G.partner.faceTo(a);
    const own = !G.cam.taken; if (own) G.cam.shot({ x: (a.pos.x + G.player.pos.x) / 2, z: (a.pos.z + G.player.pos.z) / 2, y: a.pos.y + 1, yaw: G.cam.yaw, pitch: 0.42, dist: 7.5 }, 0.8);
    try {
      let lines; if (!p.met || new2) { p.met = day; G.stamp('friends', id); lines = L.meet.map((t) => this._f(t, id)); a.play('wave', { dur: 1.4 }); } else { const home = a.wh?.home; lines = p.hi === day ? [] : this._pick(id, L.hello, 'hello') || []; if (home && p.hi !== day) lines = [this._f((L.visit.find((v) => v[0] === this.s.visitor?.at) || L.visit.at(-1))[1], id)]; if (p.hi === day && p.n >= most) lines = [this._f(L.enough[day % L.enough.length], id)]; else lines = [...lines, ...this._next(id)]; if (!lines.length) lines = [this._f(L.hello[0][1], id)]; }
      const first = p.hi !== day; if (first) { p.hi = day; p.n = 0; } if (mine[id] !== day) { mine[id] = day; G.bus.emit('chat', id); } p.n = (p.n || 0) + 1; if (first) this.addFriend(id, 10);
      for (let go = true; go;) {
        const c = []; const S = SHOPS.find((s) => s.keeper === id); if (S && G.shops?.open && !a.wh?.home) c.push({ id: 'shop', text: id === 'clementine' ? 'Bath and tea' : id === 'maple' ? 'Post office' : 'Shop', icon: 'button', kind: 'gold' }); if (p.n < most) c.push({ id: 'chat', text: 'Chat', icon: 'talk' }); c.push({ id: 'gift', text: 'Give a gift', icon: 'gift' }); for (const o of this.opts) if ([].concat(o.who).includes(id) && (!o.when || o.when())) c.push({ id: 'o_' + o.id, text: typeof o.text === 'function' ? o.text() : o.text, icon: o.icon }); c.push({ id: 'bye', text: 'Bye for now', kind: 'plain' });
        const w = await a.talk(lines, { choices: c }); go = false; if (w === 'chat') { p.n++; lines = this._next(id); go = true; } else if (w === 'gift') { const r = await this._gift(id); if (r) { lines = r; go = true; } } else if (w === 'shop') { G.sched.after(0.05, () => G.shops.open(S.id)); } else if (w?.startsWith('o_')) { const o = this.opts.find((q) => 'o_' + q.id === w && [].concat(q.who).includes(id)); G.sched.after(0.05, () => o?.act()); }
      }
      await this._cups(id);
    } finally { if (own) G.cam.release(); a.busy = null; if (a.wh) G.sched.after(1.2, () => { if (!a.busy && !a.walking && a.wh) { if (Math.hypot(a.pos.x - a.wh.x, a.pos.z - a.wh.z) < 1.5) a.heading = a.wh.face ?? back; if (a.wh.anim) a.play(a.wh.anim); } }); G.save(); }
  },
  /** The next thing they have to say: a part of a running story once a day, or a chat line. */
  _next(id) { const G = this.G, p = this.s.p[id], L = LINES[id], c = this.cups(id); if (p.thd !== G.time.day && Math.random() < 0.55) { const t = L.threads.find((q) => q.cup <= c && (p.th[q.id] || 0) < q.parts.length && (p.thx?.[q.id] || 0) < G.time.day - 1); if (t) { const i = p.th[t.id] || 0; p.th[t.id] = i + 1; (p.thx ??= {})[t.id] = G.time.day; p.thd = G.time.day; return t.parts[i].map((q) => this._f(q, id)); } } return this._pick(id, L.chat, 'chat') || []; },
  // ------------------------------------------------------------ gifts
  /** love | like | fine */
  taste(id, key) { const P = PEOPLE[id], b = baseId(key), it = item(key); if (P.loves.includes(b) || (P.loves.includes('*new') && !this.G.state.shops?.museum?.[b] && ['fish', 'forage', 'shell', 'crop'].includes(it.cat)) || (P.loves.includes('muddle') && b.startsWith('muddle'))) return 'love'; return it.tags.some((t) => P.likes.includes(t)) || P.likes.includes(it.cat) ? 'like' : 'fine'; },
  async _gift(id) {
    const G = this.G, p = this.s.p[id], L = LINES[id].gift; if (p.gift === G.time.day) return [...L.again[G.time.day % L.again.length]].map((t) => this._f(t, id)); const key = await G.ui.pickItem({ title: `A gift for ${PEOPLE[id].first}`, icon: 'gift', filter: (k) => !['seed', 'tool'].includes(item(k).cat), empty: 'You have nothing to give just yet. Try growing, cooking or finding something first.', note: (k) => (p.known.includes(baseId(k)) ? { love: 'Loves it', like: 'Likes it', fine: '' }[this.taste(id, k)] : '') }); if (!key) return null; if (!G.take(key)) return null;
    const t = this.taste(id, key), b = baseId(key), a = this.actor(id); p.gift = G.time.day; if (t !== 'fine' && !p.known.includes(b)) p.known.push(b); G.audio.sfx('gift'); a.play(t === 'love' ? 'happy' : 'wave', { dur: 1.8 }); a.emote(t === 'love' ? 'love' : t === 'like' ? 'heart' : 'sparkle'); await G.sched.wait(1); this.addFriend(id, { love: 60, like: 30, fine: 12 }[t] + (qualityOf(key) ? 5 * qualityOf(key) : 0)); G.stat('gifts'); G.bus.emit('gift', id, key, t); const r = L[t]; return r[Math.floor(Math.random() * r.length)].map((q) => this._f(q, id));
  },
  // ------------------------------------------------------------ friendship
  points(id) { return this.s.p[id]?.pts || 0; }, cups(id) { return cupsFor(this.points(id)); }, discount(id) { return this.cups(id) >= 3 ? 0.1 : 0; },
  addFriend(id, n) { const p = this.s.p[id]; if (!p || !(n > 0)) return; if (this.G.charms?.on('kindribbon')) n *= 2; const c0 = cupsFor(p.pts); p.pts += n; const a = this.a[id]; if (a && !a.hidden && !a.busyStory) this.G.sched.after(0.2, () => this.G.ui.toast(`${PEOPLE[id].first} +${n}`, 'heart')); if (cupsFor(p.pts) > c0) this.G.dirty = true; },
  /** A cup filled since last time? Their words, then the present or the story. */
  async _cups(id) {
    const G = this.G, p = this.s.p[id], L = LINES[id], a = this.actor(id), P = PEOPLE[id]; p.cup ??= 0; while (p.cup < this.cups(id)) {
      const c = p.cup + 1; G.audio.sfx('fanfare'); a.play('happy', { dur: 2 }); await a.talk(L.cup[c].map((t) => this._f(t, id))); const S = SCENES[id][c]; if (S) { await a.talk(L.invite[c].map((t) => this._f(t, id))); await G.ui.fade?.(() => {}, ''); await G.ui.narrate(S.pages.map((t) => ({ text: t })), { title: S.title, art: id }); await a.talk(S.end); } p.cup = c;
      let what = '', icon = id; if (c === 1) { const r = CUP_RECIPE[id]; G.kitchen?.learn?.(r); what = `A new recipe: ${ITEMS[r]?.name || 'a family secret'}.`; icon = r; } if (c === 2) what = `From now on, ${P.first} may pop round to your home in the afternoon.`; if (c === 3) what = SHOPS.some((s) => s.keeper === id) ? 'Now that you are friends, everything in the shop costs a tenth less.' : id === 'fig' ? 'Now that you are friends, everything at the evening market costs a tenth less.' : 'Tansy presses a jingly pouch of buttons into your paws.'; if (c === 3 && id === 'tansy') G.earn(300, 'gift');
      if (c === 4) { const g = CUP_GIFT[id], n = []; if (g.f) { G.house.give(g.f, 1); n.push(FURN[g.f].name.toLowerCase()); } if (g.w) { G.state.wardrobe[g.w] = true; n.push(outfit(g.w).name.toLowerCase()); } for (const k in g.i || {}) { G.add(k, g.i[k], { quiet: true }); n.push(`${g.i[k]} ${ITEMS[k].name.toLowerCase()}`); } what = `A present: ${listText(n)}.`; icon = 'gift'; } if (c === 5) { G.house.give('portrait_' + id, 1); G.state.ribbons = (G.state.ribbons || 0) + 3; what = `A framed portrait of ${P.first} for your wall, and 3 ribbons.`; }
      await G.ui.card({ icon, title: `${P.first}: ${c === 1 ? 'first' : ['', '', 'second', 'third', 'fourth', 'fifth'][c]} teacup`, text: what }); G.save(true);
    }
  },
  /** For the Home Book. */
  page() { return IDS.map((id) => { const p = this.s.p[id]; return { id, name: PEOPLE[id].name, met: !!p.met, points: p.pts, likesKnown: p.known.map((k) => ITEMS[k]?.name || k) }; }); },
  /** Story lets go of someone it borrowed. */
  resume(id) { const a = this.a[id]; if (!a) return; a.busyStory = false; a.wh = { x: -1, z: -1 }; this._plan(); },
};
void clamp; void VILLAGE_WELL; void BOARD;
