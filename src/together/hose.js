// The garden pump and its long green hose. One bear pumps in rhythm, the other aims. Good pumping makes a longer spray, and now
// and then a rainbow. Each device looks after its own bear's half and tells the other one; both draw the water. The hose holder's
// device does the watering, so nothing is ever watered twice. When nobody else is there, the other bear takes the second half.
import * as THREE from 'three';
import { el, clamp, damp, dampAng, angDiff, lerp, rand, smooth } from '../core/util.js';
import { ico } from '../ui/ui.js';
import { Kit, MAT } from '../gfx/kit.js';
import { prop } from '../gfx/creatures/props.js';
import { PUMP, HEART } from '../world/layout.js';
import { idx, tx, tz, SIZE } from '../systems/farm/tiles.js';
import { Beat, jobbar, gather } from './beat.js';
const STAND = { x: PUMP.x - 1.02, z: PUMP.z, a: Math.PI / 2 }, REST = { x: PUMP.x + 1.45, z: PUMP.z + 0.55 }, OUT = { x: PUMP.x + 0.4, y: 0.52, z: PUMP.z };
const LEN = 18, PERIOD = 0.85, REACH = [2, 9], NODES = 24, SIDES = 6, DROPS = 110, SPLASH = 26, flip = (r) => (r === 'pump' ? 'hose' : 'pump');
const EEK = ['[laugh] Eek! That’s freezing!', '[surprised] Hey! I had a bath already!', '[laugh] My ears are full of water!', '[wink] Just you wait until it’s my turn!', '[laugh] I’m a plant now, am I?', '[shy] Well. That was refreshing.'], OOPS = ['[wink] Oops. My paw slipped.', '[laugh] You looked a bit dry, my love.', '[wink] I thought you were a radish!'];
const _v = new THREE.Vector3(), _u = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _m = new THREE.Matrix4();

export default {
  id: 'hose',
  init(G) {
    G.hose = this; this.G = G; this.role = null; this.other = { r: null, t: 0 }; this.ai = null; this.p = 0; this.run = 0; this.aim = { a: 0, d: 3 }; this.land = new THREE.Vector3(); this.from = new THREE.Vector3(); this.stroke = 9; this.good = true; this.bulge = [9, 9, 9, 9]; this.t = 0; this.bow = { t: 99, wait: 0 }; this.soak = 0; this.wetT = 0; this.sendT = 0; this.beatT = 0; this.wild = 0; this.shown = false; this._build();
  },
  start(G) {
    const D = G.duo, W = G.world; W.grid.block('pump', { x: PUMP.x, z: PUMP.z, r: 0.34 });
    W.addSpot({ id: 'pump', x: PUMP.x, z: PUMP.z, r: 2, h: 1.5, icon: () => (this.other.r === 'pump' ? 'hose' : 'pump'), label: () => (this.other.r === 'hose' ? `Pump for ${G.partner.name}` : this.other.r === 'pump' ? 'Take the hose' : 'Garden pump'), when: () => !this.role && !this.going && G.story?.s.step === 'free' && !G.animals?.ride?.on, act: () => this.choose() });
    W.addSpot({ id: 'hoseoff', actor: { pos: G.player.pos, get loc() { return G.player.loc; }, hidden: false }, r: 2, h: 2.2, priority: 60, icon: 'hose', label: 'Put it down', when: () => this.role === 'hose', act: () => this.stop() });
    D.hear('hose', (d) => this._hear(d)); G.bus.on('together', (on) => { this.other.r = null; this.alone = 0; if (on) this.poofed = false; });
  },
  night() { this.stop(true); }, morning() { this.p = 0; this.bow.t = 99; },
  // ------------------------------------------------------------ who does what
  get busy() { return !!(this.role || this.going); },
  who(r) { const G = this.G; return this.role === r ? G.player : this.other.r === r || this.ai === r ? G.partner : null; },
  async choose() {
    const G = this.G, D = G.duo, p = G.partner; if (this.busy) return; if (this.other.r) return this.take(flip(this.other.r));
    let r = null; const pick = (k, t, x) => el('button.tile', { style: { minHeight: '190px' }, onclick: () => { r = k; w.close(); } }, el('span.pic', { html: ico(k).outerHTML }), el('b', { text: t, style: { font: '800 22px/1.1 "Baloo 2"' } }), el('small', { text: x, style: { fontSize: '18px', lineHeight: 1.25, color: 'var(--cocoa2)' } }));
    const w = G.ui.window({ title: 'The garden pump', icon: 'pump', width: 640, body: el('div', {}, el('p', { text: `One bear pumps, and the other one aims. Steady pumping makes a longer spray${G.state.settings.noTiming ? '.' : ', and now and then a rainbow.'}`, style: { fontSize: '20px', margin: '0 0 12px' } }), el('div.grid', { style: { '--tile': '240px' } }, pick('hose', 'Hold the hose', 'Water everything you point at'), pick('pump', 'Pump', G.state.settings.noTiming ? 'Press the button to pump' : 'Press each time the ring closes'))) }); await w.closed; if (!r) return;
    if (D.live && !this.other.r) this.unask = G.mate.nudge('hose', { r: flip(r) }, r === 'hose' ? `${G.player.name} has the garden hose. Will you pump?` : `${G.player.name} is at the garden pump. Will you hold the hose?`, flip(r), (a) => { if (a !== 'yes') G.ui.toast(`${p.name} is a bit busy just now`, D.them); }); await this.take(r);
  },
  async take(r) {
    const G = this.G, D = G.duo; if (this.busy) return; this.going = r; G.lock('hosego'); G.farm.cancel(); if (G.farm.tool !== 'paw') G.farm.setTool('paw');
    try {
      const at = r === 'pump' ? STAND : { ...REST, a: Math.PI / 2 }; if (!D.live) this._ai(flip(r)); await gather(G, G.player, at.x, at.z, at.a); if (D.live && this.other.r === r) { if (!D.lead) { this.going = null; return G.ui.toast(`${D.name} was a little quicker`, D.them); } }
      this.role = r; this.aim.a = 0.4; this.aim.d = 3; this._tell(); G.audio.sfx('pickup'); if (r === 'pump') this._pump(); else this._hold(); this._bar();
      this._hint(r === 'pump' ? `${G.state.settings.noTiming ? 'Press the big button to pump.' : 'Press the big button each time the yellow ring closes around it.'} The steadier you pump, the further the water flies.` : G.touch ? 'Drag on the garden to aim the water, and walk with your left thumb. The hose can’t go on for ever, mind.' : 'Point the mouse where the water should go, and walk with W A S D.');
    } finally { G.unlock('hosego'); this.going = null; }
  },
  /** A few words at the top of the screen, the first few times. */
  _hint(text) { const G = this.G, T = G.state.tips, k = 'hose_' + this.role; if (!G.state.settings.tips || (T[k] || 0) >= 3) return; T[k] = (T[k] || 0) + 1; const n = (this.hintN = (this.hintN || 0) + 1); G.ui.hint(text); G.sched.after(9, () => { if (this.hintN === n) G.ui.hint(null); }); },
  /** The other bear lends a paw, when nobody else is playing it. */
  _ai(r) { const G = this.G, M = G.partner; if (M.remote) return; this.ai = r; this.beatT = 0.4; this.seekT = 0; this.seek = null; G.companion.busy = true; G.companion.act = null; M.stop(); M.lift = 0; if (r) (async () => { const at = r === 'pump' ? STAND : { ...REST, a: 0.4 }; this.aiGo = true; await gather(G, M, at.x, at.z, at.a); this.aiGo = false; if (this.ai !== r) return; if (r === 'pump') M.play('pump', { loop: false, hold: true }); else M.play('hosing'); })(); },
  _aiOff() { if (!this.ai) return; const G = this.G, M = G.partner; this.ai = null; G.companion.busy = false; if (!M.remote) { M.keepAnim = false; M.stop(); M.idle(); } },
  _tell() { this.sendT = 0; this.G.duo.send('hose', { s: 'r', r: this.role }); },
  _pump() {
    const G = this.G, P = G.player; G.lock('hose'); P.play('pump', { loop: false, hold: true }); let mash = 0, mt = 0;
    this.beat = new Beat(G, { icon: 'pump', text: 'Pump!', period: PERIOD, win: 0.2, each: (ok) => { mash = 0; this._beat(ok, P); }, miss: () => { this.run = 0; }, mash: () => { if (this.t - mt > 1.4) mash = 0; mt = this.t; if (++mash === 3 && !(this.squirtT > this.t)) { mash = 0; this.squirtT = this.t + 6; G.duo.send('hose', { s: 'sq' }); this._squirt(); } } });
    const C = G.cam; C.taken = { x: C.pos.x, y: C.pos.y, z: C.pos.z, yaw: C.yaw, pitch: C.pitch, dist: C.dist };
  },
  _hold() {
    const G = this.G, P = G.player; P.play('hosing'); P.keepAnim = true; document.body.classList.add('hosing'); this.finger = null; this.mouse = null;
    this.free = G.input.capture({ down: (p) => { if (p.type === 'mouse' || this.finger) return false; this.finger = { id: p.id, x: p.x, y: p.y }; return true; }, move: (p) => { if (this.finger?.id === p.id) { this.finger.x = p.x; this.finger.y = p.y; } }, up: (p) => { if (this.finger?.id === p.id) this.finger = null; }, hover: (p) => { if (p.type === 'mouse') this.mouse = { x: p.x, y: p.y }; }, tap: (p) => { if (p.g) G.player.walkTo(p.g.x, p.g.z); return true; }, action: () => { this.stop(); return true; } });
  },
  _bar() {
    this.bar?.remove(); if (!this.role) return; const G = this.G; this.gauge = el('i'); this.gbox = el('div.g', { 'aria-label': 'How strong the water is' }, this.gauge);
    this.bar = jobbar(G, ico('can'), this.gbox, el('button.btn.plain', { text: 'Swap', onclick: () => this.swap() }), this.role === 'pump' ? el('button.btn.plain', { text: 'Stop', onclick: () => this.stop() }) : null); this.bar.firstChild.style.width = this.bar.firstChild.style.height = '40px';
  },
  swap(told) { const G = this.G, D = G.duo, r = this.role; if (!r || this.going) return; const both = D.live && this.other.r; if (both && !told) D.send('hose', { s: 'swap' }); if (both) this.other.r = r; G.audio.sfx('tap'); this._end(true); if (!both) this._aiOff(); this.take(flip(r)); },
  /** Put everything down. quiet: no wave goodbye. */
  stop(quiet) { this.unask?.(); this.unask = null; if (!this.role && !this.ai) return; const had = this.role; this._end(); this._aiOff(); if (had && !quiet) this.G.audio.sfx('close', { vol: 0.5 }); },
  _end(swap) { const G = this.G, P = G.player, r = this.role; if (!r) return; this.role = null; if (this.hintN) { this.hintN++; G.ui.hint(null); } this.beat?.remove(); this.beat = null; this.free?.(); this.free = null; this.bar?.remove(); this.bar = null; this.finger = this.mouse = null; document.body.classList.remove('hosing'); if (r === 'pump') { G.unlock('hose'); G.cam.release(); G.cam.want.dist = clamp(G.cam.want.dist, 7, 11); G.cam.dist = clamp(G.cam.dist, 4, 14); } P.keepAnim = false; P.idle(); G.world.current = null; if (!swap) this._tell(); },
  /** The other player has gone: their bear carries on by itself. */
  _left() { const G = this.G; if (G.duo.on && !this.poofed) { this.poofed = true; G.ui.toast(`${G.duo.name} has popped out, so ${G.duo.name}’s bear will help you meanwhile`, G.duo.them); } this._ai(flip(this.role)); },
  _hear(d) {
    const G = this.G, D = G.duo, o = this.other; if (d.s === 'r') { const was = o.r; o.r = d.r; o.t = 0; if (d.r) { this.unask?.(); this.unask = null; if (!this.role) this._aiOff(); } if (d.a) this.aim.a = d.a[0], this.aim.d = d.a[1]; if (!d.r && was && this.role && !this.going) G.ui.toast(was === 'pump' ? `${D.name} has stopped pumping` : `${D.name} has put the hose down`, D.them); if (d.r && d.r === this.role && !D.lead) this.swap(true); }
    else if (d.s === 'a') { this.aim.a = d.a; this.aim.d = d.d; } else if (d.s === 'b') { this.p = d.p; this.run = d.n; this._stroke(!!d.g); } else if (d.s === 'swap') this.swap(true); else if (d.s === 'sq') this._squirt(); else if (d.s === 'soak') this._soaked(); else if (d.s === 'bow') this._rainbow(false);
  },
  // ------------------------------------------------------------ pumping
  _beat(ok, a) {
    const G = this.G; this.run = ok ? this.run + 1 : 0; this.p = clamp(this.p + (ok ? 0.2 : -0.08)); a.play('pump', { loop: false, hold: true }); this._stroke(ok); G.duo.send('hose', { s: 'b', g: ok ? 1 : 0, p: +this.p.toFixed(2), n: this.run });
    if (ok && this.run >= 11 && this.p > 0.8 && this.bow.wait <= 0 && this.who('hose') && rand() < 0.4) { G.duo.send('hose', { s: 'bow' }); this._rainbow(true); }
  },
  _stroke(ok) { const G = this.G; this.stroke = 0; this.good = ok; if (ok) { let k = 0; for (let i = 1; i < 4; i++) if (this.bulge[i] > this.bulge[k]) k = i; this.bulge[k] = 0; } if (G.world.loc === 'out') { G.audio.sfx(ok ? 'pour' : 'tick', { vol: ok ? 0.5 : 0.35, rate: 0.9 + this.p * 0.35, x: PUMP.x, z: PUMP.z }); } },
  /** Far too much pumping at once: the hose hiccups, and whoever holds it gets a splash. */
  _squirt() { const G = this.G; this.bulge[0] = 0; this.hic = 0.75; G.audio.sfx('bubble', { vol: 0.8, x: PUMP.x, z: PUMP.z }); },
  _rainbow(mine) {
    const G = this.G, b = this.bow; b.t = 0; b.wait = 38; b.x = this.land.x; b.z = this.land.z; if (G.world.loc !== 'out') return; G.audio.sfx('sparkle'); if (this.busy) { G.ui.toast('A rainbow! Whatever you water now will grow extra lovely', 'rainbow'); G.ui.emote(G.player, 'sparkle'); } if (mine) G.stat('rainbows');
  },
  // ------------------------------------------------------------ holding the hose
  _aimAt(px, py) { const P = this.G.player, g = this.G.input.ground(px, py); if (!g) return; const dx = g.x - P.pos.x, dz = g.z - P.pos.z, d = Math.hypot(dx, dz); if (d < 0.35) return; this.aim.a = dampAng(this.aim.a, Math.atan2(dx, dz), 16, this.dt); this.aim.d = damp(this.aim.d, d, 16, this.dt); },
  _holding(dt) {
    const G = this.G, P = G.player, D = G.duo; if (P.loc !== 'out' || G.time.day !== this.day || G._night) return this.stop(true); this.lockT = G.locked ? (this.lockT || 0) + dt : 0; if (this.lockT > 0.12) return this.stop(true);
    const d = Math.hypot(P.pos.x - PUMP.x, P.pos.z - PUMP.z); if (d > LEN && d > this.far) { P.stop(); const k = LEN / d; if (d < LEN + 2) { P.pos.x = this.okx; P.pos.z = this.okz; } else { const f = G.world.grid.nearestFree(PUMP.x + (P.pos.x - PUMP.x) * k * 0.97, PUMP.z + (P.pos.z - PUMP.z) * k * 0.97, 3); if (f) { P.pos.x = f.x; P.pos.z = f.z; } } if (!(this.leash > this.t)) { this.leash = this.t + 9; G.ui.toast('That’s as far as the hose will go', 'hose'); } } else { this.okx = P.pos.x; this.okz = P.pos.z; } this.far = Math.min(d, LEN);
    if (this.shake > 0) this.shake -= dt; else if (P.anim !== 'hosing') P.play('hosing'); P.keepAnim = true; const f = this.finger || (P.vel > 0.3 && !this.moused ? null : this.mouse); this.moused = !!this.mouse; if (f) this._aimAt(f.x, f.y); else if (P.vel > 0.3) { this.aim.a = dampAng(this.aim.a, P.heading, 9, dt); this.aim.d = damp(this.aim.d, REACH[1], 3, dt); }
    if (P.vel < 0.3 || f) P.heading = dampAng(P.heading, this.aim.a, 12, dt);
    if (D.live) { this.aimT = (this.aimT || 0) - dt; if (this.aimT <= 0 && (Math.abs(angDiff(this.sa ?? 9, this.aim.a)) > 0.02 || Math.abs((this.sd ?? 0) - this.aim.d) > 0.08)) { this.aimT = 0.11; this.sa = this.aim.a; this.sd = this.aim.d; D.send('hose', { s: 'a', a: +this.aim.a.toFixed(2), d: +this.aim.d.toFixed(1) }); } }
    this._water(dt, P, G.partner);
  },
  /** The companion waters whatever is still thirsty near by. */
  _aiHold(dt) {
    const G = this.G, M = G.partner, T = G.farm.T; if (this.aiGo) return; M.keepAnim = true; if (M.anim !== 'hosing' && !(this.aiShake > 0)) M.play('hosing'); if (this.aiShake > 0) this.aiShake -= dt; this.seekT -= dt;
    if (this.seekT <= 0 || (this.seek && T.wet[this.seek.i])) { this.seekT = 2.4; let best = null, bd = 1e9; for (let i = 0; i < SIZE; i++) { if (!T.crop[i] || T.wet[i]) continue; const x = tx(i) + 0.5, z = tz(i) + 0.5; if (Math.hypot(x - PUMP.x, z - PUMP.z) > LEN + 4) continue; const d = Math.hypot(x - M.pos.x, z - M.pos.z); if (d < bd) { bd = d; best = { i, x, z }; } } this.seek = best || (rand() < 0.3 ? { x: STAND.x, z: STAND.z, i: 0, joke: 1 } : { x: M.pos.x + Math.sin(this.t) * 4, z: M.pos.z + 4, i: 0 }); if (best && bd > lerp(REACH[0], REACH[1], this.p) * 0.85 && !M.walking) { const k = Math.max(0, bd - 2.6) / bd, f = G.world.grid.nearestFree(M.pos.x + (best.x - M.pos.x) * k, M.pos.z + (best.z - M.pos.z) * k, 2); if (f && Math.hypot(f.x - PUMP.x, f.z - PUMP.z) < LEN) M.walkTo(f.x, f.z, { speed: 3 }); } }
    const s = this.seek; if (s) { const dx = s.x - M.pos.x, dz = s.z - M.pos.z; this.aim.a = dampAng(this.aim.a, Math.atan2(dx, dz), 5, dt); this.aim.d = damp(this.aim.d, Math.hypot(dx, dz), 5, dt); if (!M.walking) M.heading = dampAng(M.heading, this.aim.a, 8, dt); } this._water(dt, M, G.player);
  },
  /** What the water does where it lands. Runs on one device only: the one whose bear holds the hose. */
  _water(dt, a, b) {
    const G = this.G, F = G.farm, T = F.T; this.soak -= dt; this.wetT -= dt; if (this.p < 0.05 || this.wetT > 0) return; this.wetT = 0.1; const x = this.land.x, z = this.land.z; let n = 0;
    for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) { const cx = Math.floor(x) + j, cz = Math.floor(z) + k, i = idx(cx, cz); if (i < 0 || !T.soil[i] || Math.hypot(cx + 0.5 - x, cz + 0.5 - z) > 1.15) continue; let ch = false; if (!T.wet[i]) { T.wet[i] = 1; n++; ch = true; } if (this.bow.t < 11 && T.crop[i] && !T.feed[i]) { T.feed[i] = 1; ch = true; F._burst(cx + 0.5, 0.3, cz + 0.5, ['#f7c24a', '#f59ab5', '#8fd0f2', '#8fd05a'], 4); } if (ch) { F.dirty = true; F._show(i); G.dirty = true; } }
    if (n) { G.stat('watered', n); G.bus.emit('water', n); if (rand() < 0.4) G.audio.sfx('water', { vol: 0.3 }); }
    if (Math.hypot(x - HEART.x, z - HEART.z) < 1.5) G.heart?.sprayed(this.who('pump'));
    if (this.soak <= 0 && b.loc === 'out' && !b.hidden && Math.hypot(b.pos.x - x, b.pos.z - z) < 1) { this.soak = 3.6; G.stat('soaks'); b.creature.setWet?.(1); if (b.remote) G.duo.send('hose', { s: 'soak' }); else if (b === G.player) this._soaked(); else this._wetBear(b, 'aiShake'); if (rand() < 0.4) G.sched.after(1.5, () => a.say(rand.pick(OOPS), { dur: 2.4 })); }
  },
  _wetBear(a, key) { const G = this.G; a.creature.setWet?.(1); G.audio.sfx('splash', { vol: 0.8 }); G.farm._drops(a.pos.x, a.pos.z, 2); if (key) this[key] = 1.5; if (!a.walking || a.keepAnim) a.play('shakeoff', { dur: 1.5 }).then?.(() => { if (this.who('pump') === a) a.play('pump', { loop: false, hold: true }); }); if (rand() < 0.65) a.say(rand.pick(EEK), { dur: 2.6 }); else a.emote('surprise'); },
  /** Our own bear has just been soaked. */
  _soaked() { const G = this.G, P = G.player; if (G.locked && this.role !== 'pump') { P.creature.setWet?.(1); G.audio.sfx('splash', { vol: 0.8 }); return; } if (!this.role) P.stop(); this._wetBear(P, this.role === 'hose' ? 'shake' : null); },
  // ------------------------------------------------------------ every frame
  update(G, dt) {
    this.dt = dt; this.t += dt; const D = G.duo, o = this.other; o.t += dt; if (o.r && (o.t > 4 || !D.live)) o.r = null; if (this.role && !this.day) this.day = G.time.day; if (!this.role) this.day = 0; this.bow.t += dt; this.bow.wait -= dt; this.stroke += dt;
    // The server is having a rest: everything waits just as it is, and carries on when it is back.
    if (D.down) { this.lockT = -0.8; this.alone = 0; return this._draw(dt, this.who('hose'), null); }
    if (this.role) {
      if ((this.sendT += dt) > 1.1) this._tell(); if (this.role === 'pump') { this.beat?.tick(dt); if (G._night || G.time.day !== this.day) this.stop(true); else this._watch(dt); } else this._holding(dt);
      if (this.ai && G.partner.remote) this._aiOff(); this.alone = D.live ? 0 : (this.alone || 0) + dt; if (this.role && !this.ai && !this.going && !D.live && !this.other.r && (!D.on || this.alone > 2)) this._left();
      if (this.gauge) { this.gauge.style.transform = `scaleX(${this.p.toFixed(2)})`; this.gbox.classList.toggle('bow', this.bow.t < 11); }
    }
    if (this.ai === 'pump' && !this.aiGo && !G.partner.remote) { if ((this.beatT -= dt) <= 0) { this.beatT += PERIOD; if (G.partner.distTo(STAND) > 1.2) this._ai('pump'); else this._beat(rand() < 0.93, G.partner); } } else if (this.ai === 'hose' && !G.partner.remote) this._aiHold(dt);
    const holder = this.who('hose'), pumper = this.who('pump'), base = holder && !pumper ? 0.14 : 0; this.p = Math.max(base, this.p - dt * 0.1); if (this.hic > 0 && (this.hic -= dt) <= 0) { this.wild = 1; if (this.role === 'hose') this._soaked(); else if (this.ai === 'hose') this._wetBear(G.partner, 'aiShake'); } this.wild = Math.max(0, this.wild - dt);
    this._draw(dt, holder, pumper);
  },
  /** The pumper's view: far enough back to see both bears. */
  _watch(dt) { const C = this.G.cam, t = C.taken, P = this.G.player.pos, h = this.who('hose')?.pos || REST; if (!t) return; const d = Math.hypot(h.x - P.x, h.z - P.z), k = 0.5 + 0.12 * smooth(d / 14); t.x = damp(t.x, lerp(P.x, h.x, k), 4, dt); t.z = damp(t.z, lerp(P.z, h.z, k), 4, dt); t.y = damp(t.y, 0.7, 4, dt); t.yaw = dampAng(t.yaw, 0, 2, dt); t.pitch = damp(t.pitch, 0.74, 2, dt); t.dist = damp(t.dist, clamp(7.6 + d * 0.78, 8.5, 21), 2.5, dt); },
  // ------------------------------------------------------------ how it looks
  _build() {
    const G = this.G, g = (this.group = new THREE.Group()); g.name = 'pump'; G.world.out.add(g); const y = G.world.height(PUMP.x, PUMP.z), IRON = '#4b9a5b', LIGHT = '#79c47f', BRASS = '#d9a441';
    const k = new Kit(); k.cyl(0.6, 0.68, 0.1, { color: '#a9a29a', top: '#cfc8bd', seg: 14 }).cyl(0.17, 0.22, 0.1, { y: 0.1, color: IRON, seg: 12 }).cyl(0.135, 0.15, 0.66, { y: 0.18, color: IRON, top: LIGHT, seg: 12 }).torus(0.145, 0.03, { y: 0.3, rx: Math.PI / 2, color: BRASS }).torus(0.145, 0.03, { y: 0.78, rx: Math.PI / 2, color: BRASS }).cyl(0.2, 0.2, 0.07, { y: 0.84, color: IRON, top: LIGHT, seg: 12 }).ball(0.15, { y: 0.95, s: [1, 0.62, 1], color: LIGHT }).ball(0.05, { y: 1.07, color: BRASS });
    k.tube([[0.08, 0.66, 0], [0.26, 0.68, 0], [0.38, 0.6, 0], [0.4, 0.5, 0]], 0.062, { color: IRON, top: LIGHT, rad: 8, seg: 8 }).cyl(0.082, 0.074, 0.07, { x: 0.4, y: 0.45, color: BRASS, seg: 10 }).box(0.09, 0.16, 0.1, { x: -0.14, y: 0.86, color: IRON, round: 0.02 }); const m = k.mesh(MAT.paint); m.position.set(PUMP.x, y, PUMP.z); g.add(m);
    const h = new Kit(); h.tube([[0.1, 0.02, 0], [-0.12, 0.05, 0], [-0.42, 0.09, 0], [-0.62, 0.02, 0]], 0.034, { color: '#3f7f4d', top: IRON, rad: 7, seg: 10 }).cyl(0.042, 0.042, 0.42, { x: -0.62, y: 0.02, z: -0.21, rx: Math.PI / 2, color: '#b5793f', seg: 8 }); this.handle = h.mesh(MAT.paint); this.handle.position.set(PUMP.x - 0.14, y + 0.98, PUMP.z); g.add(this.handle);
    const c = new Kit(); for (let i = 0; i < 4; i++) c.torus(0.36 - (i % 2) * 0.05, 0.05, { x: 0.01 * i, y: 0.05 + i * 0.075, z: 0.012 * (i % 3), rx: Math.PI / 2, color: '#4fa45f', top: '#77c97f' }); c.tube([[-0.3, 0.3, 0], [-0.7, 0.12, -0.1], [-1.0, 0.36, -0.3], [-1.05, 0.5, -0.54]], 0.048, { color: '#4fa45f', top: '#77c97f', rad: 6, seg: 14 }); this.coil = c.mesh(MAT.paint); this.coil.position.set(REST.x, G.world.height(REST.x, REST.z), REST.z); g.add(this.coil);
    this.nozzle = prop('nozzle'); this.nozzle.rotation.set(0.5, 0.7, 1.15); g.add(this.nozzle);
    // the hose itself: a rope of points with a skin round it
    const N = NODES, S = SIDES, geo = new THREE.BufferGeometry(), col = new Float32Array(N * S * 3), id = []; const A = new THREE.Color('#5fb56c'), B = new THREE.Color('#3f8f57'); for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) { const q = j === 0 ? A : B; q.toArray(col, (i * S + j) * 3); if (i < N - 1) { const a = i * S + j, b = i * S + ((j + 1) % S); id.push(a, a + S, b, b, a + S, b + S); } }
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * S * 3), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * S * 3), 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(id);
    this.rope = new THREE.Mesh(geo, MAT.paint); this.rope.frustumCulled = false; this.rope.visible = false; this.rope.castShadow = true; g.add(this.rope); this.X = new Float32Array(N); this.Z = new Float32Array(N); this.OX = new Float32Array(N); this.OZ = new Float32Array(N);
    // drops, all in one draw call
    const water = new THREE.MeshLambertMaterial({ color: '#b4e2fa', emissive: '#3f86b0', emissiveIntensity: 0.35, transparent: true, opacity: 0.86 }); this.drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.05, 0), water, DROPS + SPLASH); this.drops.frustumCulled = false; this.drops.visible = false; this.drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(this.drops); this.rnd = Float32Array.from({ length: (DROPS + SPLASH) * 3 }, () => Math.random());
    // the rainbow
    const bands = ['#f0726a', '#f7a24a', '#f9d85c', '#8ed26b', '#62b8ea', '#6f86ee', '#b083e0'], rp = [], rc = [], ri = [], W = 44; bands.forEach((h2, b) => { const cc = new THREE.Color(h2), r0 = 3.5 - b * 0.15, r1 = r0 - 0.155; for (let i = 0; i <= W; i++) { const a = (i / W) * Math.PI; for (const r of [r0, r1]) { rp.push(Math.cos(a) * r, Math.sin(a) * r, 0); rc.push(cc.r, cc.g, cc.b, smooth(Math.sin(a) * 2.6)); } if (i < W) { const o = b * (W + 1) * 2 + i * 2; ri.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); } } });
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 4)); rg.setIndex(ri); this.arc = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); this.arc.visible = false; this.arc.renderOrder = 6; g.add(this.arc);
  },
  _draw(dt, holder, pumper) {
    const G = this.G, W = G.world, on = !!(holder || pumper || this.p > 0.03), out = W.loc === 'out'; const hk = this.stroke < 0.6 ? (this.stroke < 0.19 ? smooth(this.stroke / 0.19) : this.stroke < 0.27 ? 1 : 1 - smooth((this.stroke - 0.27) / 0.33)) : 0; this.handle.rotation.z = 0.12 + hk * 0.62;
    this.coil.visible = !on || !holder; this.nozzle.visible = !holder; if (!holder) this.nozzle.position.set(REST.x + 0.16, this.coil.position.y + 0.42, REST.z + 0.1); if (this.bow.t < 14 && out) { const b = this.bow, a = this.arc; a.visible = true; const k = smooth(b.t / 1.6) * smooth((13.5 - b.t) / 2.5); a.material.opacity = k * 0.62 * (1 - 0.45 * (G.time.dark ? 1 : 0)); b.x = damp(b.x, this.land.x, 0.9, dt); b.z = damp(b.z, this.land.z, 0.9, dt); a.position.set(b.x, W.height(b.x, b.z) - 0.25, b.z); a.rotation.y = G.cam.taken?.yaw ?? G.cam.yaw; } else this.arc.visible = false;
    for (let i = 0; i < 4; i++) this.bulge[i] += dt / 0.75; if (!on || !out) { this.rope.visible = this.drops.visible = false; this.shown = false; if (!out) return; if (!on) return; }
    // where the water starts, and where it comes down
    const reach = lerp(REACH[0], REACH[1], this.p), F = this.from, L = this.land; let a = this.aim.a, d = Math.min(this.aim.d, reach), H;
    if (holder) { const c = holder.creature, o = c.hand; if (c.built && holder.visible && holder.anim === 'hosing') { o.getWorldPosition(F); F.x += Math.sin(a) * 0.12; F.z += Math.cos(a) * 0.12; } else F.set(holder.pos.x + Math.sin(holder.heading) * 0.5, holder.pos.y + 0.62, holder.pos.z + Math.cos(holder.heading) * 0.5); if (this.shake > 0 || this.aiShake > 0 || this.wild > 0) { a += Math.sin(this.t * 17) * 0.7; d *= 0.6 + 0.4 * Math.sin(this.t * 11) ** 2; } L.set(holder.pos.x + Math.sin(a) * Math.max(0.9, d), 0, holder.pos.z + Math.cos(a) * Math.max(0.9, d)); H = 0.12 + d * 0.13; } else { F.copy(this.nozzle.position); F.y += 0.1; a = this.t * 0.7; L.set(F.x + Math.sin(a) * 0.5, 0, F.z + Math.cos(a) * 0.4); H = 0.15 + this.p * 1.7; } L.y = W.height(L.x, L.z) + 0.04;
    if (holder) this._rope(dt, holder); else this.rope.visible = false;
    const D = this.drops, R = this.rnd, flow = this.p > 0.04 ? 1 : 0, T = 0.3 + Math.hypot(L.x - F.x, L.z - F.z) * 0.055; D.visible = !!flow; if (!flow) return; const thin = 0.55 + 0.45 * this.p;
    for (let i = 0; i < DROPS; i++) { const r = R[i * 3], q = R[i * 3 + 1] - 0.5, w = R[i * 3 + 2] - 0.5; const u = (i / DROPS + this.t / T * (1 + 0) + r * 0.03) % 1, sp = 0.05 + u * u * 0.62, x = F.x + (L.x - F.x) * u + q * sp, z = F.z + (L.z - F.z) * u + w * sp, yy = F.y + (L.y - F.y) * u + 4 * H * u * (1 - u) + (q + w) * 0.3 * u * u; _d.set(L.x - F.x, (L.y - F.y) + 4 * H * (1 - 2 * u), L.z - F.z).normalize(); _q.setFromUnitVectors(_u, _d); const s = (0.6 + r * 0.9) * thin * (u < 0.06 ? u / 0.06 : 1); _s.set(s * 0.72, s * (2.3 - u * 1.2), s * 0.72); D.setMatrixAt(i, _m.compose(_v.set(x, Math.max(yy, L.y - 0.04), z), _q, _s)); }
    _q.identity(); for (let i = 0; i < SPLASH; i++) { const j = DROPS + i, r = R[j * 3], an = R[j * 3 + 1] * 6.283 + Math.floor(this.t * 2.2 + r) * 2.4, u = (this.t * 2.2 + r) % 1, v = (0.25 + R[j * 3 + 2] * 0.65) * thin, s = (0.5 + r * 0.6) * (1 - u * 0.7) * thin; _s.set(s, s, s); D.setMatrixAt(j, _m.compose(_v.set(L.x + Math.cos(an) * v * u * 1.5, L.y + 4 * (0.16 + r * 0.22) * u * (1 - u), L.z + Math.sin(an) * v * u * 1.5), _q, _s)); } D.instanceMatrix.needsUpdate = true;
  },
  /** A soft rope lying on the grass, from the pump to the paws. */
  _rope(dt, a) {
    const N = NODES, S = SIDES, X = this.X, Z = this.Z, OX = this.OX, OZ = this.OZ, W = this.G.world, F = this.from, s = Math.sin(a.heading), c = Math.cos(a.heading), hx = a.pos.x + s * 0.2 - c * 0.38, hz = a.pos.z + c * 0.2 + s * 0.38, D = Math.hypot(hx - OUT.x, hz - OUT.z);
    if (!this.shown) { this.shown = true; for (let i = 0; i < N; i++) { const u = i / (N - 1), w = Math.sin(u * 9) * 0.5 * Math.sin(u * Math.PI); X[i] = OX[i] = lerp(OUT.x, hx, u) + w * 0.4; Z[i] = OZ[i] = lerp(OUT.z, hz, u) + w; } }
    const seg = Math.max(3.2, D * 1.05 + 0.6) / (N - 1), n = Math.min(3, Math.ceil(dt * 60)); for (let r = 0; r < n; r++) { for (let i = 1; i < N - 1; i++) { const vx = (X[i] - OX[i]) * 0.8, vz = (Z[i] - OZ[i]) * 0.8; OX[i] = X[i]; OZ[i] = Z[i]; X[i] += vx; Z[i] += vz; } for (let k = 0; k < 5; k++) { X[0] = OUT.x; Z[0] = OUT.z; X[N - 1] = hx; Z[N - 1] = hz; for (let i = 0; i < N - 1; i++) { const dx = X[i + 1] - X[i], dz = Z[i + 1] - Z[i], d = Math.hypot(dx, dz) || 1e-4, f = d > seg ? ((d - seg) / d) * 0.5 : d < seg * 0.5 ? ((d - seg * 0.5) / d) * 0.2 : 0; if (i) { X[i] += dx * f; Z[i] += dz * f; } if (i < N - 2) { X[i + 1] -= dx * f; Z[i + 1] -= dz * f; } } } }
    for (let k = 0; k < 2; k++) for (let i = 1; i < N - 1; i++) { X[i] += ((X[i - 1] + X[i + 1]) / 2 - X[i]) * 0.3; Z[i] += ((Z[i - 1] + Z[i + 1]) / 2 - Z[i]) * 0.3; }
    const g = this.rope.geometry, p = g.attributes.position.array, nn = g.attributes.normal.array; for (let i = 0; i < N; i++) {
      const u = i / (N - 1), i0 = Math.max(0, i - 1), i1 = Math.min(N - 1, i + 1); let dx = X[i1] - X[i0], dz = Z[i1] - Z[i0]; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; let y = W.height(X[i], Z[i]) + 0.055; if (i < 2) y = lerp(W.height(OUT.x, OUT.z) + OUT.y - 0.06, y, i / 2); const up = clamp((u - 1 + 2.4 / (N - 1)) / (2.4 / (N - 1))); y = lerp(y, F.y - 0.06, up * up); let x = X[i], z = Z[i]; if (i === N - 1) { x = F.x - Math.sin(this.aim.a) * 0.16; z = F.z - Math.cos(this.aim.a) * 0.16; }
      let r = 0.05; for (let b = 0; b < 4; b++) { const q = u - this.bulge[b]; r += 0.042 * Math.exp(-q * q * 420); } for (let j = 0; j < S; j++) { const an = (j / S) * 6.283 + 1.57, l = Math.cos(an), h = Math.sin(an), o = (i * S + j) * 3; nn[o] = -dz * l; nn[o + 1] = h; nn[o + 2] = dx * l; p[o] = x - dz * l * r; p[o + 1] = y + h * r; p[o + 2] = z + dx * l * r; }
    } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; this.rope.visible = true;
  },
};
