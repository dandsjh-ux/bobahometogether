// Owns places: the outdoors and any indoor locations, their walk grids, and everything you can use with the big button.
import * as THREE from 'three';
import { Grid } from '../core/grid.js';
import { BOUNDS, ZONES, HOME, zoneAt } from './layout.js';
import { height as groundHeight, pondDist, brookDist } from './ground.js';
export class World {
  constructor(G) {
    this.G = G; this.loc = 'out'; this.out = new THREE.Group(); this.out.name = 'outdoors'; G.scene.add(this.out);
    this.grid = new Grid(BOUNDS.x0, BOUNDS.z0, BOUNDS.w, BOUNDS.d, 0.5); this.locs = { out: { group: this.out, grid: this.grid, height: groundHeight, y: 0, camera: null } };
    this.spots = new Map(); this.current = null; const g = this.grid;
    for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { const x = g.x0 + (i + 0.5) * g.cell, z = g.z0 + (j + 0.5) * g.cell; let b = !zoneAt(x, z); if (!b && pondDist(x, z) < 1) b = true; if (!b && x < -40 && brookDist(x, z) < 1.4) b = true; if (!b && z > 99.5) b = true; if (b) g.n[j * g.nx + i] = 1; }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.26, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff7e8, transparent: true, depthWrite: false })); ring.renderOrder = 5; ring.visible = false; G.scene.add(ring); this.mark = ring;
  }
  /** Carve a walkable strip through blocked ground, e.g. a bridge or dock: centre x,z size w,d. */
  open(x, z, w, d) { const g = this.grid; for (let j = g.iz(z - d / 2); j <= g.iz(z + d / 2 - 0.01); j++) for (let i = g.ix(x - w / 2); i <= g.ix(x + w / 2 - 0.01); i++) if (g.inside(i, j)) g.n[j * g.nx + i] = 0; }
  close(x, z, w, d) { const g = this.grid; for (let j = g.iz(z - d / 2); j <= g.iz(z + d / 2 - 0.01); j++) for (let i = g.ix(x - w / 2); i <= g.ix(x + w / 2 - 0.01); i++) if (g.inside(i, j) && !g.n[j * g.nx + i]) g.n[j * g.nx + i] = 1; }
  gridOf(loc) { return (this.locs[loc] || this.locs.out).grid; }
  /** Raised floors (dock, bridge): fn(x,z) → height or null. */
  addFloor(fn) { (this.floors ??= []).push(fn); }
  height(x, z, loc = this.loc) { if (loc === 'out' && this.floors) for (const f of this.floors) { const h = f(x, z); if (h !== null && h !== undefined) return h; } const l = this.locs[loc] || this.locs.out; return l.height ? l.height(x, z) : l.y; }
  /** What is underfoot in any place: outdoors the land knows, elsewhere the place may say. */
  surface(x, z, loc = this.loc) { return loc === 'out' ? this.G.land?.surface?.(x, z) || 'grass' : this.locs[loc]?.surface?.(x, z) || 'wood'; }
  baseY() { return this.locs[this.loc].y || 0; }
  /** Indoor place: {group, grid, height?(x,z), y, camera:{min,max,dist,pitch,pmin,pmax,yaw:[a,b]}, onEnter?, onExit?} */
  addLocation(id, l) { this.locs[id] = l; if (l.group) { l.group.visible = id === this.loc; if (!l.group.parent) this.G.scene.add(l.group); } }
  /** Fade and go somewhere. The partner comes too when walking together. */
  async enter(id, x, z, face = 0, { fade = true, withPartner } = {}) {
    const G = this.G, go = () => { const was = this.loc; this.locs[was].onExit?.(); this.loc = id; for (const [k, l] of Object.entries(this.locs)) if (l.group) l.group.visible = k === id; G.player.place(x, z, face, id); if (withPartner ?? G.companion?.with) { const q = this.gridOf(id).nearestFree(x - Math.sin(face) * 1.1 + 0.4, z - Math.cos(face) * 1.1, 4) || { x, z }; G.partner.place(q.x, q.z, face, id); } G.cam.limits(this.locs[id].camera || null); this.locs[id].onEnter?.(); G.cam.snap(); this.pick(); G.bus.emit('loc', id, was); };
    if (fade) await G.ui.fade(go); else go();
  }
  /** Something to use. s: {id, x, z, loc='out', r=1.5, h (label height), icon, label, when(), act(G), priority, actor (follows them), stand:{x,z,face}} label/icon may be functions. */
  addSpot(s) { this.spots.set(s.id, { loc: 'out', r: 1.5, priority: 0, ...s }); return s.id; }
  removeSpot(id) { this.spots.delete(id); if (this.current?.id === id) this.current = null; }
  spotPos(s) { if (s.actor) return s.actor.pos; return { x: s.x, y: s.y ?? this.height(s.x, s.z, s.loc), z: s.z }; }
  live(s) { return (s.actor ? s.actor.loc === this.loc && !s.actor.hidden : s.loc === this.loc) && (!s.when || s.when()); }
  *spotsHere() { for (const s of this.spots.values()) { const p = this.spotPos(s); if (Math.abs(p.x - this.G.player.pos.x) < 26 && Math.abs(p.z - this.G.player.pos.z) < 26 && this.live(s)) yield s; } }
  pick() {
    const P = this.G.player, fx = Math.sin(P.heading), fz = Math.cos(P.heading); let best = null, bs = 1e9;
    for (const s of this.spots.values()) { const p = this.spotPos(s), dx = p.x - P.pos.x, dz = p.z - P.pos.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const d = Math.hypot(dx, dz); if (d > s.r || !this.live(s)) continue; const front = d < 0.3 ? 1 : (dx * fx + dz * fz) / d; const score = d - front * 0.7 - s.priority; if (score < bs) { bs = score; best = s; } }
    this.current = best; const L = (q) => (typeof q === 'function' ? q() : q); this.G.ui.setAction(best && { icon: L(best.icon), label: L(best.label) });
  }
  tapMark(g) { this.mark.position.set(g.x, g.y + 0.04, g.z); this.mark.visible = true; this.mark.material.opacity = 1; this.G.sched.tween(0.6, (k) => { this.mark.scale.setScalar(0.6 + k); this.mark.material.opacity = 1 - k; if (k >= 1) this.mark.visible = false; }); }
  tick() { this.pick(); const P = this.G.player; if (this.loc === 'out') { const z = zoneAt(P.pos.x, P.pos.z); if (z && z.id !== this.zone) { const was = this.zone; this.zone = z.id; this.G.bus.emit('zone', z.id, was); if (was !== undefined && !z.id.endsWith('path') && z.id !== 'lane') this.G.ui.place(z.name); } } }
}
