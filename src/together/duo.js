// Playing together: one shared world, two bears, two devices. Everything that only matters with two players goes through G.duo.
// The world itself is kept in step by net/link.js. This part looks after where the other bear is, waiting for each other,
// the shared clock and night, talking, and what happens when somebody drops out. Without a link (tests with ?fresh) it does nothing.
import { el, addCSS, hashStr, rand } from '../core/util.js';
import { icon, ico } from '../ui/ui.js';
import { refresh } from './refresh.js';
export const NAME = { bo: 'Bo', ba: 'Ba' };
/** Which of two places in the story comes first? A place is [step, page]. */
export const cmp = (a, b) => (a?.[0] ?? -1) - (b?.[0] ?? -1) || (a?.[1] ?? -1) - (b?.[1] ?? -1);
const CSS = `#string{position:fixed;inset:0;z-index:70;display:grid;place-items:center;background:rgba(255,247,232,.72);pointer-events:auto;opacity:0;transition:opacity .4s}#string.on{opacity:1}#string .felt{max-width:560px;padding:26px 34px 28px;text-align:center}#string .big{width:110px;height:110px;margin:0 auto 6px;animation:sway 2.4s ease-in-out infinite alternate}@keyframes sway{from{transform:rotate(-7deg)}to{transform:rotate(7deg)}}#string h2{font-size:30px;color:var(--berry)}#string p{font-size:20px;line-height:1.4;margin:10px 0 0}#string .btn{margin-top:18px}
.both{display:inline-flex;gap:7px;align-items:center;vertical-align:middle}.both i{width:38px;height:38px;border-radius:50%;background:var(--cream2);border:3px solid var(--cream3);display:block;opacity:.5;filter:grayscale(1);transition:.25s;font-style:normal}.both i .ico{display:block;width:100%;height:100%}.both i.on{opacity:1;filter:none;border-color:var(--leaf);background:#eaf6dd;transform:scale(1.08)}
#waitchip{left:0;right:0;margin:0 auto;width:fit-content;bottom:calc(136px + var(--safeB));z-index:32;padding:10px 22px;display:flex;gap:14px;align-items:center;font:700 20px/1.2 'Baloo 2';pointer-events:auto;max-width:min(760px,80vw);animation:pop .3s}#waitchip .btn{min-height:56px;white-space:nowrap;flex:none}#waitchip>.ico{width:44px;height:44px;flex:none}
#say .go .both{margin-right:12px}#say .go .both i{width:32px;height:32px}#mate .on{position:absolute;right:2px;top:2px;width:22px;height:22px;border-radius:50%;border:4px solid #fffdf6;background:#b9a99a}#mate.live .on{background:#7cc455}#mate .bed{position:absolute;left:-6px;top:-4px;width:36px;height:36px}`;

export class Duo {
  static defaults() { return { games: {}, miss: { bo: [], ba: [] } }; }
  constructor(G, link) {
    this.G = G; G.duo = this; this.link = link; this.on = !!link; this.live = false; this.fns = new Map(); this.puppets = new Set(); this.marks = new Set(); this.prog = [-1, -1]; this.met = []; this.theirs = new Set(); this.goneFor = 99; this.downFor = 0; this.t = { pose: 0, cap: 0, clock: 0, copy: 0 }; if (!link) return;
    this.epoch = link.epoch; this.uid0 = link.uid; const guard = () => { if (this.booted) for (const f of Object.values(G.features)) f.beforeSave?.(G); };
    link.bind(G.state, { before: guard, changed: (paths) => { if (this.nighting || !this.booted) return; if (paths.includes('time.day')) return this.restart(); refresh(G, paths); } });
    link.hear('p', (m) => this._pose(m)); link.hear('m', (m) => { for (const f of [...(this.fns.get(m.k) || [])]) try { f(m.d, m); } catch (e) { console.error(`[duo ${m.k}]`, e); } });
    link.hear('clock', (m) => { this.clock = { min: m.min, run: m.run, rate: m.rate, day: m.day }; }); link.hear('reset', () => this.restart()); link.hear('stale', () => this.restart());
    link.hear('home', () => { if (link.epoch !== this.epoch || link.uid !== this.uid0) return this.restart(); if (this.prog[0] >= 0) link.send({ t: 'prog', at: this.prog }); this._pk = ''; });
    this.ver = link.build; link.hear('hi', (m) => { if (this.ver && m.v !== this.ver) this.restart(); this.ver = m.v; }); link.hear('err', (m) => { if (m.code === 'moved') this._moved(); });
    link.hear('saved', (m) => { if (!m.ok && !this._sad) { this._sad = true; G.ui.toast('The tablet with our home on it can’t save just now. Is it full?', 'cross'); } if (m.ok) this._sad = false; });
    if (link.partnerLast && link.on[this.them]) this._first = link.partnerLast;
  }
  // ------------------------------------------------------------ who
  get me() { return this.G.state.who; } get them() { return this.me === 'bo' ? 'ba' : 'bo'; }
  /** One of the two devices looks after the clock and gives out presents, so nothing happens twice. */
  get lead() { return !this.on || !this.live || this.link.leader === this.me; }
  get name() { return NAME[this.them]; }
  /** A number that the other player cannot be giving out at the same moment: Bo gets even ones, Ba odd ones. */
  uid(obj, key) { let n = obj[key]; if (this.on && !this.nighting && this.booted) while (n % 2 !== (this.me === 'ba' ? 1 : 0)) n++; obj[key] = n + 1; return n; }
  /** The other bear, if really played by somebody and close enough. */
  near(d = 6, at) { const G = this.G, p = G.partner; return this.live && p.loc === G.player.loc && p.distTo(at || G.player) < d; }
  // ------------------------------------------------------------ messages of our own
  send(k, d) { return this.on && this.link.send({ t: 'm', k, d }); }
  hear(k, fn) { if (!this.fns.has(k)) this.fns.set(k, new Set()); this.fns.get(k).add(fn); return () => this.fns.get(k).delete(fn); }
  start() {
    this.booted = true; if (!this.on) return; const G = this.G; addCSS(CSS); G.ui.mate.append(el('span.on')); if (this._first) this._pose(this._first);
    this.hear('meet', (k) => this.theirs.add(k)); this.hear('say', (d) => { if (this.live) G.ui.bubble(G.partner, d.text, { kind: d.kind, dur: d.dur, wire: true }); }); this.hear('emo', (d) => { if (this.live) G.ui.emote(G.partner, d.id, d.dur, true); });
    this.hear('pass', (n) => { if (this.lead) G.time.s.min = Math.min(1500, G.time.s.min + n); }); this.hear('bed', (on) => { this.theirBed = !!on; this._mate(); if (on && !this.myBed) { G.ui.toast(`${this.name} is all tucked in, and waiting for you`, 'bed'); G.audio.sfx('yawn'); } });
    this.hear('night', (d) => { if (d.day === G.time.day && !G._night) G.nextDay({ allNight: d.allNight }); }); G.bus.on('outfit', () => this._mate());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.write(true); this.link.pause(); } else this.link.resume(); }); addEventListener('pagehide', () => this.write(true)); this._mate();
  }
  // ------------------------------------------------------------ where the other bear is
  _pose(m) { const G = this.G, a = G.bears?.[this.them]; if (!a || !this.booted) { this._first = m; return; } a.net = { ...m, age: 0 }; this.theirHold = !!m.b; this.theirSlow = !!m.s; this.ride = m.r || null; this.here = true; }
  _sendPose(dt) {
    if ((this.t.pose += dt) < 0.095) return; this.t.pose = 0; const G = this.G, P = G.player, f = (v, n = 2) => +(v || 0).toFixed(n), m = { t: 'p', l: P.loc, x: f(P.pos.x), z: f(P.pos.z), h: f(P.heading), v: f(P.vel, 1), f: f(P.lift), a: P.an };
    if (P.hidden) m.q = 1; if (P.spin) m.w = f(P.spin); if (P.keepAnim) m.k = 1; if (G.time.holds.size) m.b = 1; if (G.state.settings.slowDays) m.s = 1; if (this.mount) m.r = this.mount;
    const k = JSON.stringify(m); if (k === this._pk && (this._pn = (this._pn || 0) + 0.1) < 1.5) return; this._pk = k; this._pn = 0; this.link.send(m);
  }
  /** Take the other bear into our own paws for a scene that both devices play at the same time. */
  puppet(tok) { this.puppets.add(tok); if (this.on) this.G.partner.remote = false; } unpuppet(tok) { this.puppets.delete(tok); }
  _presence() {
    const G = this.G, L = this.link, down = L.status !== 'home'; if (down) { this.live = false; G.partner.net && (G.partner.net.v = 0); return; }
    if (!L.on[this.them]) this.here = false; const now = !!(L.on[this.them] && this.here), was = !!this.with; this.live = now; if (now === was) return; this.with = now; const p = G.partner, free = G.state.started && G.story?.s.step === 'free';
    if (now) {
      p.stop(); p.remote = true; p._an = null; G.companion.act = null; G.companion.busy = false; G.farm?.cancel?.(); if (p.net) { p.loc = p.net.l; p.pos.x = p.net.x; p.pos.z = p.net.z; p.heading = p.net.h; p.settle(); } if (this.prog[0] >= 0) L.send({ t: 'prog', at: this.prog }); for (const k of this.met) this.send('meet', k); if (this.myBed) this.send('bed', true);
      if (free && this.goneFor > 12) { G.ui.toast(`${this.name} is home!`, this.them); G.audio.sfx('sparkle'); }
    } else {
      p.remote = false; p.lift = 0; p.hidden = false; p.keepAnim = false; p.idle(); this.theirBed = false; this.theirHold = false; this.clock = null; this.theirs.clear(); this.goneFor = 0; if (G.world.locs[p.loc]) { const f = G.world.gridOf(p.loc).nearestFree(p.pos.x, p.pos.z, 4); if (f) p.place(f.x, f.z); } else p.place(24, 28, 0, 'out');
      if (free) { G.companion.follow(true, true); G.sched.after(9, () => { if (!this.live && !this.down) G.ui.toast(`${this.name} has popped out. The bear stays with you, and helps as usual`, this.them); }); }
    } this._mate(); G.bus.emit('together', now);
  }
  _mate() { const m = this.G.ui.mate; m.classList.toggle('live', this.live); m.querySelector('.bed')?.remove(); if (this.theirBed) m.append(ico('bed', 'bed')); }
  // ------------------------------------------------------------ waiting for each other
  /** Wait until fn() is true. Runs on game frames. */
  async until(fn) { while (!fn()) await this.G.sched.wait(0.05); }
  /** Both must come to the same point. Not kept if somebody reloads: only for short moments. Gives up when the other one is gone for a while. */
  async meet(key, patience = 4) { if (!this.on) return true; this.met.push(key); while (this.met.length > 6) this.met.shift(); this.send('meet', key); await this.until(() => this.theirs.has(key) || (!this.live && !this.down && this.goneFor > patience)); return this.theirs.has(key); }
  /** Has the other player got to this place in the story? */
  passed(key) { return !this.on || cmp(this.link.prog?.[this.them], key) >= 0; }
  reach(key) { if (cmp(key, this.prog) <= 0) return; this.prog = key; this.link.send({ t: 'prog', at: key }); }
  /** The story only goes on when both players are here. Waits for as long as it takes. text: what to say while waiting. */
  async both(key, text) {
    if (!this.on) return; this.reach(key); if (this.passed(key)) return; let chip = null, t = 0; try { while (!this.passed(key)) { if ((t += 0.05) > 0.3) { const w = this.live ? text || `Waiting for ${this.name}…` : `${this.name} isn’t here just now. The story waits for you both.`; if (!chip) chip = this.chip(w, this.mark(key)); else if (chip.txt.textContent !== w) chip.txt.textContent = w; } await this.G.sched.wait(0.05); } } finally { chip?.remove(); }
    this.G.audio.sfx('tick', { vol: 0.5 });
  }
  /** Two little faces that light up when each player is ready for `key`. */
  mark(key) { const n = el('span.both', {}, ...['bo', 'ba'].map((id) => el('i', { html: `<span class="ico">${icon(id)}</span>` }))); n.key = key; this.marks.add(n); this._markOne(n); return n; }
  _markOne(n) { const on = { [this.me]: cmp(this.prog, n.key) >= 0, [this.them]: this.live && this.passed(n.key) }; ['bo', 'ba'].forEach((id, i) => n.children[i].classList.toggle('on', on[id])); }
  /** A strip at the bottom of the screen. button: {text, act} */
  chip(text, extra, button) { document.getElementById('waitchip')?.remove(); const n = el('div.felt', { id: 'waitchip', onpointerdown: (e) => e.stopPropagation() }, extra || null, el('span', { text }), button ? el('button.btn.plain', { text: button.text, onclick: button.act }) : null); n.txt = n.children[extra ? 1 : 0]; this.G.ui.root.append(n); return n; }
  // ------------------------------------------------------------ the clock and the night
  pass(n) { if (this.clock) this.clock.min += n; this.send('pass', n); }
  _sendClock(dt) { const T = this.G.time, run = T.running, k = run + '|' + T.rate; this.t.clock += dt; if (!this.lead || (this.t.clock < 1 && k === this._ck)) return; this.t.clock = 0; this._ck = k; this.link.send({ t: 'clock', day: T.day, min: +(T.s.min + Math.min(0.99, T.acc)).toFixed(2), run, rate: T.rate }); }
  /** The night's work. Both devices do it, so both see the same things grow, and then everybody takes the leader's result. */
  async night(work, both) {
    const G = this.G, L = this.link, day = G.time.day, tag = 'night:' + day; this.nighting = true; this.myBed = this.theirBed = false;
    try {
      if (!both) { await work(); this.write(true, tag); return; }
      this.capture(); await L.settled(); await this.meet(tag); L.frozen = true; rand.seed(hashStr(`${G.state.seed}|${tag}`)); await work();
      if (this.lead) { L.frozen = false; this.write(true, tag); await L.settled(); } else { await this.until(() => L.base.time.day > day || (!this.live && !this.down && this.goneFor > 5)); L.frozen = false; if (L.base.time.day > day) { const p = L.adopt(); if (p.length) refresh(G, p); } else this.write(true, tag); }
      await this.meet('morning:' + day, 3);
    } finally { L.frozen = false; this.nighting = false; this.clock = null; rand.seed(Math.random() * 4e9); this._mate(); }
  }
  // ------------------------------------------------------------ keeping everything
  capture() { if (!this.on || !this.booted || this.quit) return 0; return this.link.capture(); }
  write(now, tag) {
    const G = this.G, L = this.link, S = G.state; if (!this.booted || this.quit) return true; if (S.started) for (const id of L.on[this.them] ? [this.me] : ['bo', 'ba']) { const a = G.bears[id], b = S.bears[id]; if (a.loc !== 'out' && !a.loc.startsWith('h_')) continue; b.x = +a.pos.x.toFixed(2); b.z = +a.pos.z.toFixed(2); b.face = +a.heading.toFixed(2); b.loc = a.loc; }
    this.link.capture(tag); S.last = Date.now(); L.keepMine({ settings: S.settings, tips: S.tips, played: S.played, last: S.last }); if (now || (this.t.copy += 1) > 2) { this.t.copy = 0; L.keepCopy(); } G.dirty = false; G._saveT = 0; G.bus.emit('saved', true); return true;
  }
  /** Load the page again and come straight back to this home. Used when the whole world has changed: an earlier morning, or a night that went by without us. */
  restart(take) { if (this.quit) return; this.quit = true; try { sessionStorage.setItem('bobahome2.again', take ? 'take' : '1'); } catch {} location.reload(); }
  // ------------------------------------------------------------ a broken string
  _string(on) {
    const G = this.G; if (on === !!this.box) return; if (!on) { const b = this.box; this.box = null; b.classList.remove('on'); setTimeout(() => b.remove(), 400); G.unlock('net'); G.time.release('net'); return; }
    G.lock('net'); G.time.hold('net'); G.farm?.cancel?.(); this.box = el('div', { id: 'string', onpointerdown: (e) => e.stopPropagation() }, el('div.felt', {}, el('div.big', { html: icon('heart') }), el('h2', { text: 'Your home is having a rest' }), el('p', { text: 'Everything you did is safe. The game will carry on by itself, the moment your home is back.' }), el('p', { text: 'Has the tablet been switched off, or gone to sleep? Start the game there again. If its address has changed, open the new one. This device must be on the same Wi-Fi.', style: { fontSize: '18px', color: 'var(--cocoa2)' } }))); document.body.append(this.box); requestAnimationFrame(() => this.box?.classList.add('on'));
  }
  _moved() { this.quit = true; const n = NAME[this.me]; this._string(true); this.box.firstChild.replaceChildren(el('div.big', { html: icon(this.me) }), el('h2', { text: `${n} is on another screen now` }), el('p', { text: `Somebody opened the game as ${n} somewhere else, so this one is having a rest.` }), el('button.btn', { text: `Play as ${n} here`, onclick: () => { this.quit = false; this.restart(true); } })); }
  // ------------------------------------------------------------ every frame
  tick(dt) {
    if (!this.on || !this.booted || this.quit) return; const G = this.G; this.down = this.link.status !== 'home'; this.downFor = this.down ? this.downFor + dt : 0; this._string(this.downFor > 1.2); if (!this.down) this.goneFor += this.live ? 0 : dt; if (this.live) this.seen = true;
    this._presence(); G.partner.remote = (this.live || this.down) && this.with && !this.puppets.size; if (this.down) return; this._sendPose(dt); this._sendClock(dt);
    this.t.cap += dt; if (this.t.cap > (G.dirty ? 0.25 : 1)) { this.t.cap = 0; if (!this.link.frozen) { this.capture(); G.dirty = false; } }
    for (const n of this.marks) if (n.isConnected) { n.was = true; this._markOne(n); } else if (n.was) this.marks.delete(n);
  }
}
