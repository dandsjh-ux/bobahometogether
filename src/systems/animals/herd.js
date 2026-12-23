// The living side of farm animals: each one wanders, grazes, naps, follows a little, and goes home at dusk or in the wet.
// Cheap by design: straight steps on the shared walk grid, no solid bodies, nothing thinks when the player is far away.
import * as THREE from 'three';
import { Actor } from '../../core/actor.js';
import { clamp, dampAng, angDiff, hash01 } from '../../core/util.js';
import { HOME } from '../../world/layout.js';
import { pondDist, WATER } from '../../world/ground.js';
import { MAT, U } from '../../gfx/kit.js';
import { KINDS, HOMES, TEMPERS, lookOf, coatOf, moodOf } from './data.js';
import { WOOL } from './props.js';
const R = Math.random, POND = HOME.pond, EDGE = { x: POND.x - POND.rx * 1.18, z: POND.z + 0.6 }, INLET = { x: POND.x - POND.rx * 0.72, z: POND.z + 0.4 };
const _o = new THREE.Object3D(), _v = new THREE.Vector3(); let woolGeo = null;

/** Loose puffs over a sheep's own coat. They come off one by one under the shears and grow back. */
class Wool {
  constructor(actor, col) {
    this.col = col; this.a = actor; const n = 46; woolGeo ??= WOOL(); this.m = new THREE.InstancedMesh(woolGeo, MAT.indoor, n); this.m.castShadow = true; this.m.receiveShadow = true; this.on = new Uint8Array(n).fill(1); this.p = []; this.k = 1; const c = new THREE.Color(col), d = new THREE.Color();
    const B = actor.creature.woolBody || { y: 0.55, z: -0.02, rx: 0.27, ry: 0.25, rz: 0.4 };
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, ph = i * 2.39996, cy = 1 - t * 1.62, r = Math.sqrt(Math.max(0, 1 - cy * cy)); const nx = Math.cos(ph) * r, nz = Math.sin(ph) * r; this.p.push({ x: nx * B.rx, y: B.y + cy * B.ry, z: B.z + nz * B.rz, s: 0.92 + hash01('w', i) * 0.4, r: hash01('r', i) * 6 }); this.m.setColorAt(i, d.copy(c).multiplyScalar(0.94 + hash01('c', i) * 0.09)); }
    this.host = actor.creature.woolHost || actor.root; this.host.add(this.m); this.m.frustumCulled = false; this.write();
  }
  grow(k) { this.k = k; this.on.fill(k > 0.02 ? 1 : 0); this.write(); this.m.visible = k > 0.02; }
  write() { this.p.forEach((q, i) => { _o.position.set(q.x, q.y, q.z); _o.rotation.set(q.r, q.r * 1.7, 0); _o.scale.setScalar(this.on[i] ? q.s * (0.45 + 0.55 * this.k) : 0.0001); _o.updateMatrix(); this.m.setMatrixAt(i, _o.matrix); }); this.m.instanceMatrix.needsUpdate = true; }
  gone() { let n = 0; for (const o of this.on) if (!o) n++; return n / this.on.length; }
  /** Clip the puffs near a screen point; gives their world places. */
  clip(G, p, px) { const out = []; this.host.updateMatrixWorld(); for (let i = 0; i < this.p.length; i++) { if (!this.on[i]) continue; const q = this.p[i]; _v.set(q.x, q.y, q.z).applyMatrix4(this.host.matrixWorld); const s = G.input.screen(_v.x, _v.y, _v.z); if (Math.hypot(s.x - p.x, s.y - p.y) < px && out.length < 3) { this.on[i] = 0; out.push({ x: _v.x, y: _v.y, z: _v.z }); } } if (out.length) this.write(); return out; }
  clipAll() { this.on.fill(0); this.write(); this.m.visible = false; this.k = 0; }
  remove() { this.m.removeFromParent(); this.m.dispose(); }
}

export class Beast {
  constructor(sys, rec) {
    this.sys = sys; this.G = sys.G; this.rec = rec; this.K = KINDS[rec.kind]; this.home = HOMES[this.K.home]; this.homeId = this.K.home; this.T = TEMPERS[rec.temper] || TEMPERS.cuddly; this.actor = null; this.st = 'in'; this.t = 0; this.held = null; this.n = hash01('b', rec.id); this.voiceT = 4 + R() * 14; this.fur = null;
  }
  /** Build the body. Called only when the player is near enough to see it. */
  make() {
    if (this.actor) return; const G = this.G, rec = this.rec, K = this.K; const a = (this.actor = new Actor(G, { id: 'an' + rec.id, name: rec.name, kind: rec.kind, look: lookOf(rec.kind, rec.coat), voice: 1.5, colour: '#8a6239', x: this.home.door.x, z: this.home.door.z, face: 0, loc: 'out', speed: K.speed, radius: 0.2, creatureOpts: { farm: true, seed: rec.id } }));
    a.animal = rec.id; a.hidden = true; if (rec.kind === 'sheep') { this.wool = new Wool(a, coatOf('sheep', rec.coat).main); this.woolly(); }
    G.world.addSpot({ id: 'an_' + rec.id, actor: a, r: 1.15 + K.size.r, h: K.size.h * 0.7, icon: 'em_heart', label: () => (rec.kind === 'pony' ? `Say hi to ${rec.name}` : `Pet ${rec.name}`), when: () => (this.st !== 'in' || this.held === 'wait') && (!this.held || this.held === 'wait') && !G.animals.riding, priority: -0.15, act: () => (rec.kind === 'pony' ? this.sys.ride.greet(this) : this.sys.care(this)) }); this.settle(); if (rec.kind === 'pony') this.sys.ride.dress();
  }
  woolly() { if (!this.wool) return; const r = this.rec; this.wool.grow(r.goods.length ? 1 : clamp((r.since || 0) / this.K.every, 0, 0.8)); }
  /** Put it where it ought to be at this time of day, without walking there. */
  settle() {
    const a = this.actor; if (!a || this.held) return; a.stop(); a.ghost = false; a.lift = 0;
    if (!this.sys.wantOut(this)) { this.st = 'in'; a.hidden = true; a.place(this.home.door.x, this.home.door.z, 0); return; }
    if (this.swims()) { const t = this.spotInPond(); this.st = 'swim'; a.ghost = true; a.hidden = false; a.place(t.x, t.z, R() * 6); this.float(); this.tx = t.x; this.tz = t.z; return; }
    const p = this.spotInYard(); a.hidden = false; a.place(p.x, p.z, R() * 6); this.think();
  }
  remove() { if (!this.actor) return; this.G.world.removeSpot('an_' + this.rec.id); this.wool?.remove(); this.wool = null; this.actor.remove(); this.actor = null; }
  hold(why) { this.held = why; this.actor?.stop(); } release(next) { this.held = null; if (!this.actor) return; if (this.st === 'in') this.st = 'stand'; this.go(next || 'stand', 1.2); }
  swims() { return this.rec.kind === 'duck' && this.sys.pondOK(); }
  spotInPond() { for (let i = 0; i < 12; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 0.74, x = POND.x + Math.cos(a) * POND.rx * r, z = POND.z + Math.sin(a) * POND.rz * r; if (Math.abs(x - HOME.dock.x) > 1.6 || z < POND.z + 1.4) return { x, z }; } return { x: POND.x, z: POND.z }; }
  spotInYard() { const y = this.home.yard, g = this.G.world.grid; for (let i = 0; i < 14; i++) { const x = y.x + (R() - 0.5) * (y.w - 0.8), z = y.z + (R() - 0.5) * (y.d - 0.6); if (g.isFree(x, z) && g.isFree(x + 0.4, z) && g.isFree(x - 0.4, z)) return { x, z }; } return g.nearestFree(y.x, y.z, 6) || { x: y.x, z: y.z }; }
  go(st, t) { this.st = st; this.t = t ?? 3; const a = this.actor; if (!a) return; if (['stand', 'walk', 'follow', 'home', 'topond'].includes(st)) a.idle(); }
  /** Choose the next thing to do. */
  think() {
    const a = this.actor, w = this.T.w, P = this.G.player, mood = moodOf(this.rec), near = P.loc === 'out' && a.distTo(P) < 7, bed = this.G.time.hour > 17;
    if (this.rec.sulk) { a.play('sit'); a.creature.face?.('sad'); this.st = 'sulk'; this.t = 6 + R() * 6; return; }
    const W = [['walk', 3 * w.wander], ['eat', 4 * w.eat], ['nap', (bed ? 2 : 0.8) * w.nap], ['stand', 1.4], ['play', (mood >= 3 ? 1.1 : 0.2) * w.play], ['follow', near && mood >= 3 ? 1.8 * w.follow : 0]]; let q = R() * W.reduce((s, x) => s + x[1], 0), pick = 'stand'; for (const [id, v] of W) { if ((q -= v) <= 0) { pick = id; break; } }
    a.creature.face?.(mood >= 3 ? 'happy' : 'neutral');
    if (pick === 'walk') { const p = this.spotInYard(); this.tx = p.x; this.tz = p.z; this.go('walk', 12); this.sp = this.K.speed * (0.7 + R() * 0.5); }
    else if (pick === 'eat') { this.go('eat', 3 + R() * 5); a.play('eat'); } else if (pick === 'nap') { this.go('nap', 9 + R() * 14); a.play('sleep'); if (near) a.emote('sleep'); }
    else if (pick === 'play') { this.go('play', 1.6 + R()); a.play('happy'); if (near && R() < 0.4) a.emote('note'); } else if (pick === 'follow') { this.go('follow', 7 + R() * 7); if (R() < 0.35) a.emote('heart'); } else this.go('stand', 1.5 + R() * 3);
  }
  /** One step towards a point, turning at a natural pace. True when there. */
  step(x, z, sp, dt, stop = 0.25) {
    const a = this.actor, dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz); if (d < stop) { a.vel = 0; return true; } const want = Math.atan2(dx, dz), off = Math.abs(angDiff(a.heading, want)); a.heading = dampAng(a.heading, want, this.K.size.r > 0.4 ? 4.5 : 8, dt); const k = off > 1.2 ? 0.15 : off > 0.6 ? 0.55 : 1, s = Math.min(sp * k, d / dt);
    const bx = a.pos.x, bz = a.pos.z; if (a.ghost) { a.pos.x += Math.sin(a.heading) * s * dt; a.pos.z += Math.cos(a.heading) * s * dt; } else a.grid.move(a.pos, Math.sin(a.heading) * s * dt, Math.cos(a.heading) * s * dt, 0.16); const m = Math.hypot(a.pos.x - bx, a.pos.z - bz) / dt; a.vel = m; a._moved = true; this.stuck = m < s * 0.2 && off < 0.6 ? (this.stuck || 0) + dt : 0; return this.stuck > 0.7;
  }
  float() { const a = this.actor; a.lift = WATER.pond - 0.09 - this.G.world.height(a.pos.x, a.pos.z, 'out') + Math.sin(U.uTime.value * 1.7 + this.n * 9) * 0.015; }
  update(dt) {
    const a = this.actor, G = this.G; if (!a || this.held) return; const P = G.player, out = this.sys.wantOut(this); this.t -= dt; const inPond = this.st === 'swim' || this.st === 'leave';
    if (!out && !['in', 'home', 'leave'].includes(this.st)) { if (this.st === 'swim') { this.st = 'leave'; this.t = 25; } else { this.go('home', 40 + this.n * 2); this.wait = this.n * 2.5; a.emote(G.time.dark > 0.3 ? 'sleep' : 'sweat', 1.2); } }
    if (out && this.st === 'in') { this.wait = (this.wait ?? this.n * 5) - dt; if (this.wait > 0) return; this.wait = undefined; a.hidden = false; a.place(this.home.door.x, this.home.door.z, 0); if (R() < 0.6) this.sys.call(this, 0.6); const p = this.spotInYard(); this.tx = p.x; this.tz = p.z; this.go('walk', 12); this.sp = this.K.speed * 1.2; return; }
    // give way to a bear walking through
    const px = P.pos.x - a.pos.x, pz = P.pos.z - a.pos.z, pd = Math.hypot(px, pz), room = 0.42 + this.K.size.r * 0.8; if (!inPond && this.st !== 'in' && P.loc === 'out' && pd < room && P.vel > 0.5) { const k = (room - pd) * 6 * dt / (pd || 0.1); a.grid.move(a.pos, -px * k - pz * k * 0.6, -pz * k + px * k * 0.6, 0.12); if (this.st === 'nap' || this.st === 'eat') { this.go('stand', 1); a.emote('surprise', 0.9); } }
    switch (this.st) {
      case 'in': return;
      case 'walk': if (this.step(this.tx, this.tz, this.sp || this.K.speed, dt) || this.t <= 0) this.go('stand', 0.6 + R() * 1.6); break;
      case 'follow': { if (pd > 9 || !this.inYard(P.pos, 1.5)) { this.go('stand', 1); break; } if (pd > 1.5 + this.K.size.r) this.step(P.pos.x, P.pos.z, this.K.speed * 1.5, dt, 1.3 + this.K.size.r); else a.heading = dampAng(a.heading, Math.atan2(px, pz), 4, dt); if (this.t <= 0) this.think(); break; }
      case 'home': { if ((this.wait -= dt) > 0) break; if (a.path) break; const d = this.home.door, dd = Math.hypot(a.pos.x - d.x, a.pos.z - d.z); if (dd < 0.5 || this.t <= 0) { this.st = 'in'; a.hidden = true; a.stop(); a.place(d.x, d.z, 0); this.wait = undefined; break; } if (dd > 9) { a.walkTo(d.x, d.z, { speed: this.K.speed * 1.8, near: 0.3 }).then((ok) => { if (!ok && this.st === 'home' && !this.held) { this.t = Math.min(this.t, 3); } }); break; } if (this.step(d.x, d.z, this.K.speed * 1.6, dt, 0.35) && this.stuck > 0.7) { a.walkTo(d.x, d.z, { speed: this.K.speed * 1.6, near: 0.3 }); this.stuck = 0; } break; }
      case 'topond': if (!a.path) { a.ghost = true; this.st = 'enter'; this.t = 8; } break;
      case 'enter': if (this.step(INLET.x, INLET.z, 0.8, dt, 0.5) || this.t <= 0) { this.st = 'swim'; G.audio.sfx('plop', { vol: this.sys.vol(a) }); } if (pondDist(a.pos.x, a.pos.z) < 1.02) this.sink(dt); break;
      case 'swim': this.swim(dt); break;
      case 'leave': if (pondDist(a.pos.x, a.pos.z) < 1.02) this.sink(dt); else a.lift = 0; if (this.step(EDGE.x, EDGE.z, 0.9, dt, 0.4) || this.t <= 0) { a.ghost = false; a.lift = 0; const f = G.world.grid.nearestFree(EDGE.x, EDGE.z, 4) || EDGE; a.pos.x = f.x; a.pos.z = f.z; this.go(this.sys.wantOut(this) ? 'stand' : 'home', 60); this.wait = 0; } break;
      default: if (this.t <= 0) { if (this.st === 'sulk' && this.rec.sulk) { this.t = 6 + R() * 8; if (a.distTo(P) < 6) a.emote('sad'); break; } if (this.swims()) this.toPond(); else this.think(); }
    }
    // little noises, quieter further off
    this.voiceT -= dt; if (this.voiceT < 0) { this.voiceT = 9 + R() * 26; if (this.st !== 'nap' && this.st !== 'in' && pd < 16) { this.sys.call(this, 1); if (pd < 4.5 && R() < 0.4 && !G.ui.busy) a.say(this.K.say[Math.floor(R() * this.K.say.length)], { voice: false, dur: 1.6, name: this.rec.name }); } }
  }
  inYard(p, m = 0) { const y = this.home.yard; return Math.abs(p.x - y.x) < y.w / 2 + m && Math.abs(p.z - y.z) < y.d / 2 + m; }
  toPond() { const a = this.actor; this.go('topond', 60); a.stop(); const e = this.G.world.grid.nearestFree(EDGE.x, EDGE.z, 4) || EDGE; a.walkTo(e.x + this.n * 0.4, e.z, { speed: 1.5 + this.n * 0.3, near: 0.4 }).then((ok) => { if (!ok && this.st === 'topond' && !this.held) this.think(); }); }
  sink(dt) { const a = this.actor, w = WATER.pond - 0.09, g = this.G.world.height(a.pos.x, a.pos.z, 'out'); a.lift = Math.max(0, w - g); }
  swim(dt) { const a = this.actor; if (!this.sys.pondOK()) { this.st = 'leave'; this.t = 25; return; } this.float(); if ((this.rest = (this.rest || 0) - dt) > 0) { a.vel = 0; if (R() < dt * 0.12) { a.play('eat', { dur: 1.4 }); this.G.audio.sfx('plop', { vol: this.sys.vol(a) * 0.6, rate: 1.4 }); } return; } if (this.step(this.tx ?? POND.x, this.tz ?? POND.z, 0.75, dt, 0.4)) { const t = this.spotInPond(); this.tx = t.x; this.tz = t.z; this.rest = R() * 5; } a.vel = Math.min(a.vel, 0.35); }
}
/** Friends keep a little space from each other. */
export function spread(list, dt) {
  for (let i = 0; i < list.length; i++) { const A = list[i], a = A.actor; if (!a || a.hidden || A.held) continue; for (let j = i + 1; j < list.length; j++) { const B = list[j], b = B.actor; if (!b || b.hidden || B.held) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz) || 0.01, r = (A.K.size.r + B.K.size.r) * 1.05; if (d >= r) continue; const k = ((r - d) / d) * Math.min(1, dt * 3) * 0.5; shift(a, -dx * k, -dz * k); shift(b, dx * k, dz * k); } }
}
function shift(a, x, z) { if (a.ghost) { a.pos.x += x; a.pos.z += z; } else a.grid.move(a.pos, x, z, 0.12); }
