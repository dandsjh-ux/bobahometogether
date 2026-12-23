// The string between two devices: joining a home, sending what changed, taking in what the other one changed, and tying
// the string again after a break. It knows nothing about the game itself. See sync.js for how the changes work.
import { diff, apply, clone, shared, where } from './sync.js';
const LAST = 'bobahome2.last', COPY = 'bobahome2.copy.', ME = 'bobahome2.me.';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
export const other = (s) => (s === 'bo' ? 'ba' : 'bo');

export class Link {
  constructor(url) { this.url = url || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/play`; this.fns = new Map(); this.status = 'off'; this.fly = []; this.seq = 0; this.rev = 0; this.sid = Math.random().toString(36).slice(2) + Date.now().toString(36); this.on = { bo: false, ba: false }; this.leader = null; this.tries = 0; this.lag = 0; this.wantOpen = false; this.savedOK = true; this.savedRev = 0; this.page = Math.random().toString(36).slice(2); }
  // ------------------------------------------------------------ remembered on this device
  static last() { return read(LAST); }
  static forget() { try { localStorage.removeItem(LAST); } catch {} }
  static copy(code, seat) { return read(COPY + code + '.' + seat); }
  /** Settings, tips already seen, and the time played belong to one player on one device. */
  mine() { return read(ME + this.code + '.' + this.seat) || {}; }
  keepMine(o) { write(ME + this.code + '.' + this.seat, o); }
  /** The newest confirmed world, and anything still on its way, kept on this device too. If the server ever loses the home, this brings it back. */
  keepCopy() { if (!this.base) return true; return write(COPY + this.code + '.' + this.seat, { code: this.code, uid: this.uid, epoch: this.epoch, rev: this.rev, sid: this.sid, seq: this.seq, fly: this.fly, base: this.base, at: Date.now() }); }
  _recall(code, seat) { const c = Link.copy(code, seat); if (!c || !c.base || this.base) return; Object.assign(this, { uid: c.uid, epoch: c.epoch, rev: c.rev, sid: c.sid, seq: c.seq, fly: c.fly || [], base: c.base }); }
  // ------------------------------------------------------------ listening. fn(message)
  hear(t, fn) { if (!this.fns.has(t)) this.fns.set(t, new Set()); this.fns.get(t).add(fn); return () => this.fns.get(t).delete(fn); }
  tell(t, m) { for (const f of [...(this.fns.get(t) || [])]) try { f(m); } catch (e) { console.error('[link ' + t + ']', e); } }
  once(...ts) { return new Promise((res) => { const off = ts.map((t) => this.hear(t, (m) => { off.forEach((f) => f()); res(m); })); }); }
  send(m) { if (this.ws?.readyState === 1) { this.ws.send(JSON.stringify(m)); return true; } return false; }
  // ------------------------------------------------------------ the socket
  open() {
    this.wantOpen = true; if (this.ws && this.ws.readyState < 2) return; clearTimeout(this._re); this._set(this.status === 'home' || this.status === 'lost' ? 'lost' : 'opening'); let ws; try { ws = new WebSocket(this.url); } catch { return this._again(); } this.ws = ws; const slow = setTimeout(() => { if (ws.readyState === 0) ws.close(); }, 12000);
    ws.onopen = () => { clearTimeout(slow); if (this.ws !== ws) return ws.close(); this.heard = Date.now(); this.tries = 0; if (this.code && this.joined) { this._set('lost'); if (!this.paused) this._join(); } else this._set('open'); };
    ws.onmessage = (e) => { if (this.ws !== ws) return; this.heard = Date.now(); let m; try { m = JSON.parse(e.data); } catch { return; } this._get(m); };
    ws.onclose = () => { clearTimeout(slow); if (this.ws === ws) this._again(); }; ws.onerror = () => {};
  }
  _again() { this.ws = null; if (this.joined) { this.on[other(this.seat)] = false; this._set('lost'); } else if (this.status !== 'moved') this._set('closed'); if (!this.wantOpen) return; const wait = Math.min(4000, 400 * 2 ** this.tries++) * (0.8 + Math.random() * 0.4); clearTimeout(this._re); this._re = setTimeout(() => this.open(), wait); }
  _set(s) { if (this.status === s) return; this.status = s; this.tell('status', s); }
  close() { this.wantOpen = false; clearTimeout(this._re); clearInterval(this._beat); this.joined = false; const w = this.ws; this.ws = null; w?.close(); this._set('off'); }
  /** Say hello every few seconds. If nothing at all comes back for 12 seconds the wire is dead, even if the browser has not noticed. */
  _pulse() { clearInterval(this._beat); this._beat = setInterval(() => { if (this.ws?.readyState !== 1) return; if (Date.now() - this.heard > 12000) { const w = this.ws; this._again(); try { w.close(); } catch {} return; } this.send({ t: 'ping', at: Date.now() }); }, 3000); }
  // ------------------------------------------------------------ homes
  /** Every home on the server: {list, where}, or {err}. */
  homes() { const a = this._answer('homes', 'homes'); this.send({ t: 'homes' }); return a; }
  _answer(t, re, ask) { return new Promise((res) => { const done = (m) => { a(); b(); c(); clearTimeout(T); res(m); }, a = this.hear(t, done), b = this.hear('err', (m) => { if (!m.re || m.re === re) done({ err: m.code }); }), c = this.hear('status', (s) => { if (s === 'closed' || s === 'lost') done({ err: 'closed' }); }), T = setTimeout(() => done({ err: 'closed' }), 15000); ask?.(); }); }
  /** Make a home from a fresh world, or bring back one the server has lost (code and uid given). */
  async create(doc, seat, back) { this.seat = seat; this.send({ t: 'create', doc, seat, sid: this.sid, page: this.page, code: back?.code, uid: back?.uid }); return this._first(this._answer('home', 'create')); }
  async join(code, seat, take) { this._recall(code, seat); this.code = code; this.seat = seat; this._take = take; const a = this._answer('home', 'join'); this._join(); return this._first(a); }
  async _first(p) { const m = await p; if (!m.err) { this.joined = true; this._pulse(); write(LAST, { code: this.code, seat: this.seat }); } return m; }
  _join() { this.send({ t: 'join', code: this.code, seat: this.seat, sid: this.sid, page: this.page, uid: this.uid, epoch: this.epoch, rev: this.rev, take: this._take || undefined }); }
  /** The game went to the background: give up the seat for now, so the other player is not left waiting. */
  pause() { if (!this.joined || this.paused) return; this.capture(); this.keepCopy(); this.paused = true; this.send({ t: 'leave' }); this.on[other(this.seat)] = false; this._set('lost'); }
  resume() { if (!this.paused) return; this.paused = false; if (this.ws?.readyState === 1) this._join(); else { this.tries = 0; clearTimeout(this._re); this.open(); } }
  leave() { this.send({ t: 'leave' }); this.close(); Link.forget(); }
  // ------------------------------------------------------------ messages from the server
  _get(m) {
    switch (m.t) {
      case 'home': this._home(m); break; case 'ops': this._ops(m); break; case 'ack': this._ack(m); break;
      case 'seats': Object.assign(this.on, m.on); this.leader = m.leader; this.used = m.used; this.prog = m.prog || {}; break; case 'prog': (this.prog ??= {})[m.seat] = m.at; break; case 'pong': this.lag = this.lag ? this.lag * 0.7 + (Date.now() - m.at) * 0.3 : Date.now() - m.at; break;
      case 'saved': this.savedOK = m.ok; this.savedRev = m.rev; break; case 'want': this.send({ t: 'join', code: this.code, seat: this.seat, sid: this.sid, page: this.page, uid: this.uid, epoch: this.epoch, rev: this.rev, seq: this.seq - this.fly.length, doc: this.base, asked: true, take: this._take || undefined }); break;
      case 'err': if (m.code === 'moved') { this.wantOpen = false; this.joined = false; clearInterval(this._beat); this._set('moved'); } else if (m.code === 'taken' && this.joined) { this._take = true; setTimeout(() => this._join(), 1500); }
        // The server has lost this home (a new tablet, or its files were cleared) while we were playing: put it back from here. If the other device was quicker, just come in.
        else if (this.joined && m.code === 'none' && m.re === 'join' && this.base && !this.paused) { const doc = this.world(); setTimeout(() => this.send({ t: 'create', doc, seat: this.seat, sid: this.sid, page: this.page, code: this.code, uid: this.uid }), this.seat === 'bo' ? 200 : 1800); } else if (this.joined && m.re === 'create') setTimeout(() => this._join(), 1500); break;
      case 'bye': case 'reset': break;
    } this.tell(m.t, m);
  }
  _home(m) {
    const fresh = this.uid !== m.uid || this.epoch !== m.epoch; Object.assign(this, { code: m.code, uid: m.uid, epoch: m.epoch, rev: m.rev, seat: m.seat, leader: m.leader, where: m.where || [], prog: m.prog || {}, partnerLast: m.last }); Object.assign(this.on, m.on); this._take = false; this.base = m.doc;
    this.fly = fresh ? [] : this.fly.filter(([q]) => q > m.seq); if (fresh || this.seq < m.seq) this.seq = Math.max(m.seq, this.fly.length ? this.fly[this.fly.length - 1][0] : 0);
    for (const [q, ops, tag] of this.fly) this.send({ t: 'ops', seq: q, ops, tag }); if (this.state) this._rebase(true); this.keepCopy(); this._set('home');
  }
  // ------------------------------------------------------------ the shared world
  /** The world to start playing with: what the server has, plus anything of ours that it has not confirmed yet. */
  world() { const s = clone(this.base); for (const [, o] of this.fly) apply(s, o); return s; }
  /** From now on `state` is the live world. before(): put loose things into it. changed(paths, ops): something in it was changed from outside. skip(path): leave alone. */
  bind(state, { before, changed, skip }) { this.state = state; this.before = before; this.changed = changed; this.skip = skip; this.shadow = this.world(); this._rebaseShadow = null; }
  /** Send whatever has changed since last time. */
  capture(tag) { if (!this.state || this.frozen) return 0; this.before?.(); const o = diff(this.shadow, this.state, this.skip); if (!o.length) return 0; apply(this.shadow, o); this.fly.push(tag ? [++this.seq, o, tag] : [++this.seq, o]); this.send({ t: 'ops', seq: this.seq, ops: o, tag }); return o.length; }
  _ack(m) { while (this.fly.length && this.fly[0][0] <= m.seq) { const [, o] = this.fly.shift(); if (this.base) apply(this.base, o); } this.rev = m.rev; if (!this.fly.length) this.tell('clear'); }
  _ops(m) {
    if (this.state && !this.frozen) this.capture(); apply(this.base, m.ops); this.rev = m.rev; if (!this.state) return; if (this.frozen) { this.tell('base'); return; }
    if (!this.fly.length) { apply(this.shadow, m.ops); apply(this.state, m.ops); this._changed(m.ops); } else this._rebase();
  }
  /** Our unconfirmed changes go on top of the newest confirmed world, and the live world is moved to match. */
  _rebase(all) { if (this.frozen) { this.tell('base'); return; } if (all) { this.before?.(); const o = diff(this.shadow, this.state, this.skip); if (o.length) { this.fly.push([++this.seq, o]); this.send({ t: 'ops', seq: this.seq, ops: o }); } } const t = this.world(), o = diff(this.state, t, this.skip); apply(this.state, o); this.shadow = t; this._changed(o); }
  /** Forget our own idea of the world and take the confirmed one. Used by the second player after the night. */
  adopt() { this.fly = []; const o = diff(this.state, this.base); apply(this.state, o); this.shadow = clone(this.base); return [...new Set(o.map(where))]; }
  _changed(ops) { if (ops.length) this.changed?.([...new Set(ops.map(where))], ops); }
  /** Resolves when everything we sent has been confirmed (or after ms). */
  settled(ms = 8000) { return this.fly.length ? Promise.race([this.once('clear'), new Promise((r) => setTimeout(r, ms))]) : Promise.resolve(); }
}
export { shared };
