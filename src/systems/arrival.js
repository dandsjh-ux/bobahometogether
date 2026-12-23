// The ride home: Pudding, the carrier's pony, pulls the two bears and all their luggage up the lane, and trots home again afterwards.
import * as THREE from 'three';
import { Actor } from '../core/actor.js';
import { dampAng } from '../core/util.js';
import { lookOf } from './animals/data.js';
import { cart } from './animals/props.js';
import { Shape, TOWN } from '../world/buildings/shape.js';
import { crate, sack } from '../world/buildings/parts.js';
const Z = 32, FROM = 57, STOP = 27.4, HITCH = 1.75;
/** The way back: round in front of the yard, and off down the lane towards the village. */
const HOMEWARD = [[STOP - HITCH, Z], [22.6, 31.9], [19.8, 31], [18.7, 29.7], [19.7, 28.6], [21.6, 29.1], [23.6, 30.7], [27, 31.9], [34, Z], [48, Z], [66, Z]];

export class Arrival {
  constructor(G) {
    this.G = G; const p = (this.pony = new Actor(G, { id: 'pudding', name: 'Pudding', kind: 'pony', look: lookOf('pony', 'cream'), voice: 1.5, colour: '#8a6239', ghost: true, x: FROM - HITCH, z: Z, face: -Math.PI / 2, creatureOpts: { farm: true, seed: 'pudding' } })); p.speed = 1.7;
    const c = (this.cart = cart()), k = new Shape(), b = new Shape(); // the luggage sits on a shelf behind the seat
    k.box(1.2, 0.09, 0.95, { y: 0.5, z: -0.93, color: '#b98755' }); for (const s of [-1, 1]) k.box(0.07, 0.22, 0.95, { x: s * 0.6, y: 0.56, z: -0.93, color: '#6fa35c' }); k.box(1.2, 0.22, 0.07, { y: 0.56, z: -1.4, color: '#6fa35c' });
    crate(b, -0.28, -0.85, { y: 0.59, w: 0.52, h: 0.4, d: 0.5 }); sack(b, 0.33, -1.12, { y: 0.59, s: 0.72 }); b.box(0.56, 0.34, 0.3, { x: 0.3, y: 0.59, z: -0.72, color: '#7cbfe0', round: 0.08 }); b.box(0.58, 0.05, 0.31, { x: 0.3, y: 0.73, z: -0.72, color: '#4f8fb5' }); b.puff(0.17, { x: -0.28, y: 1.13, z: -0.85, color: '#f7a9bd' }); b.puff(0.05, { x: -0.28, y: 1.31, z: -0.85, color: '#fff3d8' }); b.torus(0.09, 0.025, { x: -0.48, y: 1.13, z: -0.85, color: '#f7a9bd', seg: 10 }); b.beam([-0.13, 1.1, -0.85], [0.03, 1.2, -0.85], 0.05, { color: '#f7a9bd' });
    c.add(k.mesh(TOWN())); this.bags = new THREE.Group(); this.bags.add(b.mesh(TOWN())); c.add(this.bags); G.world.out.add(c); this.x = FROM; this.z = Z; this.v = 0; this.roll = 0; this.t = 0; this.bob = 0; this.riders = []; this.path = null; this.want = 1.55; this._set(0); this.on = true; G.arrival = this;
  }
  /** Both bears on the seat. left/right as seen by the pony. */
  seat(a, b) { this.riders = [[a, 0.3], [b, -0.3]]; for (const [q] of this.riders) { q.stop(); q.loc = 'out'; q.keepAnim = true; q.play('sit'); } this._bears(); }
  /** Put the riders down again. */
  down() { for (const [q] of this.riders) { q.keepAnim = false; q.lift = 0; q.idle(); } this.riders = []; }
  /** Everything they own, in a little heap beside the door. It stays until somebody takes it in: unload().removeFromParent(). */
  unload() { const b = this.bags, x = 22.4, z = 28.2; b.children[0].position.set(0, -0.59, 0.95); b.position.set(x, this.G.world.height(x, z, 'out'), z); b.rotation.y = 0.5; this.G.world.out.add(b); return b; }
  get arrived() { return !this.path && this.x <= STOP + 0.01; }
  /** The storyteller has finished: do not dawdle. */
  hurry() { if (this.x > STOP + 9) { const d = this.x - STOP - 9; this.x -= d; this.pony.pos.x -= d; } this.want = 3.6; }
  _bears() { const c = this.cart, y = c.rotation.y, s = Math.sin(y), k = Math.cos(y); for (const [q, side] of this.riders) { q.pos.x = this.x + k * side - s * 0.14; q.pos.z = this.z - s * side - k * 0.14; q.heading = y; q.lift = 0.72 + this.bob; q.pos.y = c.position.y + 0.72; q.vel = 0; if (q.anim !== 'sit') { q.keepAnim = true; q.play('sit'); } } }
  _set(dt) {
    const G = this.G, a = this.pony, dx = a.pos.x - this.x, dz = a.pos.z - this.z, d = Math.hypot(dx, dz) || 1; this.x = a.pos.x - (dx / d) * HITCH; this.z = a.pos.z - (dz / d) * HITCH; const c = this.cart; this.bob = Math.abs(Math.sin(this.t * 3.1)) * 0.022 * Math.min(1, this.v); c.position.set(this.x, G.world.height(this.x, this.z, 'out') + this.bob, this.z); c.rotation.y = Math.atan2(dx, dz); this.roll += (this.v * dt) / 0.42; for (const w of c.userData.wheels) w.rotation.x = this.roll; this._bears();
  }
  /** Go home. Pudding knows the way, and waits politely if somebody is standing in front of her. */
  leave() { this.path = new THREE.CatmullRomCurve3(HOMEWARD.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); this.len = this.path.getLength(); this.d = 0; this.want = 2; this.v = 0; }
  tick(dt) {
    const G = this.G, a = this.pony; if (!this.on) return; this.t += dt; let want = this.want;
    if (this.path) {
      const hx = a.pos.x + Math.sin(a.heading) * 1.2, hz = a.pos.z + Math.cos(a.heading) * 1.2; let block = false; for (const q of [G.bears.bo, G.bears.ba]) if (q.loc === 'out' && Math.hypot(q.pos.x - hx, q.pos.z - hz) < 1.1) block = true; this.wait = block ? (this.wait || 0) + dt : 0; if (block && this.wait < 5) want = 0; else if (this.d > 26) want = 3.4;
      this.v += (want - this.v) * Math.min(1, dt * 2.6); this.d += this.v * dt; if (this.d >= this.len - 0.05 || G.world.loc !== 'out') return this.remove(); const p = this.path.getPointAt(this.d / this.len), t = this.path.getTangentAt(this.d / this.len); a.pos.x = p.x; a.pos.z = p.z; a.heading = dampAng(a.heading, Math.atan2(t.x, t.z), 8, dt);
    } else { const left = this.x - STOP; want = Math.min(want, left < 0.02 ? 0 : 0.25 + left * 0.9); this.v += (want - this.v) * Math.min(1, dt * 3); if (left < 0.02) { this.v = 0; a.pos.x -= left; } else a.pos.x -= Math.min(left, this.v * dt); }
    a.vel = this.v; a._moved = true; this._set(dt); if (this.v > 0.6 && (this.clop = (this.clop ?? 0) - this.v * dt) < 0) { this.clop = 0.62; const q = G.cam.taken || G.cam.pos, far = Math.hypot(q.x - a.pos.x, q.z - a.pos.z); G.audio.sfx('step_path', { vol: 0.42 * Math.max(0, 1 - far / 26), rate: 0.72 + Math.random() * 0.1 }); }
  }
  remove() { if (!this.on) return; this.on = false; this.down(); this.pony.remove(); this.cart.removeFromParent(); this.cart.traverse((o) => o.geometry?.dispose()); if (this.G.arrival === this) this.G.arrival = null; }
}
