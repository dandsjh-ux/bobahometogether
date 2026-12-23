// Follows from behind and above, 4 to 14 m away. Rooms can set their own limits; cutscenes can take over.
import * as THREE from 'three';
import { clamp, damp, dampAng, ease } from './util.js';
export class Cam {
  constructor(G) { this.G = G; this.yaw = 0; this.pitch = 0.72; this.dist = 9; this.want = { yaw: 0, pitch: 0.72, dist: 9 }; this.pos = new THREE.Vector3(24, 0, 30); this.fov = 42; this.occluders = []; this.taken = null; this.lim = { min: 4, max: 14, pmin: 0.3, pmax: 1.25 }; this.lift = 0.85; }
  zoom(d) { if (this.taken) { if (this.free) this.taken.dist = clamp(this.taken.dist + d, this.free.min, this.free.max); return; } this.want.dist = clamp(this.want.dist + d, this.lim.min, this.lim.max); }
  drag(dx, dy) { if (this.taken) { if (this.free) { this.taken.yaw -= dx * 0.0055; this.taken.pitch = clamp(this.taken.pitch + dy * 0.004, this.free.pmin, this.free.pmax); } return; } this.want.yaw -= dx * 0.0055; this.want.pitch = clamp(this.want.pitch + dy * 0.004, this.lim.pmin, this.lim.pmax); if (this.lim.yaw) this.want.yaw = clamp(this.want.yaw, this.lim.yaw[0], this.lim.yaw[1]); }
  /** Rooms pass {min,max,pmin,pmax,dist,yaw:[a,b],pitch}; null goes back to outdoors. */
  limits(l) { const d = { min: 4, max: 14, pmin: 0.3, pmax: 1.25, dist: 9, pitch: 0.72 }; this.lim = { ...d, ...(l || {}) }; this.want.dist = this.dist = this.lim.dist; this.want.pitch = this.pitch = this.lim.pitch; if (this.lim.yaw) this.want.yaw = this.yaw = (this.lim.yaw[0] + this.lim.yaw[1]) / 2; }
  /** Glide to look at a point. shot({x,y,z,yaw,pitch,dist}, seconds) → Promise. Holds until release(). */
  shot(s, dur = 1.6) {
    const a = this.taken || { x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: this.yaw, pitch: this.pitch, dist: this.dist }, b = { ...a, y: undefined, ...s }; b.y ??= this.G.world.height(b.x, b.z) + 0.8; const from = { ...a }; this.taken = { ...a };
    if (!dur || this.G.state.settings.calm) { this.taken = b; return this.G.sched.wait(0.05); }
    return this.G.sched.tween(dur, (k) => { for (const q of ['x', 'y', 'z', 'yaw', 'pitch', 'dist']) this.taken && (this.taken[q] = from[q] + (b[q] - from[q]) * k); }, ease.inOut);
  }
  release() { if (this.taken) { this.dist = this.taken.dist; this.pitch = this.taken.pitch; this.yaw = this.taken.yaw; this.pos.set(this.taken.x, this.taken.y, this.taken.z); this.taken = null; } }
  snap() { const p = this.G.player.pos; this.pos.set(p.x, p.y + this.lift, p.z); this.yaw = this.want.yaw; this.pitch = this.want.pitch; this.dist = this.want.dist; }
  /** Things that may hide the bear: {x,z,r,h, set(k)} where set(1) = solid, set(0) = faded. Add with cam.occluders.push. */
  _fade(dt) {
    const P = this.G.player.pos, C = this.G.camera.position; const dx = C.x - P.x, dz = C.z - P.z, L = Math.hypot(dx, dz) || 1;
    for (const o of this.occluders) {
      let hide = 0; const ox = o.x - P.x, oz = o.z - P.z; if (Math.abs(ox) < 22 && Math.abs(oz) < 22 && !this.taken) { const t = (ox * dx + oz * dz) / (L * L); if (t > 0.02 && t < 1.05) { const off = Math.abs(ox * dz - oz * dx) / L; const rayY = P.y + 0.8 + (C.y - P.y - 0.8) * Math.max(0, t - o.r / L); if (off < o.r + 0.3 && rayY < (o.h ?? 4)) hide = 1; } }
      const k = o.k ?? 1, n = damp(k, 1 - hide, 9, dt); if (Math.abs(n - k) > 0.002 || (n !== k && (o.k = 1 - hide, true))) { o.k = Math.abs(n - (1 - hide)) < 0.01 ? 1 - hide : n; o.set(o.k); }
    }
  }
  tick(dt) {
    const G = this.G, c = G.camera; let x, y, z, yaw, pitch, dist;
    if (this.taken) ({ x, y, z, yaw, pitch, dist } = this.taken);
    else {
      const p = G.player.pos, m = this.focus; const tx = m ? (p.x + m.x) / 2 : p.x, tz = m ? (p.z + m.z) / 2 : p.z;
      this.pos.x = damp(this.pos.x, tx, 7, dt); this.pos.z = damp(this.pos.z, tz, 7, dt); this.pos.y = damp(this.pos.y, p.y + this.lift, 6, dt);
      this.yaw = dampAng(this.yaw, this.want.yaw, 12, dt); this.pitch = damp(this.pitch, this.want.pitch, 12, dt); this.dist = damp(this.dist, this.want.dist, 7, dt);
      x = this.pos.x; y = this.pos.y; z = this.pos.z; yaw = this.yaw; pitch = this.pitch; dist = this.dist;
    }
    const h = Math.cos(pitch) * dist; c.position.set(x + Math.sin(yaw) * h, y + Math.sin(pitch) * dist, z + Math.cos(yaw) * h);
    if (!this.taken && G.world.loc === 'out') { const g = G.world.height(c.position.x, c.position.z) + 0.6; if (c.position.y < g) c.position.y = g; }
    c.lookAt(x, y, z); if (c.fov !== this.fov) { c.fov = this.fov; c.updateProjectionMatrix(); } this._fade(dt);
  }
}
