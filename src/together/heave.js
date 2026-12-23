// Heave-ho! Some crops grow so large that one bear can't pull them up: now and then a single ripe one (farm.big), and the three by three
// giants. Both bears take hold, and pull at the same moment, each on their own device. The device that asked (or the leader) counts
// the pulls and puts the harvest away, so it is counted once. A pull that misses only means a tumble and a laugh.
import { el, rand } from '../core/util.js';
import { ico } from '../ui/ui.js';
import { CROP_LIST, tx, tz, oneOf } from '../systems/farm/tiles.js';
import { Beat, jobbar, gather } from './beat.js';
const RING = 1.7, WIN = 0.34, NEED = { b: 4, g: 6 }, OFF = { b: 0.98, g: 2.05 };
const SLIP = ['[laugh] Oof! Right on my bottom!', '[laugh] My paws slipped!', '[wink] Was that a heave or a ho?', '[laugh] It’s holding on tighter than we are!'], YAY = ['[proud] We did it! Look at the size of it!', '[excited] It’s bigger than our bed!', '[love] What a team we are.'];

export default {
  id: 'heave',
  init(G) { G.heave = this; this.G = G; this.cur = null; this.told = new Set(); },
  start(G) { G.duo.hear('heave', (d) => { if (this.cur && d.id === this.cur.key) this.cur.box.push(d); else if (!this.cur) { this.early = this.early?.id === d.id ? this.early : { id: d.id, l: [] }; this.early.l.push(d); } }); },
  night() { if (this.cur) this.cur.over = true; },
  /** What is there to pull at? → {id, name, x, z, node} or null when it is gone. */
  what(t) {
    const F = this.G.farm; if (t.k === 'g') { const g = F.s.giants.find((q) => q.x === t.x && q.z === t.z); return g ? { id: g.c, x: g.x + 1.5, z: g.z + 1.5, node: 'gi' + g.x + '_' + g.z } : null; }
    return F.isBig(t.i) ? { id: CROP_LIST[F.T.crop[t.i] - 1], x: tx(t.i) + 0.5, z: tz(t.i) + 0.5, node: 'cr' + t.i } : null;
  },
  name: oneOf,
  /** Our bear has taken hold of something enormous: call the other one over. */
  async begin(t) {
    const G = this.G, D = G.duo, P = G.player, w = this.what(t); if (!w || this.cur) return; const n = this.name(w.id); await P.faceTo(w, 0.15); let host = true;
    if (D.live) {
      P.play('pull'); const yes = await G.mate.along('heave', t, `${P.name} has found an enormous ${n}, and can’t pull it up alone. Will you help?`, w.id, 18, { wait: `It’s far too big for one bear! Asking ${D.name} to help…`, alone: 'Never mind' }); P.idle();
      if (!yes) return void P.say(`[think] It won’t budge. I’ll need ${D.name}’s help with this one.`, { dur: 3.4 }); if (yes === 'both') host = D.lead;
    } return this.run(t, host);
  },
  // ------------------------------------------------------------ the pulling. host: this device counts
  async run(t, host) {
    const G = this.G, D = G.duo, P = G.player, M = G.partner, F = G.farm, w = this.what(t); if (!w || this.cur) return; const key = JSON.stringify(t), S = (this.cur = { key, t, w, host, got: 0, need: NEED[t.k], box: this.early?.id === key ? this.early.l : [], over: false, perfect: true, tilt: 0 }), send = (o) => D.send('heave', { id: key, ...o }), take = (f) => { const i = S.box.findIndex(f); return i < 0 ? null : S.box.splice(i, 1)[0]; }; this.early = null;
    const wait = (s) => G.sched.wait(s), net = async () => { while (D.down) await wait(0.1); }; let n = '', c = 0; G.lock('heave'); G.time.hold('heave'); F.cancel(); if (F.tool !== 'paw') F.setTool('paw'); if (!D.live) { G.companion.busy = true; G.companion.act = null; }
    const place = (a) => { const s = a.id === 'bo' ? -1 : 1; return gather(G, a, w.x + s * OFF[t.k], w.z + 0.05, s < 0 ? Math.PI / 2 : -Math.PI / 2); }, grip = (a) => { if (!a.remote) a.play('pull'); }, C = G.cam;
    try {
      await Promise.all([place(P), place(M)]); if (!this.what(t)) return; grip(P); if (!D.live) grip(M); C.shot({ x: w.x, y: 0.9, z: w.z, yaw: C.yaw, pitch: 0.52, dist: t.k === 'g' ? 9.5 : 7 }, 0.8); const dots = el('div.dots', {}, ...Array.from({ length: S.need }, () => el('i'))), msg = el('span', { text: 'Pull together!' });
      S.bar = jobbar(G, ico(w.id), el('div', {}, msg, dots), el('button.btn.plain', { text: 'Let go', onclick: () => { S.over = true; send({ s: 'stop' }); } })); S.bar.firstChild.style.width = S.bar.firstChild.style.height = '46px'; let mine = null; S.beat = new Beat(G, { icon: 'heave', text: 'HO!', period: RING, win: WIN, each: (ok) => { mine = ok ? 1 : 0; S.beat.idle = true; }, miss: () => { if (mine === null) mine = 0; } }); S.beat.idle = true; if (!this.taught) { this.taught = 1; msg.textContent = G.state.settings.noTiming ? 'Press HO! to pull together' : 'Press when the ring closes, both at once!'; }
      // wait until both have taken hold
      if (host) { let s = 0; while (D.live && !take((d) => d.s === 'ready') && s < 12 && !S.over) { await wait(0.05); s += D.down ? 0 : 0.05; } }
      // Exactly one device counts. When a break in the connection has left us both counting, the one with fewer pulls gives way (or, when even, the one who is not the leader).
      // Only the newest call counts: answering an old one would leave us one behind for ever.
      const call = () => { let q = null, g; while ((g = take((d) => d.s === 'go'))) q = g; return q; };
      const yields = () => { if (!S.host) return; const q = call(); if (!q) return; if (q.got > S.got || (q.got === S.got && !D.lead)) { S.host = false; S.got = q.got; S.box.unshift(q); } };
      // A partner who drops out for a moment is waited for; after that the bear pulls on by itself.
      const missed = async () => { let g = 0; while (!S.solo && !D.live && g < 4 && !S.over && this.what(t)) { await wait(0.1); g += D.down ? 0 : 0.1; } if (!D.live && !S.over && !S.solo && this.what(t)) { S.solo = true; S.host = true; G.companion.busy = true; G.companion.act = null; await place(M); grip(M); } if (D.live && S.solo) S.solo = false; };
      if (!D.live) S.solo = true;
      while (!S.over && S.got < S.need) {
        await net(); await missed(); if (S.over || !this.what(t)) break; yields(); const two = D.live; if (take((d) => d.s === 'stop')) { G.ui.toast(`${D.name} has let go`, D.them); break; }
        c++; if (S.host) { while (take((d) => d.s === 'ready')); n = G.who + c; send({ s: 'go', n, got: S.got }); } else { let q = null, s = 0; send({ s: 'ready' }); while (!(q = call()) && !S.over && !S.box.some((d) => d.s === 'stop' || d.s === 'end')) { await wait(0.05); if (!this.what(t)) break; if (!D.live) break; s += 0.05; if (s > 1.2 && (s * 20 | 0) % 20 === 0) send({ s: 'ready' }); if (s > 9) { S.host = true; break; } } if (S.host || (!q && !D.live && !S.over)) continue; if (!q) break; n = q.n; S.got = q.got; }
        // one ring: heave… HO!
        mine = null; S.beat.once(); if (c % 2 || c < 4) P.emote('sweat', 0.9); G.audio.sfx('stir', { vol: 0.45, rate: 0.8 }); let s = 0; while (mine === null && s < RING + WIN + 0.5) { await wait(1 / 60); s += 1 / 60; } S.beat.idle = true; if (mine === null) mine = 0; let ok;
        if (S.host) {
          let theirs = null; if (two) { let k = 0; while (D.live && k < RING - s + WIN + 1.6 && !S.box.some((d) => d.s === 'go')) { const a = take((d) => d.s === 'tap' && d.n === n); if (a) { theirs = a.ok; break; } await wait(0.03); k += D.down ? 0 : 0.03; } } if (theirs === null && two && (!D.live || S.box.some((d) => d.s === 'go'))) continue; if (theirs === null) theirs = two ? 0 : rand() < 0.88 ? 1 : 0; ok = mine && theirs; if (ok) S.got++; else S.perfect = false; send({ s: 'res', n, ok: ok ? 1 : 0, got: S.got, a: mine, b: theirs }); S.why = !ok && (mine ? 'them' : theirs ? 'me' : 'both');
        } else { send({ s: 'tap', n, ok: mine }); let r = null, k = 0; while (!(r = take((d) => d.s === 'res' && d.n === n)) && k < 4 && (D.live || D.down) && !S.box.some((d) => d.s === 'go')) { await wait(0.03); k += D.down ? 0 : 0.03; } if (!r) continue; ok = r.ok; S.got = r.got; S.why = !ok && (r.a ? (r.b ? '' : 'me') : r.b ? 'them' : 'both'); }
        [...dots.children].forEach((q, i) => q.classList.toggle('on', i < S.got)); if (ok) { msg.textContent = S.got >= S.need ? 'Here it comes!' : rand.pick(['Heave… ho!', 'It moved!', 'Again! Heave…', 'Nearly! Heave…']); await this._tug(S, P, M); } else { msg.textContent = S.why === 'me' ? 'A little too early or late. Try again!' : S.why === 'them' ? `${M.name} slipped. Try again!` : 'Oops! Not quite together.'; await this._slip(S, P, M); }
      }
      if (S.got >= S.need) await this._pop(S, P, M, send); else { this._rest(S); }
    } finally {
      this._rest(S); S.bar?.remove(); S.beat?.remove(); this.cur = null; C.release(); G.unlock('heave'); G.time.release('heave'); if (!D.live || !M.remote) { G.companion.busy = false; M.idle(); } P.idle();
    }
  },
  _pose(S, k) { const F = this.G.farm; F.pool.pose(S.w.node, k); },
  _rest(S) { if (!S.done && S.got < S.need) this._pose(S, null); },
  async _tug(S, P, M) {
    const G = this.G, was = S.up || 0, next = (S.up = (S.got / S.need) * (S.t.k === 'g' ? 0.55 : 0.34)); P.play('heave', { dur: 0.8 }); if (!M.remote) M.play('heave', { dur: 0.8 }); G.audio.sfx('dig', { vol: 0.8, rate: 0.85 + S.got * 0.06 }); G.farm._burst(S.w.x, 0.15, S.w.z + 0.2, ['#7a5a40', '#94694a', '#8fd05a'], 8);
    await G.sched.tween(0.62, (e, k) => this._pose(S, { dy: was + (next - was) * Math.min(1, k * 3) + Math.sin(Math.min(1, k * 2.2) * Math.PI) * 0.09, rz: Math.sin(k * 14) * 0.09 * (1 - k), sy: 1 + Math.sin(Math.min(1, k * 2) * Math.PI) * 0.1 }), (t) => t); if (S.got < S.need) { P.play('pull'); if (!M.remote) M.play('pull'); await G.sched.wait(0.18); }
  },
  async _slip(S, P, M) {
    const G = this.G; P.play('tumble', { dur: 1.9 }); if (!M.remote) M.play('tumble', { dur: 1.9 }); G.audio.sfx('boop', { rate: 0.7 }); G.audio.sfx('pop', { vol: 0.6, rate: 0.7 }); if (rand() < 0.55) P.say(rand.pick(SLIP), { dur: 2 }); await G.sched.tween(0.8, (e, k) => this._pose(S, { dy: S.up || 0, rz: Math.sin(k * 24) * 0.14 * (1 - k) }), (t) => t); await G.sched.wait(1.1); P.play('pull'); if (!M.remote) M.play('pull');
  },
  /** Up it comes, high into the air, and both bears sit down hard. */
  async _pop(S, P, M, send) {
    const G = this.G, F = G.farm, big = S.t.k === 'g', n = this.name(S.w.id); void send; G.audio.sfx('whoosh'); G.audio.sfx('rockbreak', { vol: 0.35, rate: 1.4 }); F._burst(S.w.x, 0.3, S.w.z, ['#7a5a40', '#94694a', '#8fd05a', '#ffd24a'], 26); P.play('tumble', { dur: 1.9 }); if (!M.remote) M.play('tumble', { dur: 1.9 }); S.done = true;
    const up = S.up || 0; await G.sched.tween(1.25, (e, k) => this._pose(S, { dy: up + Math.sin(k * Math.PI) * (big ? 2.4 : 2.1) + k * 0.1, rx: Math.sin(k * Math.PI) * 0.5, ry: k * 6.283, s: 1 + Math.sin(k * Math.PI) * 0.12 }), (t) => t); G.audio.sfx('pop'); G.audio.sfx('fanfare'); F._burst(S.w.x, 0.9, S.w.z, ['#ffd24a', '#f59ab5', '#8fd0f2', '#8fd05a', '#ffffff'], 30); F._vanish(S.w.node); await G.sched.wait(0.3);
    let got = null; if (S.host) { got = F.heaved(S.t, S.perfect); if (G.duo.live) send({ s: 'end' }); } else for (let i = 0; i < 60 && this.what(S.t); i++) { await G.sched.wait(0.05); } const c = big ? (S.perfect ? 18 : 15) : S.perfect ? 7 : 5; G.ui.toast(`An enormous ${n}! ${got?.n || c} went into your backpack${S.perfect ? ', with a few extra for perfect pulling' : ''}`, S.w.id); await G.sched.wait(0.4); P.play('cheer', { dur: 1.5 }); if (!M.remote) M.play('cheer', { dur: 1.5 }); if (S.host) P.say(rand.pick(YAY), { dur: 2.6 }); else P.emote('heart'); await G.sched.wait(1.3);
  },
  update(G, dt) {
    if (this.cur) { const b = this.cur.beat; if (b && !G.duo.down) b.tick(dt); return; } if ((this.c = (this.c || 0) + dt) < 0.4) return; this.c = 0; const h = G.farm.here?.heave; if (!h || G.locked || G.story?.s.step !== 'free') return; const w = this.what(h), k = JSON.stringify(h) + '|' + G.time.day; if (!w || this.told.has(k)) return; this.told.add(k);
    G.ui.toast(`This ${this.name(w.id)} is enormous! You’ll need ${G.partner.name}’s help to pull it up`, w.id); G.audio.sfx('sparkle', { vol: 0.6 });
  },
};
