// Ponies: riding, the little jumping ring, a partner on the second pony, and the two-seat cart to the village.
import * as THREE from 'three';
import { el, clamp, damp, angDiff } from '../../core/util.js';
import { HOMES, JUMPS, SADDLES } from './data.js';
import { saddle, cart } from './props.js';
const UPS = 1.9, V = new THREE.Vector3();
const PARK = { home: { x: 18.4, z: 29.4, a: Math.PI / 2 }, village: { x: 102.4, z: 28.9, a: Math.PI / 2 } };
const ROAD = [[18.4, 29.6], [22, 31.4], [28, 32], [46, 32], [64, 32], [80, 32], [94, 32], [99, 31.2], [102.4, 29.2]];
const CHAT = [['[excited] Hold on tight to your scarf!', '[happy] This is the very best seat in the whole valley.'], ['[excited] Look, I can see the bandstand from here!', '[love] Mmm, I can smell the bakery already!'], ['[happy] Clip clop, clip clop, we never stop.', '[love] That’s my very favourite song.'], ['[excited] Shall we wave at everybody as we go by?', '[proud] Obviously we shall.'], ['[sleepy] Are we nearly there yet?', '[happy] Very nearly. Look at the pretty hedges while you wait.']];

export class Riding {
  constructor(sys) { this.sys = sys; this.G = sys.G; this.on = null; this.mate = null; this.carting = null; this.jump = null; this.course = null; this.waiting = null; this.offing = false; }
  start() {
    const G = this.G; G.bus.on('loc', () => { if (this.on) this.off(true); if (this.waiting && G.world.loc === 'out') this._checkWait(); }); G.bus.on('dusk', () => this.off(true)); G.bus.on('swap', () => this.off(true));
    G.bus.on('zone', (z) => { if (z === 'home' && this.sys.s.cartAt === 'village' && !this.carting) this._bringHome(); }); G.bus.on('quality', () => {});
    G.world.addSpot({ id: 'an-off', actor: { pos: G.player.pos, get loc() { return G.player.loc; }, hidden: false }, r: 2, h: 2, icon: 'paw', priority: -1.15, label: 'Hop off', when: () => !!this.on && !this.jump, act: () => { this.offing = true; this.off(); this.offing = false; } });
    if (this.sys.s.tack.cart) this.parkCart();
  }
  morning() { this.off(true); if (this.waiting) { const b = this.waiting; this.waiting = null; b.release(); b.settle(); } this._bringHome(); }
  ponies() { return this.sys.at('stable').map((a) => this.sys.herd.get(a.id)).filter(Boolean); }
  back(b) { return b.actor?.creature.saddleY ?? b.K.size.h * 0.6; }
  /** Pony spot: a small choice. */
  async greet(b) {
    const G = this.G, a = b.actor; if (this.on || this.carting) return; const w = b.held === 'wait'; if (!w) b.hold('greet'); a.faceTo(G.player, 0.3); G.audio.sfx('pony', { vol: 0.8 });
    const id = await G.ui.talk(a, [b.rec.sulk ? 'Hrmph.' : ['Pffrrr?', 'Hrmph hrmph.', 'Whinny!'][Math.floor(Math.random() * 3)]], { name: b.rec.name, choices: [{ id: 'ride', text: b.rec.sulk ? 'Too grumpy to ride' : `Ride ${b.rec.name}` }, { id: 'care', text: 'Brush and treat', kind: 'plain' }, { id: 'no', text: 'Just saying hello', kind: 'plain' }] });
    if (id === 'ride' && !b.rec.sulk) return this.mount(b); if (id === 'care' || (id === 'ride' && b.rec.sulk)) { b.release(); return this.sys.care(b); } if (w) b.held = 'wait'; else b.release(); this.sys.petted(b.rec);
  }
  _seat(bear, b) { bear.keepAnim = true; bear.play('ride'); bear.creature.face?.('happy'); bear.lift = this.back(b); this._saddle(b); }
  _saddle(b) { const s = SADDLES.find((q) => q.id === this.sys.s.tack.saddle) || { id: 'plain', col: '#d9c08c', trim: '#fff7e8' }; if (b.saddle && b.saddle.userData.id === s.id) return; b.saddle?.removeFromParent(); const m = saddle(s); m.userData.id = s.id; m.position.y = this.back(b); (b.actor.creature.saddleHost || b.actor.root).add(m); b.saddle = m; }
  /** Put the chosen blanket on every pony. */
  dress() { if (!this.sys.s.tack.saddle) return; for (const b of this.ponies()) if (b.actor) this._saddle(b); }
  async mount(b) {
    const G = this.G, P = G.player, a = b.actor; if (this.on || !a || b.held === 'them') return; this.waiting = null; b.hold('ride'); a.stop(); a.ghost = true; G.lock('mount'); const x0 = P.pos.x, z0 = P.pos.z, h = this.back(b); P.play('happy'); G.audio.sfx('hug', { vol: 0.5 }); this._saddle(b); P.heading = a.heading;
    await G.sched.tween(0.55, (k) => { P.pos.x = x0 + (a.pos.x - x0) * k; P.pos.z = z0 + (a.pos.z - z0) * k; P.lift = h * k + Math.sin(k * Math.PI) * 0.5; }); G.unlock('mount'); this._seat(P, b); this.on = { b, a, sp: P.speed, mul: G.speedMul || 1, d: G.cam.want.dist }; G.duo.mount = { b: b.rec.id }; G.speedMul = this.on.mul * UPS; P.speed = 7.4; G.cam.want.dist = Math.min(14, Math.max(G.cam.want.dist, 10.5)); G.audio.sfx('pony'); G.stat('rides'); G.bus.emit('ride', b.rec.id); G.ui.tip('ride', 'Trot through the ring to jump. Your big button hops you off.');
    const M = G.partner, o = this.ponies().find((q) => q !== b && q.actor && !q.held && !q.rec.sulk && q.st !== 'in'); if (o && !M.remote && M.loc === 'out' && !M.hidden && M.distTo(P) < 16) this._mateUp(o);
  }
  async _mateUp(b) {
    const G = this.G, M = G.partner, a = b.actor; b.hold('ride'); a.stop(); a.ghost = true; M.busy = 'ride'; M.stop(); this.mate = { b, a, ok: false }; if (M.distTo(a) > 5) { await M.walkTo(a.pos.x, a.pos.z, { near: 1.2, speed: 6 }); } if (!this.mate || this.mate.b !== b) return; const x0 = M.pos.x, z0 = M.pos.z, h = this.back(b);
    await G.sched.tween(0.5, (k) => { M.pos.x = x0 + (a.pos.x - x0) * k; M.pos.z = z0 + (a.pos.z - z0) * k; M.lift = h * k + Math.sin(k * Math.PI) * 0.5; }); if (!this.mate || this.mate.b !== b) { M.lift = 0; return; } this._seat(M, b); this.mate.ok = true; M.say(['[surprised] Wait for me! Don’t gallop off!', '[excited] I’ll race you to the gate!', '[proud] Look at me! I’m so very tall!'][Math.floor(Math.random() * 3)]);
  }
  /** Hop off. now: without the little jump, for doors and bedtime. The pony waits where you leave it. */
  off(now) {
    const o = this.on, G = this.G; if (!o) return; this.on = null; G.duo.mount = null; this.jump = null; this.course = null; const P = G.bears.bo.keepAnim && G.bears.bo.lift > 0 && G.bears.bo !== G.partner ? G.bears.bo : G.player, down = (bear, b, side) => { bear.keepAnim = false; bear.idle(); const a = b.actor; a.lift = 0; a.ghost = false; if (now || bear.loc !== 'out') { bear.lift = 0; } else { const s = Math.cos(a.heading) * side, c = -Math.sin(a.heading) * side, x0 = bear.pos.x, z0 = bear.pos.z, t = G.world.grid.nearestFree(x0 + s * 1.05, z0 + c * 1.05, 2) || { x: x0, z: z0 }, h = bear.lift; G.sched.tween(0.4, (k) => { bear.pos.x = x0 + (t.x - x0) * k; bear.pos.z = z0 + (t.z - z0) * k; bear.lift = h * (1 - k) + Math.sin(k * Math.PI) * 0.3; }).then(() => (bear.lift = 0)); } };
    G.speedMul = o.mul; P.speed = o.sp; G.cam.want.dist = Math.min(G.cam.want.dist, Math.max(9, o.d)); down(P, o.b, 1); const y = HOMES.stable.yard, home = (a) => Math.abs(a.pos.x - y.x) < y.w / 2 + 3 && Math.abs(a.pos.z - y.z) < y.d / 2 + 3;
    if (home(o.a)) o.b.release(); else { o.b.held = 'wait'; o.a.idle(); this.waiting = o.b; if (!now) G.ui.toast(`${o.b.rec.name} will wait here for you`, 'paw'); }
    const m = this.mate; this.mate = null; if (m) { const M = G.partner; M.busy = null; if (m.ok) down(M, m.b, -1); if (home(m.a)) m.b.release(); else { m.b.release(); m.b.settle(); } } G.save();
  }
  _checkWait() { const b = this.waiting; if (!b?.actor) return; const G = this.G; if (G.player.loc === 'out' && (b.actor.distTo(G.player) > 62 || !this.sys.isOut('stable') && b.actor.distTo(G.player) > 14)) { this.waiting = null; b.release(); b.settle(); } }
  update(dt) {
    const G = this.G, P = G.player; if (this.waiting && Math.random() < dt) this._checkWait(); this._hop(dt); this._theirs(); if (this.carting) return this._drive(dt);
    const o = this.on; if (!o) return; if (G._using && !this.offing) { this.off(true); return; }
    const a = o.a, h = this.back(o.b), bob = P.vel > 0.5 ? Math.abs(Math.sin((this.tt = (this.tt || 0) + dt * (6 + P.vel * 0.55)))) * 0.05 : 0, up = this.jump ? this.jump.y : 0; if (P.anim !== 'ride') P.play('ride'); P.lift = h + bob + up; P.pos.y = G.world.height(P.pos.x, P.pos.z) + P.lift; a.pos.x = P.pos.x; a.pos.z = P.pos.z; a.heading = P.heading; a.vel = P.vel; a._moved = true; a.lift = up; if (up) a.pos.y = G.world.height(a.pos.x, a.pos.z) + up;
    if (P.vel > 5) { this.clop = (this.clop || 0) - dt; if (this.clop <= 0) { this.clop = 0.24; G.audio.sfx('step_path', { vol: 0.5, rate: 0.7 + Math.random() * 0.12 }); } }
    const m = this.mate; if (m?.ok) { const M = G.partner; if (M.path) M.stop(); const s = Math.sin(P.heading), c = Math.cos(P.heading), tx = P.pos.x - s * 1.6 + c * 1.5, tz = P.pos.z - c * 1.6 - s * 1.5, dx = tx - M.pos.x, dz = tz - M.pos.z, d = Math.hypot(dx, dz); if (d > 22) M.place(tx, tz, P.heading); else if (d > 0.7) { const v = clamp((d - 0.4) * 2.6, 0, 12.4); M.steer((dx / d) * v, (dz / d) * v, dt); } if (M.anim !== 'ride') M.play('ride'); M.lift = this.back(m.b) + (M.vel > 0.5 ? Math.abs(Math.sin((this.tt || 0) + 1)) * 0.05 : 0); m.a.pos.x = M.pos.x; m.a.pos.z = M.pos.z; m.a.heading = M.heading; m.a.vel = M.vel; m.a._moved = true; }
  }
  /** What the other player is riding: their pony, or the cart, goes where their bear goes. */
  _theirs() {
    const G = this.G, D = G.duo, R = D.live && !D.puppets.size && !this.carting ? D.ride : null, T = this.them, M = G.partner; if (T && (!R || R.b !== T.b.rec.id || !!R.c !== T.c)) { this.them = null; const b = T.b, a = b.actor; if (a) { a.lift = 0; a.ghost = false; if (b.held === 'them') { b.release(); b.settle(); } } if (T.c) this.parked(); }
    if (!R || !M.root) return; if (!this.them) { const b = this.sys.herd.get(R.b); if (!b || b === this.on?.b) return; if (this.mate?.b === b) return; if (!b.actor) b.make(); if (!b.actor) return; b.hold('them'); b.actor.stop(); b.actor.ghost = true; b.actor.hidden = false; this._saddle(b); this.them = { b, c: !!R.c }; if (R.c) { G.world.removeSpot('an-cart'); G.world.grid.unblock('an-cart'); } }
    const a = this.them.b.actor, h = M.heading, s = Math.sin(h), k = Math.cos(h); a._moved = true; a.vel = M.vel; a.heading = h; if (!this.them.c) { a.pos.x = M.pos.x; a.pos.z = M.pos.z; a.lift = Math.max(0, M.lift - this.back(this.them.b) - 0.06); return; }
    const x = M.pos.x + s * 0.14, z = M.pos.z + k * 0.14, d = Math.hypot(x - this.cart.position.x, z - this.cart.position.z); this.cart.position.set(x, G.world.height(x, z, 'out'), z); this.cart.rotation.y = h; this.troll = (this.troll || 0) + Math.min(1, d) / 0.42; for (const w of this.cart.userData.wheels) w.rotation.x = this.troll; a.pos.x = x + s * 1.75; a.pos.z = z + k * 1.75; a.vel = d > 0.01 ? 4 : 0;
  }
  /** The cart now stands wherever the world says. */
  parked() { const s = this.sys.s; if (this.carting || this.them?.c || !s.tack.cart) return; if (this.cartPony) { const b = this.cartPony; this.cartPony = null; if (b.actor) b.actor.ghost = false; b.release(); b.settle(); } this.parkCart(); if (s.cartAt === 'village') { const b = this.ponies().find((q) => !q.held); if (b) this._hitch(b); } }
  /** Small jumps: run or ride at a pole and you sail over it. */
  _hop(dt) {
    const G = this.G, P = G.player, J = this.jump; if (J) { J.t += dt; const k = J.t / J.dur; if (k >= 1) { this.jump = null; if (!this.on) P.lift = 0; else { this.sys.puffs.burst(P.pos.x, 0.08, P.pos.z, { n: 6, col: '#e7d2a4', up: 0.6 }); } G.audio.sfx('step_grass', { rate: 0.7 }); this._cleared(J.i); } else { J.y = Math.sin(k * Math.PI) * J.h; if (!this.on) P.lift = J.y; } return; }
    if (this.course) { this.course.t += dt; if (this.course.t > 40) this.course = null; } if (!this.sys.built('stable') || P.loc !== 'out' || P.vel < 4.6 || P.pos.x < 49 || P.pos.z > 17) return;
    for (let i = 0; i < JUMPS.length; i++) { const j = JUMPS[i], dx = P.pos.x - j.x, dz = P.pos.z - j.z, c = Math.cos(j.a), s = Math.sin(j.a), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) > 1.25 || Math.abs(lz) > 1.15) continue; const vz = Math.sin(P.heading) * s + Math.cos(P.heading) * c; if (vz * lz > 0 || Math.abs(vz) < 0.45) continue; this.jump = { i, t: 0, dur: this.on ? 0.55 : 0.42, h: this.on ? 0.72 : 0.5, y: 0 }; G.audio.sfx('whoosh', { vol: 0.6 }); break; }
  }
  _cleared(i) {
    const G = this.G, P = G.player; G.audio.sfx('sparkle', { vol: 0.6, rate: 1 + i * 0.1 }); G.stat('jumps'); if (!this.on) { if (Math.random() < 0.3) P.say('[excited] Hup, and over!'); return; } this.sys.cheerUp(this.on.b.rec, 0.4); const C = (this.course ??= { t: 0, done: new Set() }); C.done.add(i); if (C.done.size < JUMPS.length) return;
    const t = C.t, R = this.sys.s.ring, best = !R.best || t < R.best; this.course = null; R.clears++; if (best) R.best = +t.toFixed(1); G.audio.sfx('cheer', { vol: 0.7 }); G.ui.toast(G.state.settings.noTiming ? 'A clear round! That was beautiful.' : `Clear round! ${t.toFixed(1)} seconds${best && R.clears > 1 ? ', your best yet' : ''}`, 'ribbon'); P.emote('sparkle'); G.partner.loc === 'out' && G.partner.distTo(P) < 14 && G.partner.say(['[excited] Bravo, bravo!', '[love] That was pure poetry, with hooves!', '[excited] Again, again! Do it again!'][R.clears % 3]); this.sys.cheerUp(this.on.b.rec, 3); G.save();
  }
  // ---------------------------------------------------------------- the cart
  parkCart() {
    const G = this.G, at = this.sys.s.cartAt === 'village' ? 'village' : 'home', p = PARK[at]; if (!this.cart) { this.cart = cart(); G.world.out.add(this.cart); }
    this.cart.position.set(p.x, G.world.height(p.x, p.z, 'out'), p.z); this.cart.rotation.y = p.a; G.world.grid.block('an-cart', { x: p.x, z: p.z, w: 1.4, d: 1.5, a: p.a });
    G.world.addSpot({ id: 'an-cart', x: p.x, z: p.z, r: 2.1, h: 1, icon: 'paw', when: () => !this.on && !this.carting && !this.going, label: at === 'home' ? 'Cart to the village' : 'Cart home', act: () => this.trip(at === 'home' ? 'village' : 'home') });
  }
  _bringHome() { const s = this.sys.s; if (this.cartPony) { const b = this.cartPony; this.cartPony = null; b.release(); b.settle(); } if (s.cartAt !== 'home') s.cartAt = 'home'; if (s.tack.cart) this.parkCart(); }
  _hitch(b) { if (!b.actor) b.make(); b.hold('cart'); const a = b.actor, c = this.cart, r = c.rotation.y; a.stop(); a.hidden = false; a.ghost = true; a.lift = 0; a.pos.x = c.position.x + Math.sin(r) * 1.75; a.pos.z = c.position.z + Math.cos(r) * 1.75; a.heading = r; a.settle(); this.cartPony = b; }
  async trip(to, joined) {
    const G = this.G, P = G.player, M = G.partner; if (this.carting || this.going || this.them?.c) return; const b = this.cartPony || this.ponies().find((q) => !q.rec.sulk && (!q.held || q.held === 'wait')); if (!b) { P.say(this.ponies().length ? '[sad] Our pony is feeling far too grumpy today.' : '[think] A cart needs a pony to pull it, and Alder has two.'); return; }
    if (to === 'village' && G.time.min > 1320) { P.say('[sleepy] It’s too late for the cart now. The pony is fast asleep.'); return; } if (this.waiting === b) this.waiting = null;
    if (this.on) this.off(true); let both = joined || (M.loc === 'out' && !M.hidden && (M.distTo(P) < 26 || G.companion?.with)); if (both && G.duo.live && !joined) { this.going = true; both = await G.mate.along('cart', { to }, `${P.name} is taking the cart ${to === 'village' ? 'to the village' : 'home'}`, 'paw'); this.going = false; } G.lock('cart'); if (both) G.duo.puppet('cart'); else G.duo.mount = { b: b.rec.id, c: 1 }; const pts = (to === 'village' ? ROAD : [...ROAD].reverse()).map(([x, z]) => new THREE.Vector3(x, 0, z)); const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = curve.getLength(); G.world.grid.unblock('an-cart'); G.world.removeSpot('an-cart');
    await G.ui.fade(() => { const t0 = curve.getTangentAt(0.001); this.cart.position.copy(curve.getPointAt(0)); this.cart.rotation.y = Math.atan2(t0.x, t0.z); this._hitch(b); for (const q of both ? [P, M] : [P]) { q.stop(); q.keepAnim = true; q.play('sit'); q.lift = 0.72; q.ghostSeat = true; } if (both) M.busy = 'cart'; this.carting = { b, to, curve, L, d: 0, v: 0, both, fast: 1, talk: 0, chat: CHAT[Math.floor(Math.random() * CHAT.length)], roll: 0 }; G.ui.cutscene(true); this._drive(0.001, true); });
    this.skip = el('button.btn.plain.an-skip', { text: 'Trot on', onclick: () => { if (this.carting) this.carting.fast = 4; this.skip.remove(); if (this.carting?.both) G.duo.send('trot', 1); } }); G.ui.root.append(this.skip); G.audio.sfx('pony'); G.stat('cartrides');
  }
  _drive(dt, first) {
    const G = this.G, C = this.carting, c = this.cart, P = G.player, M = G.partner; const left = C.L - C.d, want = Math.min(8.6 * C.fast, 0.7 + left * 0.9, 1.5 + C.d * 1.2); C.v = damp(C.v, want, 3, dt); C.d = Math.min(C.L, C.d + C.v * dt); const u = clamp(C.d / C.L, 0.0005, 0.9995); curve(C.curve, u, V); const tan = C.curve.getTangentAt(u), r = Math.atan2(tan.x, tan.z);
    c.position.set(V.x, G.world.height(V.x, V.z, 'out') + Math.abs(Math.sin(C.d * 1.7)) * 0.018, V.z); c.rotation.y = first ? r : c.rotation.y + angDiff(c.rotation.y, r) * Math.min(1, dt * 5); C.roll += (C.v * dt) / 0.42; for (const w of c.userData.wheels) w.rotation.x = C.roll; const y = c.rotation.y, s = Math.sin(y), k = Math.cos(y);
    const a = C.b.actor; a.pos.x = V.x + Math.sin(r) * 1.75; a.pos.z = V.z + Math.cos(r) * 1.75; a.heading = r; a.vel = Math.min(C.v, 6); a._moved = true; const sit = (q, side) => { q.pos.x = V.x + k * side - s * 0.14; q.pos.z = V.z - s * side - k * 0.14; q.heading = y; q.lift = 0.72; q.pos.y = c.position.y + 0.72; q.vel = 0; q._moved = false; }; if (C.both) { const k2 = G.duo.on && P.id === 'ba' ? -0.3 : 0.3; sit(P, k2); sit(M, -k2); } else sit(P, 0);
    const side = C.to === 'village' ? 1 : -1; G.cam.taken = { x: V.x + s * 0.8, y: c.position.y + 1.05, z: V.z + k * 0.8, yaw: side * 0.5 + Math.sin(C.d / C.L * 3) * 0.35 * side, pitch: 0.34, dist: 7.6 }; if ((C.cl = (C.cl || 0) - dt) < 0 && C.v > 2) { C.cl = 0.27; G.audio.sfx('step_path', { vol: 0.45, rate: 0.75 }); }
    if (C.both && C.talk === 0 && C.d > 10) { C.talk = 1; M.say(C.chat[0], { dur: 2.6 }); } if (C.both && C.talk === 1 && C.d > 36) { C.talk = 2; P.say(C.chat[1], { dur: 2.6 }); } if (left < 0.35) this._arrive();
  }
  _arrive() {
    const G = this.G, C = this.carting, P = G.player, M = G.partner; this.carting = null; this.skip?.remove(); this.sys.s.cartAt = C.to; G.ui.cutscene(false); this.parkCart(); this.cart.rotation.y = PARK[C.to].a; const p = PARK[C.to], z = C.to === 'home' ? 31.6 : 31.4; for (const [q, dx] of C.both ? (G.duo.on && P.id === 'ba' ? [[P, -1.3], [M, 0]] : [[P, 0], [M, -1.3]]) : [[P, 0]]) { q.keepAnim = false; q.lift = 0; q.idle(); const f = G.world.grid.nearestFree(p.x + dx, z, 5) || { x: p.x + dx, z }; q.place(f.x, f.z, 0); } G.duo.mount = null; G.duo.unpuppet('cart'); if (C.both) M.busy = null; if (C.to === 'village') this._hitch(C.b); else { this.cartPony = null; C.b.actor.ghost = false; C.b.release(); C.b.settle(); } G.cam.release(); G.unlock('cart'); G.world.pick(); this.sys.cheerUp(C.b.rec, 2); G.audio.sfx('pony', { vol: 0.7 }); G.save();
  }
}
const curve = (c, u, v) => c.getPointAt(u, v);
