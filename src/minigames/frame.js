// The stage every minigame plays on: canvas, title card, picture instructions, countdown, pause, score, particles and the result window.
import { el, clamp, ease, Sched, rand, hash01, TAU, moodOf } from '../core/util.js';
import { ico } from '../ui/ui.js';
import { PEOPLE } from '../data/people.js';
import { mk, bust, head, puppet, felt, text, circ, star, heart, hand, button, PAL, alpha } from './art.js';

const nameOf = (id) => (id === 'bo' ? 'Bo' : id === 'ba' ? 'Ba' : PEOPLE[id].first);
const colourOf = (id) => (id === 'bo' ? '#6d8f4e' : id === 'ba' ? '#D9486E' : PEOPLE[id].colour);
const voiceOf = (id) => (id === 'bo' ? 1 : id === 'ba' ? 1.3 : PEOPLE[id].voice);
const TAIL = '<svg class="tail" viewBox="0 0 34 24"><path d="M2 0 C6 10 8 18 4 23 C16 20 25 12 29 0Z" fill="#fffdf6" stroke="#5A3B2E" stroke-width="3.5" stroke-linejoin="round"/><path d="M3.5 -3H28V1.6H3.5Z" fill="#fffdf6"/></svg>';
const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);

export class Stage {
  /** def: a game. o: {free, pay, ribbon, best, stars, firstTime} */
  constructor(G, def, o) {
    this.G = G; this.def = def; this.o = o; this.sched = new Sched(); this.t = 0; this.state = 'wait'; this.score = 0; this.shown = 0; this.combo = 0; this.bestCombo = 0; this.parts = []; this.pops = []; this.bubs = new Map(); this.sprites = new Map(); this.talkTill = {}; this.anims = new Set(); this.world = !!def.world;
    this.calm = !!G.state.settings.calm; this.relaxed = !!G.state.settings.noTiming; this.me = G.player.id; this.mate = G.partner.id; this.meName = nameOf(this.me); this.mateName = nameOf(this.mate); this.looks = {};
    for (const id of ['bo', 'ba']) { const l = G.state.bears[id].look, k = {}; for (const q of ['main', 'belly', 'tip']) if (isHex(l?.[q])) k[q] = l[q]; this.looks[id] = k; }
    this.cv = el('canvas.mg-c'); this.ctx = this.cv.getContext('2d'); this.hud = el('div.mg-hud'); this.layer = el('div.mg-bubs'); this.cards = el('div.mg-cards');
    this.root = el('div', { id: 'mg', class: (this.world ? 'world ' : '') + (def.three ? 'three ' : '') + def.id }, this.cv, this.layer, this.hud, this.cards); G.ui.root.append(this.root); this._hud(); this.resize();
    this._rs = () => this.resize(); addEventListener('resize', this._rs); if (!this.world) this._pointers();
    this._keys = G.input.capture({ key: (e) => this._key(e), down: (p) => (this.world ? false : true) });
  }
  // ---------- size: a stage 800 units high (or 1040 wide on tall screens)
  resize() { const w = innerWidth, h = innerHeight; this.S = Math.min(h / 800, w / 1040); this.W = w / this.S; this.H = h / this.S; const d = Math.min(window.devicePixelRatio || 1, Math.max(1, this.G.quality.now.dpr) * 1.25); this.px = this.S * d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d); this.sprites.clear(); this._bg = null; this.game?.resize?.(); }
  _pointers() {
    const c = this.cv, P = (e) => ({ x: e.clientX / this.S, y: e.clientY / this.S, id: e.pointerId, type: e.pointerType, t: this.t }); this.downs = new Map();
    c.addEventListener('pointerdown', (e) => { e.preventDefault(); this.G.input.poke(); this.G.audio.unlock(); try { c.setPointerCapture(e.pointerId); } catch {} const p = P(e); this.downs.set(e.pointerId, p); if (this.playing) this.game.down?.(p); });
    c.addEventListener('pointermove', (e) => { this.G.input.poke(); const p = P(e); if (this.downs.has(e.pointerId)) { if (this.playing) this.game.move?.(p); } else if (this.playing) this.game.hover?.(p); });
    const up = (e, no) => { if (!this.downs.has(e.pointerId)) return; this.downs.delete(e.pointerId); if (this.game && this.state === 'run') this.game.up?.(P(e), no || this.paused); };
    c.addEventListener('pointerup', (e) => up(e, false)); c.addEventListener('pointercancel', (e) => up(e, true));
  }
  get playing() { return this.state === 'run' && !this.paused && !this.over; }
  _key(e) {
    if (this.G.ui.wins.length) return false;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (this.state === 'run' && !this.over) { this.paused ? this.resume() : this.pause(); return true; } return this.state !== 'done'; }
    if (this._ok && ['Enter', 'Space', 'KeyE'].includes(e.code)) { if (document.activeElement?.tagName === 'BUTTON' && e.code !== 'KeyE' && this.cards.contains(document.activeElement)) return true; e.preventDefault?.(); const f = this._ok; f(); return true; }
    if (this.playing) { if (this.game.key?.(e)) { e.preventDefault?.(); return true; } return !this.world; }
    return true;
  }
  /** Is a key held now? */
  held(...codes) { return codes.some((c) => this.G.input.keys.has(c)); }
  // ---------- sounds and voices
  sfx(n, o) { this.G.audio.sfx(n, o); }
  /** Play a note. inst: 'fiddle', 'pluck', 'drum'. Quiet if the audio has no notes. */
  note(f, d = 0.3, inst = 'fiddle', vol = 1) { try { this.G.audio.note?.(f, d, inst, { vol }); } catch {} }
  // ---------- sprites
  /** A cached picture w x h units with its origin at ox, oy. */
  spr(key, w, h, draw, ox = w / 2, oy = h / 2, k = 1) { let s = this.sprites.get(key); if (!s) { const z = this.px * k, c = mk(w * z, h * z), x = c.getContext('2d'); x.scale(z, z); x.translate(ox, oy); draw(x); s = { c, w, h, ox, oy }; this.sprites.set(key, s); if (this.sprites.size > 420) this.sprites.delete(this.sprites.keys().next().value); } return s; }
  put(s, x, y, { s: k = 1, sx = 1, sy = 1, r = 0, a = 1 } = {}) { const c = this.ctx; if (r === 0 && a === 1) { c.drawImage(s.c, x - s.ox * k * sx, y - s.oy * k * sy, s.w * k * sx, s.h * k * sy); return; } c.save(); c.globalAlpha *= a; c.translate(x, y); c.rotate(r); c.scale(k * sx, k * sy); c.drawImage(s.c, -s.ox, -s.oy, s.w, s.h); c.restore(); }
  /** Static picture behind everything, drawn once. */
  bg(draw) { if (!this._bg) { this._bg = mk(this.cv.width, this.cv.height); const x = this._bg.getContext('2d'); x.scale(this.px, this.px); draw(x, this.W, this.H); } this.ctx.drawImage(this._bg, 0, 0, this.W, this.H); }
  redraw() { this._bg = null; }
  /** Draw someone. o: {mood, arms, look:[x,y], s, r, sx, sy, a, headOnly} */
  face(id, x, y, o = {}) {
    const { mood = 'neutral', arms = 'down', look, s = 1, headOnly, blinky = true } = o, b = blinky && (this.t * 0.31 + hash01(id) * 3) % 1 > 0.965, talk = (this.talkTill[id] || 0) > this.t && Math.floor(this.t * 9) % 2 === 0; const lk = look ? [Math.round(clamp(look[0], -1, 1) * 2) / 2, Math.round(clamp(look[1], -1, 1) * 2) / 2] : null, q = Math.max(0.3, Math.round(s * 5) / 5);
    const S = this.spr(`f${id}|${mood}|${b}|${talk}|${arms}|${lk}|${q}|${!!headOnly}`, headOnly ? 190 : 230, headOnly ? 170 : 260, (c) => (headOnly ? head : bust)(c, id, { mood, blink: b, talk, look: lk, arms }, this.looks[id]), headOnly ? 95 : 115, headOnly ? 100 : 100, q); this.put(S, x, y, { s, r: o.r, sx: o.sx, sy: o.sy, a: o.a });
  }
  /** Draw someone straight onto any canvas (for the picture instructions). */
  who(c, id, m = {}) { bust(c, id, { blink: this.t % 3.1 > 3, ...m }, this.looks[id]); }
  // ---------- juice
  burst(x, y, { n = 12, kind = 'dot', cols = ['#FFD65C', '#F79AC0', '#7CBFE0', '#8CC97A'], v = 240, g = 560, life = 0.8, size = 8, up = 0, spread = TAU, a0 = 0 } = {}) {
    if (this.calm) n = Math.ceil(n * 0.35); for (let i = 0; i < n && this.parts.length < 260; i++) { const a = a0 + (rand() - 0.5) * spread, k = v * (0.35 + rand() * 0.75); this.parts.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k - up, g, t: 0, life: life * (0.7 + rand() * 0.6), size: size * (0.6 + rand() * 0.8), col: cols[Math.floor(rand() * cols.length)], kind, r: rand() * TAU, vr: (rand() - 0.5) * 9 }); }
  }
  pop(s, x, y, { col = '#fff', out = PAL.cocoa, size = 34, dur = 0.9 } = {}) { this.pops.push({ s, x, y, col, out, size, dur, t: 0 }); if (this.pops.length > 14) this.pops.shift(); }
  banner(s, { dur = 1.1, col = '#FFF7E8', size = 92, y = 0.42 } = {}) { this.ban = { s, t: 0, dur, col, size, y }; }
  /** Add points, with a floating number. */
  add(n, x, y, o = {}) { this.score = Math.max(0, this.score + Math.round(n)); if (x !== undefined) this.pop('+' + Math.round(n), x, y, { col: '#FFE27A', ...o }); }
  /** Good run: hit() lengthens it, miss() ends it quietly. */
  hit(x, y) { this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo); if (this.combo >= 3) { this.comboEl.textContent = this.combo + ' in a row'; this.comboEl.classList.add('on'); this.comboEl.classList.remove('hop'); void this.comboEl.offsetWidth; this.comboEl.classList.add('hop'); if (this.combo % 5 === 0) { this.sfx('sparkle', { rate: 1 + this.combo * 0.01 }); if (x !== undefined) this.burst(x, y, { kind: 'star', n: 10 }); } } return this.combo; }
  miss() { this.combo = 0; this.comboEl.classList.remove('on'); }
  /** Speech bubble whose tail points at stage point x, y. */
  bubble(id, s, x, y, { dur, voice = true, wide } = {}) {
    s = moodOf(s)[1];
    this.bubs.get(id)?.off(); const n = el('div.bub', {}, el('div', {}, el('div.b', { text: s, html: undefined }))), b = n.querySelector('.b'); b.insertAdjacentHTML('beforeend', TAIL); if (id !== 'x') b.append(el('span.who', { text: nameOf(id), style: '--who:' + colourOf(id) })); this.layer.append(n); const inner = n.firstChild; const w = inner.offsetWidth / 2 + 10, h = inner.offsetHeight + 26, X = clamp(x * this.S, w, innerWidth - w), Y = clamp(y * this.S, h + 4, innerHeight - 8); n.style.transform = `translate(${X}px,${Y}px)`; const tail = b.querySelector('.tail'); tail.style.left = `calc(50% + ${clamp(x * this.S - X, -w + 40, w - 40)}px)`;
    const d = Math.max(dur ?? 0, clamp(1.4 + s.length * 0.055, 1.8, 5.5)), off = this.sched.after(d, () => o.off()), o = { off: () => { off(); n.remove(); if (this.bubs.get(id) === o) this.bubs.delete(id); } }; this.bubs.set(id, o); this.talkTill[id] = this.t + Math.min(d, 0.4 + s.length * 0.045); if (voice && id !== 'x') this.G.audio.babble(voiceOf(id), s.length); return o;
  }
  quiet() { for (const b of [...this.bubs.values()]) b.off(); }
  // ---------- the strip along the top
  _hud() {
    this.scoreEl = el('span.n', { text: '0' }); this.barFill = el('i'); this.barKnob = el('b'); this.comboEl = el('div.mg-combo'); this.barLbl = el('span.l');
    this.hud.append(el('button.mg-pause', { 'aria-label': 'Pause', onclick: () => this.pause() }, el('i'), el('i')), (this.barEl = el('div.mg-bar.felt', {}, this.barLbl, el('div.trk', {}, this.barFill, this.barKnob))), el('div.mg-score.felt', {}, el('span.st', { html: starSvg('#F4B740') }), this.scoreEl), this.comboEl); this.hud.style.display = 'none';
  }
  _frameHud(dt) { if (Math.abs(this.shown - this.score) > 0.5) { this.shown += (this.score - this.shown) * Math.min(1, dt * 12); if (Math.abs(this.shown - this.score) < 1) this.shown = this.score; this.scoreEl.textContent = Math.round(this.shown); } const b = this.game.bar?.() ?? { k: this.left / this.time, l: '' }; const k = clamp(b.k); if (Math.abs(k - (this._bk ?? -1)) > 0.002) { this._bk = k; this.barFill.style.width = this.barKnob.style.left = (k * 100).toFixed(1) + '%'; } if (b.l !== this._bl) { this._bl = b.l; this.barLbl.textContent = b.l || ''; this.barLbl.style.display = b.l ? '' : 'none'; } const low = !b.l && k < 0.15; if (low !== this._low) { this._low = low; this.barEl.classList.toggle('low', low); } }
  // ---------- cards
  card(cls, ...kids) { this.cards.replaceChildren(el('div.mg-card.felt.' + cls, {}, ...kids)); this.cards.classList.add('on'); }
  closeCard() { this.cards.replaceChildren(); this.cards.classList.remove('on'); this.anims.clear(); this._ok = null; }
  btn(t, fn, kind = '', icon) { return el('button.btn' + (kind ? '.' + kind : ''), { onclick: () => { this.sfx('tap'); fn(); } }, icon ? ico(icon) : null, t); }
  /** Title card → 'play' | 'quit' */
  title() {
    const d = this.def, o = this.o, cols = d.cols || ['#D9486E', '#5FA55A', '#F4B740', '#7CBFE0', '#E98A4B', '#A48BD0']; let i = 0; const word = (w) => el('span.w', {}, [...w].map((ch) => { const n = i++; return el('span.ch', { text: ch, style: `--c:${cols[n % cols.length]};--r:${((n * 37) % 11) - 5}deg;--d:${(n * 0.035).toFixed(2)}s` }); }));
    return new Promise((res) => {
      const go = (a) => { this.closeCard(); res(a); }; const play = () => { if (o.firstTime && d.how) this.howTo('Let’s play!').then(() => go('play')); else go('play'); };
      const show = () => { this._ok = play; this.card('title', el('div.nm', {}, d.name.split(' ').map(word)), el('div.two', {}, el('div.host', {}, puppet(d.who, 236, { mood: 'happy', arms: 'up' }), el('div.tag', { text: nameOf(d.who), style: { background: colourOf(d.who) } })), el('div.say', {}, el('div.b', { text: d.hello }), el('p', { text: d.blurb }), el('div.prize', {}, o.free ? el('span', {}, ico('heart'), 'Playing for fun') : [el('span', {}, ico('button'), `${o.pay} buttons`), o.ribbon ? el('span.rib', {}, ico('ribbon'), '1 ribbon') : null], o.best ? el('span.best', { html: starSvg('#F4B740') + `<em>Best ${o.best}</em>` }) : null))), el('div.btns', {}, this.btn('Not now', () => go('quit'), 'plain'), d.how ? this.btn('How to play', () => this.howTo('Back').then(show), 'plain') : null, this.btn('Play', play))); this.G.audio.babble(voiceOf(d.who), d.hello.length); };
      show();
    });
  }
  /** Moving pictures that explain the game. */
  howTo(okText = 'Got it!') {
    return new Promise((res) => {
      this.anims.clear(); const done = () => { this.closeCard(); res(); }; const D = this.def.how;
      this.card('how', el('h2', { text: 'How to play' }), el('div.pics', {}, D.map((h, i) => { const c = mk(300 * 1.6, 220 * 1.6); c.className = 'pic'; const x = c.getContext('2d'); this.anims.add({ draw: () => { x.setTransform(1.6, 0, 0, 1.6, 0, 0); x.clearRect(0, 0, 300, 220); h.d(x, this.t, this); } }); return el('div.step', {}, c, el('div.cap', {}, el('b', { text: i + 1 }), el('span', { text: h.t }))); })), el('div.btns', {}, this.btn(okText, done))); this._ok = done;
    });
  }
  // ---------- the run
  async run() {
    const { G, def } = this; this.time = def.time || 0; this.left = this.time; this.game = await def.create(this); this.root.classList.add('in'); this.state = 'title'; this.sfx('open');
    if ((await this.title()) === 'quit') return { quit: true };
    return this.playOnce();
  }
  async playOnce() {
    this.state = 'count'; this.hud.style.display = ''; this.score = this.shown = 0; this.scoreEl.textContent = '0'; this.combo = this.bestCombo = 0; this.miss(); this._frameHud(0); this.game.ready?.(); await this.clockWait(0.35);
    for (const n of ['3', '2', '1']) { this.banner(n, { dur: 0.75, size: 170, col: { 3: '#F79AC0', 2: '#FFD65C', 1: '#8CD07C' }[n] }); this.sfx('tick', { rate: 1 }); await this.clockWait(0.72); }
    this.banner('Go!', { dur: 0.8, size: 170 }); this.sfx('bell'); this.state = 'run'; this.over = false; this.game.start?.();
    const how = await new Promise((r) => (this._end = r)); this.quiet(); this._end = null; if (how === 'quit') { this.state = 'done'; return { quit: true }; } if (how === 'again') { this.closeCard(); this.paused = false; await this.reset(); return this.playOnce(); }
    this.hud.style.display = 'none'; this.state = 'done'; const { def } = this, score = Math.round(Math.max(this.score, def.min || 0)), [s2, s3] = def.stars; const stars = score >= s3 ? 3 : score >= s2 ? 2 : 1; return { score, stars, combo: this.bestCombo };
  }
  async reset() { this.game?.dispose?.(); this.sched = new Sched(); this.parts.length = 0; this.pops.length = 0; this.left = this.time; this._bg = null; this.game = await this.def.create(this); }
  clockWait(s) { return new Promise((r) => (this.waits ??= new Set()).add({ s, r })); }
  /** The game says it is over. text is the big closing banner. */
  finish(text = 'All done!') { if (this.over || this.state !== 'run') return; this.over = true; this.miss(); this.banner(text, { dur: 1.5, size: 110 }); this.sfx('cheer'); this.clockWait(1.6).then(() => this._end?.('ok')); }
  pause() {
    if (!this.playing) return; this.paused = true; this.sfx('open'); this.game.hush?.(); const back = () => this.resume();
    const show = () => { this._ok = back; this.card('paused', el('h2', { text: 'Having a little rest' }), el('div.pair', {}, puppet('bo', 150, { mood: 'sleepy' }, this.looks.bo), puppet('ba', 150, { mood: 'sleepy' }, this.looks.ba)), el('div.col', {}, this.btn('Carry on', back), this.def.how ? this.btn('How to play', () => this.howTo('Back').then(show), 'plain') : null, this.btn('Start again', () => { this.paused = false; this.over = true; this.closeCard(); this._end?.('again'); }, 'plain'), this.btn('Quit', () => { this.paused = false; this.over = true; this.closeCard(); this._end?.('quit'); }, 'berry'))); }; show();
  }
  resume() { if (!this.paused) return; this.closeCard(); this.paused = false; this.game.wake?.(); }
  /** r: {score, stars, pay, ribbon, newBest, best, extra}. → 'again' | 'done' */
  results(r) {
    const d = this.def, line = d.cheer[r.stars - 1], w = ['Nice try!', 'Lovely work!', 'Wonderful!'][r.stars - 1]; this.state = 'result'; this.sfx('fanfare');
    return new Promise((res) => {
      const num = el('b', { text: '0' }), st = [0, 1, 2].map((i) => el('span.s' + (i < r.stars ? '.got' : ''), { html: starSvg(i < r.stars ? '#F4B740' : '#EAD9BD', true), style: `--d:${(0.35 + i * 0.38).toFixed(2)}s` })), end = (a) => { this.closeCard(); res(a); };
      this.card('result', el('div.top', { text: w }), el('div.stars', {}, st), el('div.two', {}, el('div.host', {}, puppet(d.who, 206, { mood: r.stars > 1 ? 'happy' : 'neutral', arms: r.stars > 1 ? 'up' : 'down' }), el('div.tag', { text: nameOf(d.who), style: { background: colourOf(d.who) } })), el('div.say', {}, el('div.b', { text: line }), el('div.sc', {}, el('span', { text: 'Score' }), num, r.newBest ? el('span.nb', { text: 'New best!' }) : el('small', { text: r.best ? `Best ${r.best}` : '' })), r.extra ? el('p.ex', { text: r.extra }) : null, el('div.prize', {}, r.pay ? el('span.pay', {}, ico('button'), `+${r.pay} buttons`) : el('span', {}, ico('heart'), 'Just for fun'), r.ribbon ? el('span.rib', {}, ico('ribbon'), '+1 ribbon') : null)), el('div.host.sm', {}, puppet(this.mate, 146, { mood: 'happy', arms: 'up' }, this.looks[this.mate]))), el('div.btns', {}, this.btn('Play again', () => end('again'), 'plain'), this.btn('All done', () => end('done')))); this._ok = () => end('done');
      this.cnt = { t: 0, to: r.score, num }; for (let i = 0; i < r.stars; i++) this.clockWait(0.5 + i * 0.38).then(() => { this.sfx('pop', { rate: 1 + i * 0.18 }); this.burst(this.W / 2 + (i - 1) * 104, this.H * 0.24, { kind: 'star', n: 9, v: 300 }); }); if (r.newBest || r.stars === 3) this.clockWait(1.5).then(() => { if (this.state === 'result') { this.sfx('cheer'); for (const s of [0.15, 0.5, 0.85]) this.burst(this.W * s, -10, { kind: 'confetti', n: 34, v: 320, g: 260, life: 2.6, size: 11 }); } });
    });
  }
  // ---------- frames
  tick(dt) {
    this.t += dt; if (this.waits) for (const w of [...this.waits]) if ((w.s -= dt) <= 0) { this.waits.delete(w); w.r(); } if (!this.game) return; if (this.state === 'run' || this.state === 'count') this.G.input.poke();
    const live = this.state === 'run' && !this.paused; if (this.state !== 'run' || live) { this.game.idle?.(dt); this.sched.tick(dt); }
    if (live && !this.over) { if (this.time && !this.relaxed) { const was = this.left; this.left -= dt; if (this.left < 5.5 && Math.ceil(this.left) !== Math.ceil(was) && this.left > 0) this.sfx('tick', { vol: 0.6 }); if (this.left <= 0) { this.left = 0; this.game.timeUp ? this.game.timeUp() : this.finish('Time!'); } } if (!this.over) this.game.update(dt); }
    else if (live && this.game.after) this.game.after(dt);
    if (live || this.state !== 'run') { for (let i = this.parts.length - 1; i >= 0; i--) { const p = this.parts[i]; p.t += dt; if (p.t > p.life) { this.parts.splice(i, 1); continue; } p.vy += p.g * dt; p.vx *= 1 - dt * 0.9; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; } for (let i = this.pops.length - 1; i >= 0; i--) if ((this.pops[i].t += dt) > this.pops[i].dur) this.pops.splice(i, 1); if (this.ban && (this.ban.t += dt) > this.ban.dur) this.ban = null; }
    if (this.state === 'run') this._frameHud(dt); if (this.cnt) { const c = this.cnt; c.t += dt; const k = ease.out(clamp((c.t - 0.4) / 1.1)); c.num.textContent = Math.round(c.to * k); if (k >= 1) this.cnt = null; }
  }
  render() {
    const c = this.ctx; c.setTransform(this.px, 0, 0, this.px, 0, 0); if (this.def.three || this.world) c.clearRect(0, 0, this.W, this.H); if (!this.game) return; this.game.draw(c);
    for (const p of this.parts) this._part(c, p); for (const p of this.pops) { const k = p.t / p.dur, z = ease.back(clamp(k * 4)); c.globalAlpha = clamp((1 - k) * 3); text(c, p.s, p.x, p.y - k * 46, { size: Math.max(1, p.size * z), col: p.col, out: p.out, ow: p.size * 0.22 }); c.globalAlpha = 1; }
    if (this.ban) { const b = this.ban, k = b.t / b.dur, z = this.calm ? 1 : ease.back(clamp(b.t * 5)) * (1 + k * 0.04); c.save(); c.globalAlpha = clamp((1 - k) * 5); c.translate(this.W / 2, this.H * b.y); if (!this.calm) c.rotate(-0.03 + 0.02 * Math.sin(b.t * 6)); c.scale(z, z); text(c, b.s, 0, 8, { size: b.size, col: alpha('#3a1d14', 0.28), out: alpha('#3a1d14', 0.28), ow: b.size * 0.24, max: this.W * 0.8 }); text(c, b.s, 0, 0, { size: b.size, col: b.col, out: PAL.cocoa, ow: b.size * 0.22, max: this.W * 0.8 }); c.restore(); }
    if (!this.def.three && !this.world && this.state !== 'run' && this.state !== 'count') { c.fillStyle = 'rgba(58,36,44,.3)'; c.fillRect(0, 0, this.W, this.H); if (this.state === 'result') for (const p of this.parts) this._part(c, p); }
    for (const a of this.anims) a.draw();
  }
  _part(c, p) {
    const k = p.t / p.life, s = p.size; c.save(); c.globalAlpha = clamp((1 - k) * 2.4); c.translate(p.x, p.y); c.fillStyle = p.col;
    switch (p.kind) {
      case 'star': c.rotate(p.r); c.fill(star(0, 0, s * 1.5).p); c.strokeStyle = 'rgba(120,70,20,.35)'; c.lineWidth = 1.5; c.stroke(star(0, 0, s * 1.5).p); break;
      case 'heart': c.rotate(Math.sin(p.r) * 0.4); c.fill(heart(0, 0, s * 1.2).p); break;
      case 'confetti': c.rotate(p.r); c.scale(1, Math.cos(p.r * 2.3)); c.fillRect(-s * 0.6, -s * 0.4, s * 1.2, s * 0.8); break;
      case 'puff': c.globalAlpha *= 0.65; c.beginPath(); c.arc(0, 0, s * (1 + k * 2), 0, TAU); c.fill(); break;
      case 'ring': c.strokeStyle = p.col; c.lineWidth = 5 * (1 - k); c.beginPath(); c.arc(0, 0, s * (1 + k * 5), 0, TAU); c.stroke(); break;
      case 'note': c.rotate(Math.sin(p.r) * 0.3); c.beginPath(); c.ellipse(0, 0, s * 0.7, s * 0.52, -0.4, 0, TAU); c.fill(); c.fillRect(s * 0.42, -s * 2.1, s * 0.24, s * 2.1); c.beginPath(); c.moveTo(s * 0.42, -s * 2.1); c.quadraticCurveTo(s * 1.4, -s * 1.7, s * 1.2, -s * 0.8); c.quadraticCurveTo(s, -s * 1.4, s * 0.42, -s * 1.4); c.fill(); break;
      case 'crumb': c.rotate(p.r); c.fillRect(-s * 0.4, -s * 0.35, s * 0.8, s * 0.7); break;
      case 'leaf': c.rotate(p.r); c.beginPath(); c.moveTo(-s, 0); c.quadraticCurveTo(0, -s * 0.8, s, 0); c.quadraticCurveTo(0, s * 0.8, -s, 0); c.fill(); break;
      default: c.beginPath(); c.arc(0, 0, s * 0.5, 0, TAU); c.fill();
    } c.restore();
  }
  close() { removeEventListener('resize', this._rs); this._keys(); this.quiet(); try { this.game?.dispose?.(); } catch (e) { console.error('[minigame close]', e); } this.game = null; this.root.classList.remove('in'); this.root.remove(); this.sprites.clear(); }
}
export const starSvg = (c, big) => `<svg viewBox="0 0 64 64" class="ic"><path d="M32 5c3 0 6 12 9 15s17 3 18 6-9 11-10 15 4 16 1 18-13-6-18-6-15 8-18 6 2-14 1-18S4 29 5 26s15-3 18-6 6-15 9-15z" fill="${c}" stroke="#5A3B2E" stroke-width="${big ? 3 : 4}" stroke-linejoin="round"/><path d="M32 13c2 1 4 9 6 11s11 3 12 4" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 5"/></svg>`;
export { nameOf, colourOf, voiceOf, hand, button, felt, circ };
