// Inside the cottage: one doll's-house room at a time, its furniture, doors, lamps and seats.
// Saved as state.house.rooms[id] = {style, kind, items:[{n, i: piece, c: colour, x, z, y, a, w: wall, u: along it, on: n of the piece below, off: lamp out, k: came with a room kind}]}
import * as THREE from 'three';
import { Grid } from '../core/grid.js';
import { addCSS } from '../core/util.js';
import { FURN, KITS, KINDS, PAGES, CHOOSE } from '../data/furniture.js';
import { COTTAGE } from '../world/layout.js';
import { TOWN } from '../world/buildings/shape.js';
import { ROOMS, H, RY, shell, wallAt, wallLen, localU } from './rooms.js';
import { furniture } from './models.js';
import { View } from './paper.js';
import { registerUses } from './uses.js';
import { Decorate } from './decorate.js';
const PI = Math.PI, models = new Map(), pics = new Map();
export const locOf = (id) => 'h_' + id;
/** Shared geometry for a piece in a colour. */
export function modelOf(i, c = 0) { const k = i + ':' + c; if (!models.has(k)) models.set(k, furniture(i, c).mesh(TOWN())); const m = models.get(k).clone(); m.castShadow = m.receiveShadow = true; return m; }
export const turned = (x, z, a) => ({ x: x * Math.cos(a) + z * Math.sin(a), z: -x * Math.sin(a) + z * Math.cos(a) });
/** Do two turned rectangles {x,z,w,d,a} overlap by more than a whisker? */
export function overlap(p, q, slack = 0.05) {
  const ax = (r) => [turned(1, 0, r.a || 0), turned(0, 1, r.a || 0)], P = ax(p), Q = ax(q), dx = q.x - p.x, dz = q.z - p.z;
  for (const v of [...P, ...Q]) { const half = (r, A) => (Math.abs(A[0].x * v.x + A[0].z * v.z) * r.w + Math.abs(A[1].x * v.x + A[1].z * v.z) * r.d) / 2; if (Math.abs(dx * v.x + dz * v.z) >= half(p, P) + half(q, Q) - slack) return false; } return true;
}
const flat = (f) => f.layer === 'rug' || f.path || f.walk;
export const boxOf = (it) => { const f = FURN[it.i]; return { x: it.x, z: it.z, w: f.w, d: f.d, a: it.a }; };

export default {
  id: 'house', FURN,
  defaults: () => ({ rooms: {}, store: {}, own: {}, best: 0, nid: 1, weekly: 0 }),
  init(G) {
    G.house = this; this.G = G; this.s = G.state.house; this.R = {}; this.view = new View(); this.t = 0; this.decor = new Decorate(G, this);
    addCSS('.pic img,.big img{width:100%;height:100%;object-fit:contain;display:block}');
    this.lights = [0, 1, 2, 3].map(() => { const l = new THREE.PointLight(0xffc27a, 0, 4, 1.4); l.visible = false; G.scene.add(l); return l; }); registerUses(G, this);
    for (const id in ROOMS) if (this.open(id)) this.addRoom(id); this._garden();
    G.world.addSpot({ id: 'cottage_in', x: COTTAGE.door.x, z: COTTAGE.door.z, r: 1.7, h: 1.3, priority: 0.4, icon: 'door', label: 'Go in', act: () => this.go('main', 'out') });
    G.bus.on('built', (id) => { if (ROOMS[id]) { this.addRoom(id); if (id === 'stairs') this.addRoom('landing'); for (const r in this.R) if (r !== 'out') this._shell(r); this.score(); } });
    G.bus.on('loc', (loc) => { const on = loc.startsWith('h_'); for (const l of this.lights) l.visible = on; G.light?.setIndoor?.(on); if (on) this._lamps(); });
    if (!this.s.best) this.s.best = this.cosiness();
  },
  start(G) { G.ui.addTab('decor', 'sofa', 'Decorate', () => this.placeMode(true)); },
  open(id) { const B = this.G.builder; return id === 'main' || !!this.G.state.flags.all || !!B?.has?.(id === 'landing' ? 'stairs' : id); },
  // ------------------------------------------------------------ rooms
  addRoom(id) {
    if (this.R[id]) return; const G = this.G, d = ROOMS[id], R = (this.R[id] = { id, ...d, group: new THREE.Group(), grid: new Grid(-d.w / 2, -d.d / 2, d.w, d.d, 0.25), meshes: new Map(), hang: { n: [], e: [], s: [], w: [] } });
    R.group.name = locOf(id); const fresh = !this.s.rooms[id]; R.s = this.s.rooms[id] ??= { style: { ...KITS[id].style }, kind: CHOOSE.includes(id) ? 'open' : null, items: [] };
    if (R.steps) R.grid.block('steps', { x: R.steps.x, z: R.steps.z - 0.16, w: 1.3, d: 2.9 }); if (R.hatch?.down) R.grid.block('hatch', { x: R.hatch.x, z: R.hatch.z, w: 1.35, d: 1.35 });
    this._shell(id); if (fresh) this.kit(R, KITS[id].items); else R.s.items = R.s.items.filter((it) => FURN[it.i]); for (const it of R.s.items) this.show(R, it);
    G.world.addLocation(locOf(id), { group: R.group, grid: R.grid, y: 0, camera: { min: 4, max: 12, dist: 8.2, pitch: 0.78, pmin: 0.4, pmax: 1.35 }, onEnter: () => { this.view.paint(G); if (!this._told?.[id] && id !== 'main') { (this._told ??= {})[id] = 1; } G.ui.place(this.nameOf(id)); } });
  },
  nameOf(id) { const k = this.s.rooms[id]?.kind; return k && k !== 'open' ? KINDS.find((q) => q.id === k).name : ROOMS[id].name; },
  _shell(id) {
    const R = this.R[id], G = this.G; if (!R) return; shell(R, R.s.style, (to) => to === 'out' || this.open(to), this.view); R.seen = {};
    for (const q of R.doors) { if (q.to !== 'out' && !this.open(q.to)) continue; const p = wallAt(R, q.wall, q.u, 0.1); G.world.addSpot({ id: `door_${id}_${q.to}`, loc: locOf(id), x: p.x, z: p.z, y: 0, r: 1.05, h: 1.2, icon: 'door', label: () => (q.to === 'out' ? 'Outside' : this.nameOf(q.to)), act: () => this.go(q.to, id) }); }
    const h = R.hatch || R.steps; if (h && this.open(h.to)) G.world.addSpot({ id: `door_${id}_${h.to}`, loc: locOf(id), x: h.x, z: h.z + (R.steps ? 1.25 : 0), y: 0, r: R.steps ? 0.95 : 1.25, h: 0.6, priority: -0.3, icon: 'door', label: () => (R.steps ? 'Go up' : h.down ? 'Go down' : 'Cellar'), act: () => this.go(h.to, id) });
  },
  /** Where you stand after coming through from another room. */
  entry(id, from) {
    const R = this.R[id], q = R.doors.find((d) => d.to === from); if (q) { const p = wallAt(R, q.wall, q.u, 0.95); return { ...p, face: { n: 0, e: -PI / 2, s: PI, w: PI / 2 }[q.wall] }; }
    const h = R.steps || R.hatch; if (h && h.to === from) return R.steps ? { x: h.x + 1.2, z: h.z + 1.5, face: 0.6 } : { x: h.x - 1.3, z: h.z, face: -PI / 2 }; return { x: 0, z: 0, face: 0 };
  },
  async go(to, from) {
    const G = this.G; if (this._going) return; if (G.game2?.cur) return G.ui.toast('We’re playing outside just now', 'gamepad'); this._going = true; this.unseat(); G.audio.sfx('door'); try {
      if (to === 'out') await G.world.enter('out', COTTAGE.door.x, COTTAGE.door.z + 0.9, 0); else { const p = this.entry(to, from), f = this.R[to].grid.nearestFree(p.x, p.z, 3) || p; await G.world.enter(locOf(to), f.x, f.z, p.face); if (from === 'out') { G.cam.want.yaw = 0; G.cam.snap(); } }
    } finally { this._going = false; }
  },
  exitSpot() { const id = this.here; if (!id) return null; const to = { landing: 'stairs', west: 'landing', east: 'landing', attic: 'landing', tower: 'landing', main: 'out' }[id] || 'main', R = this.R[id], q = R.doors.find((d) => d.to === to); if (q) return { ...wallAt(R, q.wall, q.u, 0.2), y: 2, loc: locOf(id) }; return { x: R.hatch.x, z: R.hatch.z, y: 1, loc: locOf(id) }; },
  get here() { const l = this.G.world.loc; return l.startsWith('h_') ? l.slice(2) : null; },
  // ------------------------------------------------------------ pieces
  /** Put the furniture of a list where it belongs; anything that will not fit goes to storage. */
  kit(R, list, mark) {
    let last = null; for (const [i, at, frac = 0.5, o = {}] of list) {
      const f = FURN[i]; if (!f) continue; const e = typeof at === 'object' ? at : o, it = { n: this.G.duo.uid(this.s, 'nid'), i, c: e.c || 0, x: 0, z: 0, y: 0, a: e.a ?? 0 }; if (mark) it.k = 1; let ok = false;
      if (typeof at === 'object' || at === 'c' || (at === 'on')) {
        if (at === 'on' || at.on) { const b = at === 'on' ? last : [...R.s.items].reverse().find((q) => q.i === at.on), t = b && FURN[b.i].surf?.[0]; if (t) { const v = at === 'on' ? turned(t[3] || 0, t[4] || 0, b.a) : { x: at.x - b.x, z: at.z - b.z }; Object.assign(it, { x: b.x + v.x, z: b.z + v.z, y: t[0], on: b.n, a: at === 'on' ? b.a : at.a || 0 }); ok = true; } } else { it.x = at === 'c' ? o.dx || 0 : at.x; it.z = at === 'c' ? o.dz || 0 : at.z; ok = typeof at === 'object' || this.fits(R, it); if (!ok) ok = this.nudge(R, it); }
      } else if (f.layer === 'wall') { for (const w of [at, 'n', 'e', 'w', 's']) { if (ok) break; const L = wallLen(R, w); for (let k = 0; k < 40 && !ok; k++) { const u = (frac - 0.5) * (L - f.w - 0.3) + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.2; it.w = w; it.u = +u.toFixed(2); it.y = o.y ?? f.y ?? 1.35; ok = this.fits(R, it); } } } else for (const w of [at, 'n', 'e', 'w', 's']) { if (ok) break; const L = wallLen(R, w); for (let k = 0; k < 40 && !ok; k++) { const u = (frac - 0.5) * (L - f.w - 0.1) + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.2; Object.assign(it, wallAt(R, w, u, f.d / 2 + 0.04 + (o.off || 0)), { a: o.a ?? RY[w] }); ok = this.fits(R, it); } }
      if (ok) { R.s.items.push(it); if (f.surf) last = it; } else if (!mark) this.keep(it);
    }
  },
  nudge(R, it) { const x0 = it.x, z0 = it.z; for (let r = 0.25; r < 3; r += 0.25) for (let k = 0; k < 12; k++) { it.x = x0 + Math.cos(k * 0.524) * r; it.z = z0 + Math.sin(k * 0.524) * r; if (this.fits(R, it)) return true; } return false; },
  /** May this piece stand here? */
  fits(R, it) {
    const f = FURN[it.i], others = R.s.items.filter((q) => q.n !== it.n && q.on !== it.n);
    if (it.w) {
      const L = wallLen(R, it.w), a = it.u - f.w / 2, b = it.u + f.w / 2; if (a < -L / 2 + 0.02 || b > L / 2 - 0.02 || it.y < 0.05 || it.y + f.h > H - 0.12) return false; for (const q of R.doors) if (q.wall === it.w && (q.to === 'out' || this.open(q.to)) && b > q.u - 0.62 && a < q.u + 0.62 && it.y < 2.15) return false;
      for (const q of R.windows) if (q.wall === it.w && b > q.u - q.w / 2 - 0.08 && a < q.u + q.w / 2 + 0.08 && it.y < q.y + q.h + 0.1 && it.y + f.h > q.y - 0.12) return false; for (const q of others) if (q.w === it.w) { const g = FURN[q.i]; if (Math.abs(q.u - it.u) < (g.w + f.w) / 2 - 0.02 && it.y < q.y + g.h - 0.02 && it.y + f.h > q.y + 0.02) return false; } return true;
    }
    if (it.on) { return true; } const B = boxOf(it), ex = (Math.abs(Math.cos(it.a)) * f.w + Math.abs(Math.sin(it.a)) * f.d) / 2, ez = (Math.abs(Math.sin(it.a)) * f.w + Math.abs(Math.cos(it.a)) * f.d) / 2;
    if (R.out) return this._gardenFits(it, ex, ez, others); if (Math.abs(it.x) + ex > R.w / 2 + 0.02 || Math.abs(it.z) + ez > R.d / 2 + 0.02) return false; if (flat(f)) return true;
    for (const q of R.doors) if (q.to === 'out' || this.open(q.to)) { const p = wallAt(R, q.wall, q.u, 0.4), side = q.wall === 'e' || q.wall === 'w'; if (overlap(B, { ...p, w: side ? 0.8 : 0.95, d: side ? 0.95 : 0.8, a: 0 })) return false; } const h = R.steps || (R.hatch && this.open(R.hatch.to) && R.hatch); if (h && overlap(B, R.steps ? { x: h.x, z: h.z + 0.2, w: 1.3, d: 3.4 } : { x: h.x, z: h.z, w: 1.3, d: 1.2 })) return false;
    return !others.some((q) => !q.on && !q.w && !flat(FURN[q.i]) && FURN[q.i].layer !== 'top' && f.layer !== 'top' && overlap(B, boxOf(q)));
  },
  sig(it) { return [it.i, it.c, it.x, it.z, it.y, it.a, it.w, it.u, it.on, it.off].join(); },
  /** Put a piece's model, footprint and use into a room (or the garden). */
  show(R, it) {
    this.hide(R, it, true); const G = this.G, f = FURN[it.i], m = modelOf(it.i, it.c); m.userData.it = it; if (it.w) { const p = wallAt(R, it.w, it.u, 0.02); it.x = +p.x.toFixed(3); it.z = +p.z.toFixed(3); it.a = RY[it.w]; R.hang[it.w].push(m); m.visible = R.seen?.[it.w] !== false; }
    const y0 = R.out ? G.world.height(it.x, it.z, 'out') : 0; m.position.set(it.x, y0 + it.y + (f.layer === 'rug' ? 0.004 + (it.n % 7) * 0.0025 : 0), it.z); m.rotation.y = it.a; m.userData.sig = this.sig(it); R.group.add(m); R.meshes.set(it.n, m); const loc = R.out ? 'out' : locOf(R.id);
    if (!it.w && !it.on && !flat(f) && f.layer !== 'top') { const ends = f.id.endsWith('arch') ? null : { x: it.x, z: it.z, w: Math.max(0.2, f.w - 0.12), d: Math.max(0.2, f.d - 0.12), a: it.a }; if (ends) R.grid.block('f' + it.n, ends); } if (f.walk) R.grid.block('f' + it.n, [-1, 1].map((q) => { const v = turned((q * f.w) / 2, 0, it.a); return { x: it.x + v.x, z: it.z + v.z, r: 0.18 }; }));
    if (R.out) G.farm?.reserve?.('fu' + it.n, { x: it.x, z: it.z, w: Math.max(0.9, Math.abs(Math.cos(it.a)) * f.w + Math.abs(Math.sin(it.a)) * f.d - 0.3), d: Math.max(0.9, Math.abs(Math.sin(it.a)) * f.w + Math.abs(Math.cos(it.a)) * f.d - 0.3) });
    if (f.use) { const U = () => G.uses[f.use], q = turned(0, it.w ? 0.4 : it.on ? 0.1 : f.d * 0.3, it.a), L = (v) => (typeof v === 'function' ? v(G, it) : v); G.world.addSpot({ id: 'fu' + it.n, loc, x: it.x + q.x, z: it.z + q.z, y: y0 + it.y, r: it.on ? 1.35 : Math.max(0.95, f.d * 0.3 + 0.75, f.w * 0.42 + 0.5), h: Math.min(1.3, f.h + 0.15), priority: it.on ? 0.15 : f.use === 'sofa' ? -0.35 : f.use === 'lamp' ? -0.25 : ['chest', 'cupboard'].includes(f.use) ? -0.3 : 0, icon: () => L(U()?.icon) || 'sparkle', label: () => L(U()?.label) || f.name, when: () => !!U() && !this.decor.on && (!U().when || !!U().when(G, it)), act: () => U().act(G, it) }); }
  },
  hide(R, it) { const m = R.meshes.get(it.n); if (m) { m.removeFromParent(); R.meshes.delete(it.n); for (const w in R.hang) { const k = R.hang[w].indexOf(m); if (k >= 0) R.hang[w].splice(k, 1); } } R.grid.unblock('f' + it.n); this.G.world.removeSpot('fu' + it.n); if (R.out) this.G.farm?.release?.('fu' + it.n); },
  /** Into storage, free, always. */
  keep(it) { const k = it.i + ':' + (it.c || 0); this.s.store[k] = (this.s.store[k] || 0) + 1; },
  /** New furniture arrives in storage. */
  give(id, n = 1, c = 0) { if (!FURN[id]) return false; const k = id + ':' + c; this.s.store[k] = (this.s.store[k] || 0) + n; this.G.dirty = true; this.G.ui.tabDot?.('decor', true); this.G.bus.emit('furniture', id, n); return true; },
  count(id) { let n = 0; for (const k in this.s.store) if (k.split(':')[0] === id) n += this.s.store[k]; for (const r of Object.values(this.s.rooms)) for (const it of r.items) if (it.i === id) n++; return n; }, has(id) { return this.count(id) > 0; },
  all() { return Object.entries(this.R).flatMap(([id, R]) => R.s.items.map((it) => ({ it, id, loc: R.out ? 'out' : locOf(id) }))); },
  /** Seats of a kind: bed, sofa, chair, stove, hammock. */
  seats(kind) {
    const out = []; for (const { it, loc } of this.all()) { const f = FURN[it.i]; if (kind === 'stove' ? f.use !== 'stove' : !f.seat) continue; if (kind === 'stove') { const v = turned(0, f.d / 2 + 0.55, it.a); out.push({ x: it.x + v.x, z: it.z + v.z, face: it.a + PI, loc, y: 0 }); continue; }
      const lie = f.seat[0].pose === 'lie', chair = /chair|stool|pouffe/.test(it.i); if (kind === 'bed' ? f.use !== 'bed' : kind === 'hammock' ? !lie : kind === 'chair' ? !chair || lie : f.use !== 'sofa' || lie || chair) continue; if (loc === 'out' && kind !== 'hammock') continue; out.push(...this.seatsOf(it, loc)); }
    if (kind === 'sofa' && !out.length) return this.seats('chair'); return out;
  },
  seatsOf(it, loc) { return (FURN[it.i].seat || []).map((s) => { const v = turned(s.x, s.z, it.a); return { x: it.x + v.x, z: it.z + v.z, face: it.a + (s.turn || 0), loc, y: it.y + s.y, pose: s.pose }; }); },
  bedSpot(who) { const l = this.seats('bed'); if (!l.length) return null; const two = l.filter((s) => s.loc === l[0].loc); return l.length > 1 && who === 'ba' ? two[1] || l[1] : l[0]; }, unbed() { this.unseat(); },
  /** The player sits (or lies) down until they move. */
  async sit(it, loc = this.G.world.loc) { const G = this.G, P = G.player, l = this.seatsOf(it, loc); if (!l.length) return; const s = l.sort((a, b) => P.distTo(a) - P.distTo(b))[0]; P.stop(); P.place(s.x, s.z, s.face, loc); P.lift = s.y; P.settle(); P.keepAnim = true; P.play(s.pose === 'lie' || s.pose === 'sleep' ? 'lie' : 'sit'); this.sat = { P, x: s.x, z: s.z }; G.audio.sfx('hug'); if (l[1] && G.companion?.with && G.partner.loc === loc) { const q = l[1], p = G.partner; p.stop(); p.place(q.x, q.z, q.face, loc); p.lift = q.y; p.settle(); p.keepAnim = true; p.play(q.pose === 'lie' ? 'lie' : 'sit'); this.sat.p = p; G.ui.emote(p, 'heart'); } },
  unseat() { const s = this.sat; if (!s) return; this.sat = null; for (const q of [s.P, s.p]) if (q) { q.lift = 0; q.keepAnim = false; q.idle(); const f = this.G.world.gridOf(q.loc).nearestFree(q.pos.x, q.pos.z, 3); if (f) q.place(f.x, f.z); } },
  // ------------------------------------------------------------ how cosy it all is
  roomCosy(items) { const seen = {}; let n = 0, lit = 0, rug = 0; const tags = {}; for (const it of items) { const f = FURN[it.i], k = (seen[it.i] = (seen[it.i] || 0) + 1); n += (f.cosy || 0) * (k > 3 ? 0.2 : 1); if (f.light) lit++; if (f.layer === 'rug' && !f.path) rug = 1; if (f.s) tags[f.s] = (tags[f.s] || 0) + 1; } if (items.length > 2) n += Math.min(3, lit) * 2 + rug * 3 + (Math.max(0, ...Object.values(tags)) >= 5 ? 6 : 0); return n; },
  cosiness() { let n = 0; for (const [id, r] of Object.entries(this.s.rooms)) n += this.roomCosy(r.items) * (id === 'out' ? 0.6 : 1); return Math.round(n * 0.42); },
  score() { const c = this.cosiness(), was = this.s.best; if (c > was) { this.s.best = c; const p = PAGES.filter((q) => q.need > was && q.need <= c); if (p.length) { this.G.ui.toast(`There’s something new in the catalogue: ${p.map((q) => q.name).join(' and ')}`, 'gift'); this.G.audio.sfx('sparkle'); this.G.ui.tabDot?.('decor', true); } } return c; },
  placeMode(on) { return on ? this.decor.start() : this.decor.stop(); },
  // ------------------------------------------------------------ pictures of furniture for windows and shops
  pic(id, c = 0) { const url = this.picUrl(id, c); return url ? `<img alt="" src="${url}">` : ''; },
  picUrl(id, c = 0) {
    const f = FURN[id], key = id + ':' + c; if (!f) return ''; if (pics.has(key)) return pics.get(key); const G = this.G, R = G.renderer, S = 200;
    if (!this.st) { const s = new THREE.Scene(), a = new THREE.DirectionalLight(0xfff0d8, 2.2); a.position.set(-2, 4, 4); s.add(a, new THREE.HemisphereLight(0xf4f8ff, 0xd8c0a0, 2)); this.st = { s, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 40), rt: new THREE.WebGLRenderTarget(S, S, { samples: 4, colorSpace: THREE.SRGBColorSpace }), cv: Object.assign(document.createElement('canvas'), { width: S, height: S }) }; }
    const { s, cam, rt, cv } = this.st, m = modelOf(id, c); m.castShadow = false; m.rotation.y = f.layer === 'wall' ? 0.35 : 0.55; s.add(m); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), o = b.getCenter(new THREE.Vector3()), z = b.getSize(new THREE.Vector3()), up = f.layer === 'rug' ? 1.0 : 0.42, r = Math.max(z.x * 0.54, (z.y * Math.cos(up) + z.z * Math.sin(up)) * 0.54, 0.1); cam.left = -r; cam.right = r; cam.top = r; cam.bottom = -r; cam.position.set(o.x, o.y + Math.sin(up) * 12, o.z + Math.cos(up) * 12); cam.lookAt(o); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const old = R.getRenderTarget(), auto = R.shadowMap.autoUpdate, cl = R.getClearColor(new THREE.Color()), al = R.getClearAlpha(); let url = ''; try { R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(s, cam); const buf = new Uint8Array(S * S * 4); R.readRenderTargetPixels(rt, 0, 0, S, S, buf); const x = cv.getContext('2d'), im = x.createImageData(S, S); for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const p = ((S - 1 - j) * S + i) * 4, q = (j * S + i) * 4, k = buf[p + 3] / 255 || 1; for (let e = 0; e < 3; e++) im.data[q + e] = buf[p + e] / k; im.data[q + 3] = buf[p + 3]; } x.putImageData(im, 0, 0); url = cv.toDataURL(); } catch (e) { console.error('[pic]', e); } finally { R.setRenderTarget(old); R.setClearColor(cl, al); R.shadowMap.autoUpdate = auto; s.remove(m); } pics.set(key, url); return url;
  },
  // ------------------------------------------------------------ garden furniture
  _garden() { const G = this.G, R = (this.R.out = { id: 'out', out: true, name: 'Garden', group: new THREE.Group(), grid: G.world.grid, meshes: new Map(), hang: {} }); R.s = this.s.rooms.out ??= { items: [] }; G.world.out.add(R.group); this._later = () => { for (const it of R.s.items) this.show(R, it); }; },
  _gardenFits(it, ex, ez, others) { const G = this.G, f = FURN[it.i], B = boxOf(it), x0 = it.x - Math.max(0.1, ex - 0.2), x1 = it.x + Math.max(0.1, ex - 0.2), z0 = it.z - Math.max(0.1, ez - 0.2), z1 = it.z + Math.max(0.1, ez - 0.2); const mine = new Set([it, ...others]); void mine; if (overlap(B, { x: 24, z: 21.5, w: 7.6, d: 6.6, a: 0 }) || overlap(B, { x: 24, z: 26.6, w: 1.4, d: 1.8, a: 0 })) return false; const own = this.decor.held === it.n ? this.decor.holdTiles : null; for (let x = Math.floor(x0); x <= x1; x++) for (let z = Math.floor(z0); z <= z1; z++) if (!G.farm.isClear(x + 0.5, z + 0.5) && !own?.has(x + ',' + z) && !others.some((q) => !q.w && Math.abs(q.x - x - 0.5) < FURN[q.i].w && Math.abs(q.z - z - 0.5) < Math.max(FURN[q.i].d, FURN[q.i].w))) return false; if (!flat(f)) { for (const [x, z] of [[it.x, it.z], [x0, z0], [x1, z0], [x0, z1], [x1, z1]]) if (!G.world.grid.isFree(x, z) && !others.some((q) => overlap({ x, z, w: 0.3, d: 0.3, a: 0 }, boxOf(q), -0.3))) return false; } return !others.some((q) => (flat(f) ? flat(FURN[q.i]) && FURN[q.i].path && f.path : !flat(FURN[q.i])) && !q.on && FURN[q.i].layer !== 'top' && f.layer !== 'top' && overlap(B, boxOf(q), 0.12)); },
  // ------------------------------------------------------------ every frame
  _lamps() {
    const id = this.here, R = this.R[id]; this._lit = R ? R.s.items.filter((it) => FURN[it.i].light && !it.off).sort((a, b) => FURN[b.i].light.k - FURN[a.i].light.k).slice(0, 4) : [];
    this.lights.forEach((l, i) => { const it = this._lit[i]; if (!it) { l.intensity = 0; return; } const q = FURN[it.i].light, v = turned(0, it.w ? 0.35 : 0.25, it.a); l.position.set(it.x + v.x, it.y + q.y + 0.1, it.z + v.z); l.distance = q.r * 1.5; });
  },
  update(G, dt) {
    if (this._later && G.farm) { const f = this._later; this._later = null; f(); } this.decor.update(dt); const id = this.here; if (this.sat) { const m = G.input.move, P = G.player; if ((m.mag > 0.2 && !G.locked) || P.path || Math.hypot(P.pos.x - this.sat.x, P.pos.z - this.sat.z) > 0.3) { const t = P.path?.pts.at(-1); this.unseat(); if (t) P.walkTo(t.x, t.z); } } if (!id) return; const R = this.R[id], C = G.camera.position;
    for (const w of ['n', 'e', 's', 'w']) { const q = R.walls[w], on = (C.x - q.x) * q.n.x + (C.z - q.z) * q.n.z > 1.1; if (R.seen[w] !== on) { R.seen[w] = on; q.top.visible = on; for (const m of R.hang[w]) m.visible = on; } }
    const dark = G.time.dark, fl = 0.94 + Math.sin(this.t * 9) * 0.03 + Math.sin(this.t * 23) * 0.03; this.t += dt; this.lights.forEach((l, i) => { const it = this._lit?.[i]; if (!it) return; const f = FURN[it.i], q = f.light, day = q.day ?? 0.12; l.intensity = q.k * (day + (1 - day) * dark) * 5.5 * (['hearth', 'stove', 'oven'].includes(it.i) ? fl : 1); });
    if ((this._vt = (this._vt || 0) + dt) > 1) { this._vt = 0; this.view.paint(G); }
    // walking into a doorway goes through it
    const P = G.player, m = G.input.move; if (m.mag > 0.5 && !G.locked && !this._going && !this.decor.on) { let hit = null; for (const q of R.doors) if (q.to === 'out' || this.open(q.to)) { const p = wallAt(R, q.wall, q.u, 0), n = R.walls[q.wall].n, off = (P.pos.x - p.x) * n.x + (P.pos.z - p.z) * n.z, side = q.wall === 'n' || q.wall === 's' ? P.pos.x - p.x : P.pos.z - p.z; if (off < 0.5 && Math.abs(side) < 0.5 && -(m.x * n.x + m.z * n.z) > 0.55) hit = q; } this._push = hit ? (this._push || 0) + dt : 0; if (this._push > 0.16) { this._push = 0; this.go(hit.to, id); } }
  },
  localU,
};
