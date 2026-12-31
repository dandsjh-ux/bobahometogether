// Anyone who walks: the two bears, neighbours, animals. Wraps a creature model with position, paths and speech.
import * as THREE from 'three';
import { clamp, dampAng, angDiff } from './util.js';
export class Actor {
  /** opts: {id, name, kind, look, voice, colour, x, z, face, loc, speed, radius} */
  constructor(G, opts) {
    this.G = G; Object.assign(this, { id: '', name: '', voice: 1, colour: null, loc: 'out', speed: 4, radius: 0.32, heading: opts.face ?? 0, solid: false }, opts);
    this.creature = G.makeCreature(opts.kind, opts.look, opts.creatureOpts); this.root = this.creature.root; this.pos = this.root.position; this.pos.set(opts.x ?? 0, 0, opts.z ?? 0);
    this.vel = 0; this.path = null; this.busy = null; this.hidden = false; G.scene.add(this.root); G.actors.add(this); this.want = null; this.settle();
  }
  get visible() { return this.root.visible; }
  headTop(v) { return this.creature.headTop(v); }
  settle() { this.pos.y = (this.G.world?.height(this.pos.x, this.pos.z, this.loc) ?? 0) + (this.lift || 0); this.root.rotation.y = this.heading; }
  place(x, z, face, loc) { if (this.remote) return this; this.pos.x = x; this.pos.z = z; if (face !== undefined) this.heading = face; if (loc) this.loc = loc; this.stop(); this.settle(); return this; }
  get grid() { return this.G.world.gridOf(this.loc); }
  /** Direct steering, metres per second. */
  steer(dx, dz, dt) { if (this.remote) return; const s = Math.hypot(dx, dz); if (s < 0.01) { this.vel = 0; return; } this.heading = dampAng(this.heading, Math.atan2(dx, dz), 14, dt); const ok = this.grid.move(this.pos, dx * dt, dz * dt, this.radius) || this.grid.slip?.(this.pos, dx * dt, dz * dt, this.radius); this.vel = ok ? s : 0; this._moved = true; }
  /** Walk there round obstacles. Promise → true if arrived, false if interrupted or no way. */
  walkTo(x, z, { near = 0.12, speed, face, max } = {}) {
    if (this.remote) return Promise.resolve(true); this.stop(); const p = this.grid.path(this.pos.x, this.pos.z, x, z, max); if (!p) return Promise.resolve(false);
    return new Promise((res) => { this.path = { pts: p, i: 0, near, speed: speed ?? this.speed, res, face, stuck: 0 }; });
  }
  stop() { const p = this.path; this.path = null; if (p) p.res(false); }
  get walking() { return !!this.path; }
  /** Turn to look at a point (or actor). */
  async faceTo(t, dur = 0.25, z) { if (this.remote) return; if (typeof t === 'number') { t = { x: t, z: dur }; dur = z ?? 0.25; } const q = t.pos || t, a = Math.atan2(q.x - this.pos.x, q.z - this.pos.z), from = this.heading, d = angDiff(from, a); await this.G.sched.tween(dur, (k) => { this.heading = from + d * k; }); }
  /** Play an animation. With dur, resolves after it and returns to idle. loop:false plays once and resolves at its end. */
  play(name, { dur, loop = true, speed = 1, hold = false } = {}) {
    if (this.remote) return this.G.sched.wait(loop && !dur ? 0 : dur ?? 1); this.an = [((this.an?.[0] || 0) + 1) % 1e6, name, loop && !(!dur && !loop) ? 1 : 0, speed, hold ? 1 : 0];
    this.anim = name; const len = this.creature.play(name, { loop: loop && !(!dur && !loop), speed, hold }); if (loop && !dur) return Promise.resolve();
    const tok = (this._tok = {}); return this.G.sched.wait(dur ?? len ?? 1).then(() => { if (this._tok === tok && !hold) { this.an = [this.an[0] + 1, null]; this.anim = null; this.creature.play('idle', { loop: true }); } });
  }
  idle() { if (this.remote) return; if (this.anim || this.an?.[1]) this.an = [((this.an?.[0] || 0) + 1) % 1e6, null]; this._tok = null; this.anim = null; this.creature.play('idle', { loop: true }); }
  say(text, o = {}) { return this.G.ui.bubble(this, text, { name: this.bear ? undefined : this.name, colour: this.colour, ...o }); }
  talk(lines, o = {}) { return this.G.ui.talk(this, lines, o); }
  emote(id, dur) { return this.G.ui.emote(this, id, dur); }
  distTo(o) { const p = o.pos || o; return Math.hypot(p.x - this.pos.x, p.z - this.pos.z); }
  /** This bear is moved by the other player's device. n: the newest message about it (see together/duo.js). */
  _follow(dt) {
    const n = this.net; if (!n) return; n.age = (n.age || 0) + dt; if (n.l !== this.loc) { this.loc = n.l; this.pos.x = n.x; this.pos.z = n.z; this.pos.y = this.G.world.height(n.x, n.z, n.l) + (n.f || 0); }
    const a = Math.min(n.age, 0.3), v = n.v || 0, tx = n.x + Math.sin(n.h) * v * a, tz = n.z + Math.cos(n.h) * v * a, dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz), k = d > 5 ? 1 : 1 - Math.exp(-dt * 9);
    this.pos.x += dx * k; this.pos.z += dz * k; this.heading = dampAng(this.heading, n.h, 12, dt); this.vel += ((n.age > 0.8 ? 0 : v) - this.vel) * Math.min(1, dt * 14); if (this.vel < 0.05) this.vel = 0; this._moved = true;
    this.lift = n.f || 0; if (n.w !== undefined || this.spin) { const w = n.w || 0; this.spin = w ? (this.spin || 0) + (w - (this.spin || 0)) * Math.min(1, dt * 12) : 0; } this.hidden = !!n.q; this.keepAnim = !!n.k; const an = n.a; if (an && an[0] !== this._an) { this._an = an[0]; this.anim = an[1]; this._tok = null; this.creature.play(an[1] || 'idle', an[1] ? { loop: !!an[2], speed: an[3] || 1, hold: !!an[4] } : { loop: true }); }
  }
  tick(dt) {
    if (this.remote) this._follow(dt);
    const show = !this.hidden && this.loc === this.G.world.loc; this.root.visible = show;
    if (this.path) {
      const P = this.path, t = P.pts[P.i], dx = t.x - this.pos.x, dz = t.z - this.pos.z, d = Math.hypot(dx, dz), last = P.i === P.pts.length - 1;
      if (d < (last ? P.near : 0.2)) { if (last) { this.path = null; this.vel = 0; if (P.face !== undefined) this.heading = P.face; P.res(true); } else P.i++; }
      else {
        const s = Math.min(P.speed, d / Math.max(dt, 1e-3)), nx = dx / d, nz = dz / d; this.heading = dampAng(this.heading, Math.atan2(dx, dz), 12, dt);
        if (this.ghost) { this.pos.x += nx * s * dt; this.pos.z += nz * s * dt; this.vel = s; }
        else { const bx = this.pos.x, bz = this.pos.z; this.grid.move(this.pos, nx * s * dt, nz * s * dt, 0.18); const m = Math.hypot(this.pos.x - bx, this.pos.z - bz); this.vel = m / Math.max(dt, 1e-3); P.stuck = m < s * dt * 0.15 ? P.stuck + dt : 0; if (P.stuck > 0.8) { P.tries = (P.tries || 0) + 1; if (P.tries > 3) { this.path = null; this.vel = 0; P.res(d < 1.2); } else { const e = P.pts[P.pts.length - 1], np = this.grid.path(this.pos.x, this.pos.z, e.x, e.z); P.stuck = 0; if (np) { P.pts = np; P.i = 0; } } } }
      }
    } else if (!this._moved) this.vel = 0;
    this._moved = false; const y = this.G.world.height(this.pos.x, this.pos.z, this.loc) + (this.lift || 0); this.pos.y += (y - this.pos.y) * Math.min(1, dt * 14); this.root.rotation.y = this.heading + (this.spin || 0);
    if (show) { if (this.vel > 0.1 && this.anim && !this.keepAnim && !this.remote) { this._tok = null; this.an = [this.an[0] + 1, null]; this.anim = null; this.creature.play('idle', { loop: true }); } this.creature.setMove(this.vel); const c = this.G.camera.position; this.creature.update(dt, { camDist: Math.hypot(c.x - this.pos.x, c.y - this.pos.y, c.z - this.pos.z) }); }
  }
  remove() { this.stop(); this.G.actors.delete(this); this.root.removeFromParent(); this.creature.dispose?.(); }
}
