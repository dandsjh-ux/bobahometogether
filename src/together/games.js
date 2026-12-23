// Games for the two players: choosing, asking, the table they sit at, scores and results.
// Both devices run the same game from the same seed. Every move is sent in order and never lost (a move log, asked for again after a break).
import { el, addCSS, plural, rng } from '../core/util.js';
import { ico, icon } from '../ui/ui.js';
import { NAME } from './duo.js';
import pairs from './games/pairs.js';
import row4 from './games/row4.js';
import doodle from './games/doodle.js';
import blanket from './games/blanket.js';
import cake from './games/cake.js';
import peas from './games/peas.js';
import hide from './games/hide.js';
export const GAMES = [pairs, row4, doodle, blanket, cake, peas, hide];
const CSS = `#g2{position:fixed;inset:0;z-index:40;pointer-events:auto;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 30%,#eef6df,#cfe4c4 70%,#b9d6b0);color:var(--cocoa);padding:calc(12px + var(--safeT)) 16px calc(12px + var(--safeB));user-select:none;-webkit-user-select:none;touch-action:none}#g2.world{background:none;pointer-events:none;justify-content:space-between}#g2.world>*{pointer-events:auto}
#g2 .top{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;flex:none}#g2 .pl{display:flex;align-items:center;gap:10px;background:#fffdf6;border:4px solid var(--cream3);border-radius:40px;padding:4px 20px 4px 4px;font:700 22px/1 'Baloo 2';position:relative;transition:.25s;justify-self:start;min-height:66px}#g2 .pl.ba{justify-self:end;flex-direction:row-reverse;padding:4px 4px 4px 20px}#g2 .pl.go{border-color:var(--sun);box-shadow:0 0 0 5px rgba(244,183,64,.45);transform:scale(1.04)}#g2 .pl .f{width:54px;height:54px;border-radius:50%;overflow:hidden;background:#dff0d8;flex:none}#g2 .pl .f img,#g2 .pl .f svg{width:100%;height:100%;display:block}#g2 .pl .n{font-size:32px;color:var(--berry);min-width:22px;text-align:center}#g2.coop .pl .n{display:none}
#g2 .mid{display:flex;gap:10px;align-items:center;justify-content:center}#g2 .say{font:700 22px/1.15 'Baloo 2';text-align:center;background:#fffdf6;border-radius:24px;padding:10px 22px;min-height:46px;max-width:52vw;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 rgba(90,59,46,.12)}#g2 .x{width:58px;height:58px;border-radius:50%;border:0;background:var(--berry);color:#fff;font:800 36px/1 'Baloo 2';padding:0;flex:none;box-shadow:0 5px 0 var(--berry2)}#g2 .body{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;position:relative;margin-top:10px}#g2 .foot{flex:none;display:flex;gap:10px;justify-content:center;min-height:58px;margin-top:8px}#g2 .foot button.em{width:58px;height:58px;border-radius:50%;border:3px solid var(--cream3);background:#fffdf6;padding:9px}#g2 canvas.g2c{width:100%;height:100%;display:block;touch-action:none;border-radius:30px}
#g2 .emo{position:absolute;top:64px;left:10px;width:76px;height:76px;background:#fffdf6;border-radius:50%;padding:12px;box-shadow:0 5px 14px rgba(60,35,25,.3);animation:pop .3s;z-index:3}#g2 .ba .emo{left:auto;right:10px}#g2 .over{position:absolute;inset:0;display:grid;place-items:center;background:rgba(255,247,232,.78);z-index:6;border-radius:30px}#g2 .over .felt{padding:22px 34px 26px;text-align:center;max-width:640px}#g2 .over h2{font-size:34px;color:var(--berry)}#g2 .over p{font-size:20px;line-height:1.4;margin:8px 0 0}#g2 .over .go{display:flex;gap:12px;justify-content:center;margin-top:18px;flex-wrap:wrap}#g2 .over .big{width:104px;height:104px;margin:0 auto 4px}#g2 .stars{display:flex;gap:6px;justify-content:center;margin-top:8px}#g2 .stars .ico{width:46px;height:46px}#g2 .stars .off{opacity:.22;filter:grayscale(1)}
.g2-list{display:grid;grid-template-columns:1fr 1fr;gap:12px}.g2-list button{pointer-events:auto;display:flex;gap:14px;align-items:center;text-align:left;background:#fffdf6;border:3px solid var(--cream3);border-radius:26px 21px 28px 20px;padding:10px 14px;color:var(--cocoa);min-height:98px}.g2-list .ico{width:62px;height:62px;flex:none}.g2-list b{font:700 21px/1.1 'Baloo 2';display:block}.g2-list small{font:600 18px/1.2 'Nunito';color:var(--cocoa2);display:block}`;
const EMO = ['em_heart', 'em_happy', 'em_surprise', 'em_sad'], EMOW = { em_heart: 'Send a heart', em_happy: 'Send a laugh', em_surprise: 'Send a wow', em_sad: 'Send an oh no' };

/** The table both players sit at while a game is on. */
class Table {
  constructor(G, sys, def, o) {
    Object.assign(this, { G, sys, def, n: o.n, seed: o.seed, starter: o.first }); this.me = G.who; this.them = this.me === 'bo' ? 'ba' : 'bo'; this.relaxed = !!G.state.settings.noTiming; this.log = []; this.inN = 0; this.fns = {}; this.casts = {}; this.queue = Promise.resolve(); this.round = 0; this.again = {}; this.stops = [];
    const face = (id) => { const u = G.portrait?.(id, 120), n = el('div.pl.' + id, {}, el('div.f', { html: u ? `<img alt="" src="${u}">` : icon(id) }), el('span', { text: NAME[id] }), el('span.n', { text: '0' })); return n; }; this.pl = { bo: face('bo'), ba: face('ba') }; this.sayBox = el('div.say'); this.body = el('div.body'); this.foot = el('div.foot', {}, EMO.map((e) => el('button.em', { 'aria-label': EMOW[e], html: icon(e), onclick: () => { this.emo(this.me, e); this.cast('emo', e); } })));
    this.root = el('div', { id: 'g2', class: (def.coop ? 'coop ' : '') + (def.world ? 'world ' : '') + 'g-' + def.id, onpointerdown: (e) => { e.stopPropagation(); G.audio.unlock(); } }, el('div.top', {}, this.pl.bo, el('div.mid', {}, this.sayBox, el('button.x', { text: '×', 'aria-label': 'Stop playing', onclick: () => this.ask() })), this.pl.ba), this.body, this.foot); G.ui.root.append(this.root);
    this.hear('count', (n) => { if (n > this.inN) this.G.duo.send('g2r', { n: this.n, from: this.inN }); }); this.hear('emo', (e) => this.emo(this.them, e)); this.on('again', () => { this.again[this.them] = true; this._again(); }); this.on('bye', () => this.left());
  }
  name(id) { return id === this.me ? 'You' : NAME[id]; }
  other(id) { return id === 'bo' ? 'ba' : 'bo'; }
  // ---------- messages. send: in order and never lost. cast: quick and lossy, for positions.
  send(k, d) { this.log.push([k, d]); this.G.duo.send('g2', { n: this.n, i: this.log.length - 1, k, d }); }
  cast(k, d) { if (this.G.duo.live) this.G.duo.send('g2c', { n: this.n, k, d }); }
  on(k, fn) { this.fns[k] = fn; } hear(k, fn) { this.casts[k] = fn; }
  get(m) { if (m.i > this.inN) return this.G.duo.send('g2r', { n: this.n, from: this.inN }); if (m.i < this.inN) return; this.inN++; this.queue = this.queue.then(() => !this.done && this.fns[m.k]?.(m.d)).catch((e) => console.error('[game ' + this.def.id + ']', e)); }
  resend(from) { for (let i = from; i < this.log.length; i++) this.G.duo.send('g2', { n: this.n, i, k: this.log[i][0], d: this.log[i][1] }); }
  // ---------- the picture
  say(t) { this.sayBox.textContent = t; }
  turn(id, text) { this.now = id; for (const k of ['bo', 'ba']) this.pl[k].classList.toggle('go', id === k); if (text !== null) this.say(text ?? (id === this.me ? 'Your turn!' : `${NAME[id]}’s turn…`)); }
  points(id, n = 1) { this.score[id] += n; this.pl[id].querySelector('.n').textContent = this.score[id]; }
  sfx(n, o) { this.G.audio.sfx(n, o); }
  emo(id, e) { const p = this.pl[id]; p.querySelector('.emo')?.remove(); const n = el('div.emo', { html: icon(e) }); p.append(n); this.sfx('pop', { vol: 0.6 }); this.G.sched.after(1.8, () => n.remove()); }
  wait(s) { return this.G.sched.wait(s); }
  /** A canvas `w` x `h` units big that fills the table. draw(ctx, dt) runs every frame. ptr: {down, move, up} in units. */
  canvas(w, h, draw, ptr = {}) {
    const c = el('canvas.g2c'), x = c.getContext('2d'); this.body.replaceChildren(c); let S = 1, ox = 0, oy = 0; const P = (f) => (e) => { const r = c.getBoundingClientRect(); f({ x: (e.clientX - r.left - ox) / S, y: (e.clientY - r.top - oy) / S, e }); }; let on = false;
    c.addEventListener('pointerdown', (e) => { on = true; try { c.setPointerCapture(e.pointerId); } catch {} e.preventDefault(); if (!this.done) P((p) => ptr.down?.(p))(e); }); c.addEventListener('pointermove', (e) => { if (!this.done && (on || ptr.hover)) P((p) => ptr.move?.(p))(e); }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, (e) => { if (on && !this.done) P((p) => ptr.up?.(p))(e); on = false; });
    this.frame = (dt) => { const r = this.body.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!r.width) return; if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); this.fresh = true; } S = Math.min(r.width / w, r.height / h); ox = (r.width - w * S) / 2; oy = (r.height - h * S) / 2; this.view = { x: -ox / S, y: -oy / S, w: r.width / S, h: r.height / S }; x.setTransform(S * d, 0, 0, S * d, ox * d, oy * d); draw(x, dt); }; return c;
  }
  // ---------- from beginning to end
  start() {
    this.done = false; this.again = {}; this.score = { bo: 0, ba: 0 }; const R0 = this.G.state.duo.games[this.def.id]; this.best0 = R0?.best || 0; this.pay = R0?.day !== this.G.time.day ? 20 : 0; this.had = { bo: R0?.bo || 0, ba: R0?.ba || 0 }; this.first = this.round % 2 ? this.other(this.starter) : this.starter; this.rng = rng(this.seed + this.round * 7919); this.frame = null; this.play = null; for (const k of ['bo', 'ba']) { this.pl[k].querySelector('.n').textContent = '0'; this.pl[k].classList.remove('go'); } this.body.replaceChildren(); this.foot.style.display = ''; this.say(''); this.sfx('open'); this.play = this.def.make(this) || {};
  }
  tick(dt) { const live = this.G.duo.live, gap = !live && !this.G.duo.down; if (gap !== !!this.gap) { if (!gap) { this.gap.remove(); this.gap = null; } else { this.gap = this.cover('heart', `Waiting for ${NAME[this.them]}…`, 'The game carries on as soon as you’re both here again.', [['Stop playing', () => this.close(), 'plain']]); } } if (live && (this.beat = (this.beat || 0) + dt) > 1.2) { this.beat = 0; this.cast('count', this.log.length); } if (!this.done && live) this.play?.tick?.(dt); this.frame?.(dt); }
  cover(ic, title, text, buttons = [], extra) { const n = el('div.over', {}, el('div.felt', {}, ic ? el('div.big', { html: icon(ic) }) : null, el('h2', { text: title }), text ? el('p', { text }) : null, extra || null, el('div.go', {}, buttons.map(([t, f, c]) => el('button.btn' + (c ? '.' + c : ''), { text: t, onclick: () => { this.sfx('tap'); f(n); } }))))); this.root.append(n); return n; }
  /** win: 'bo' | 'ba' | 'both' | null for a draw. stars: 0 to 3 for games played side by side. best: a number to beat. */
  finish({ win = null, title, text, stars, best }) {
    if (this.done) return; this.done = true; this.turn(null, null); const id = this.def.id, G = this.G, R = (G.state.duo.games[id] ??= { n: 0, bo: 0, ba: 0, best: 0, day: 0 }), record = best !== undefined && best > this.best0, pay = this.pay, had = this.had;
    if (G.duo.lead) { R.n++; if (win === 'bo' || win === 'ba') R[win]++; if (record) R.best = best; if (pay) { R.day = G.time.day; G.earn(pay, 'game'); } G.stat('duogames'); G.save(); } else this.sfx('coins'); G.bus.emit('love', 'game');
    const bo = had.bo + (win === "bo"), ba = had.ba + (win === "ba"); this.sfx(win === this.them ? 'cheer' : 'fanfare'); const T = title || (win === 'both' ? 'Hooray for you both!' : win === null ? 'It’s a draw!' : win === this.me ? 'You win!' : `${NAME[win]} wins!`);
    this.play?.stop?.(); this.end = this.cover(win === 'both' || !win ? 'heart' : win, T, [text, record && best > 0 ? 'That’s your best so far!' : best !== undefined && this.best0 ? `Your best is ${this.best0}.` : '', pay ? `And ${pay} buttons for today’s first game.` : ''].filter(Boolean).join(' '), [['Play again', (n) => { this.again[this.me] = true; this.send('again'); n.querySelector('.btn').textContent = `Waiting for ${NAME[this.them]}…`; n.querySelector('.btn').disabled = true; this._again(); }], ['Back home', () => this.close(), 'plain']], el('div', {}, stars !== undefined ? el('div.stars', {}, [0, 1, 2].map((i) => el('span.ico' + (i < stars ? '' : '.off'), { html: icon('star') }))) : null, !this.def.coop ? el('p', { text: `So far: Bo ${bo}, Ba ${ba}` }) : null));
  }
  _again() { if (this.again.bo && this.again.ba) { this.end?.remove(); this.end = null; this.round++; this.start(); } else if (this.again[this.them] && this.end) { const p = this.end.querySelector('p'); if (p) p.textContent = `${NAME[this.them]} would like to play again!`; this.sfx('tick'); } }
  async ask() { if (this.done || !this.G.duo.live) return this.close(); const c = this.cover('question', 'Stop playing?', null, [['Keep playing', (n) => n.remove()], ['Stop', () => this.close(), 'plain']]); void c; }
  close() { this.send('bye'); this.shut(); }
  left() { if (this.done && this.end) { this.end.querySelector('.btn')?.remove(); const p = this.end.querySelector('p'); if (p) p.textContent = `${NAME[this.them]} has gone back home.`; return; } this.G.ui.toast(`${NAME[this.them]} had to stop playing`, this.them); this.shut(); }
  shut() { this.done = true; this.closed = true; this.play?.stop?.(); this.root.remove(); this.sys._closed(this); }
}

export default {
  id: 'game2',
  init(G) { G.game2 = this; this.G = G; this.cur = null; },
  start(G) {
    addCSS(CSS + GAMES.map((g) => g.css || '').join('')); const D = G.duo; if (!D.on) return;
    D.hear('g?', (d) => this._asked(d)); D.hear('g!', (d) => { const a = this.asking; if (a?.n !== d.n) return; this._stopAsking(); if (d.yes) this._open(a); else G.ui.toast(d.busy ? `${D.name} is a bit busy just now. Try again in a moment` : `${D.name} would rather play later`, D.them); }); D.hear('g-', (n) => { if (this.offer?.n === n) this._noOffer(); });
    D.hear('g2', (m) => (this.cur?.n === m.n ? this.cur.get(m) : m.k !== 'bye' && D.send('g2x', m.n))); D.hear('g2c', (m) => { if (this.cur?.n === m.n && !this.cur.closed) this.cur.casts[m.k]?.(m.d); }); D.hear('g2r', (m) => (this.cur?.n === m.n ? this.cur.resend(m.from) : D.send('g2x', m.n))); D.hear('g2x', (n) => { if (this.cur?.n === n) { G.ui.toast(`${D.name} had to stop playing`, D.them); this.cur.shut(); } });
    G.bus.on('together', (on) => { if (on && this.cur) D.send('g2r', { n: this.cur.n, from: this.cur.inN }); if (!on) { this._stopAsking(); this._noOffer(); } });
  },
  /** The list of games. */
  choose() {
    const G = this.G, S = G.state.duo.games; const w = G.ui.window({ title: `Play a game with ${G.duo.name}`, icon: 'gamepad', width: 900, full: true, body: el('div.g2-list', {}, GAMES.map((g) => { const r = S[g.id]; return el('button', { onclick: () => { G.audio.sfx('tap'); w.close(); this.invite(g.id); } }, ico(g.icon), el('div', {}, el('b', { text: g.name }), el('small', { text: g.text }), r?.n ? el('small', { text: g.coop ? (r.best ? `Best: ${r.best}` : `Played ${plural(r.n, 'time')}`) : `Bo ${r.bo}, Ba ${r.ba}`, style: { color: 'var(--leaf2)' } }) : null)); })) });
  },
  invite(id) {
    const G = this.G, D = G.duo, g = GAMES.find((q) => q.id === id); if (!g || this.cur || !D.live) return; if (G.story.s.step !== 'free') return G.player.say('[happy] Let’s finish the story first. Then we can play!'); this._stopAsking(); const a = (this.asking = { id, n: Math.random().toString(36).slice(2, 9), seed: Math.floor(Math.random() * 1e9), first: Math.random() < 0.5 ? 'bo' : 'ba' });
    a.chip = D.chip(`Asking ${D.name} to play ${g.name}…`, null, { text: 'Never mind', act: () => { D.send('g-', a.n); this._stopAsking(); } }); D.send('g?', { id: a.id, n: a.n, seed: a.seed, first: a.first }); G.sched.after(40, () => { if (this.asking === a) { D.send('g-', a.n); this._stopAsking(); G.ui.toast(`${D.name} hasn’t noticed. Try again in a moment`, D.them); } });
  },
  _stopAsking() { this.asking?.chip?.remove(); this.asking = null; }, _noOffer() { this.offer?.chip?.remove(); this.offer = null; },
  async _asked(d) {
    const G = this.G, D = G.duo, g = GAMES.find((q) => q.id === d.id); if (!g || this.cur || G.story.s.step !== 'free' || G._night || D.myBed) return D.send('g!', { n: d.n, yes: false, busy: true });
    const mine = this.asking; if (mine) { if (mine.id === d.id ? !D.lead : true) { if (mine.id !== d.id && D.lead) return D.send('g!', { n: d.n, yes: false, busy: true }); this._stopAsking(); if (mine.id === d.id) { D.send('g!', { n: d.n, yes: true }); return this._open(d); } } else return; }
    this._noOffer(); const o = (this.offer = { ...d }); G.audio.sfx('bell', { vol: 0.7 }); const yes = () => { if (this.offer !== o) return; this._noOffer(); D.send('g!', { n: d.n, yes: true }); G.ui.closeAll(); this._open(d); }, no = () => { if (this.offer !== o) return; this._noOffer(); D.send('g!', { n: d.n, yes: false }); };
    o.chip = D.chip(`${D.name} would like to play ${g.name}!`, ico(g.icon, 'ico'), { text: 'Not now', act: no }); o.chip.append(el('button.btn', { text: 'Let’s play!', onclick: yes })); o.chip.style.zIndex = 60;
  },
  _open(o) {
    const G = this.G, g = GAMES.find((q) => q.id === o.id); G.farm?.cancel?.(); G.player.stop(); G.ui.closeAll(); if (!g.world) { G.lock('g2'); G.renderOverride = () => {}; } G.time.hold('g2'); G.audio.music?.('minigame'); this.cur = new Table(G, this, g, o); const T = this.cur;
    this._keys = G.input.capture({ key: (e) => (T.play?.key?.(e) ? true : !g.world), down: () => !g.world }); T.intro = T.cover(g.icon, g.name, g.how, [['Ready!', (n) => { n.querySelector('.btn').disabled = true; n.querySelector('.btn').textContent = `Waiting for ${G.duo.name}…`; T.ok = true; T.send('ready'); go(); }]]); T.on('ready', () => { T.ok2 = true; go(); }); const go = () => { if (T.ok && T.ok2 && T.intro) { T.intro.remove(); T.intro = null; T.start(); } };
  },
  _closed() { const G = this.G; this.cur = null; this._keys?.(); G.unlock('g2'); G.time.release('g2'); if (G.renderOverride) G.renderOverride = null; G.audio.music?.(null); G.save(); },
  update(G, dt) { this.cur?.tick(dt); },
};
