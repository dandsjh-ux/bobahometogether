// Everything built by paws outdoors: the cottage, the farm buildings, fences and furniture, and the village.
import * as THREE from 'three';
import { COTTAGE, HOME, SHOPS, GREEN, BANDSTAND, VILLAGE_WELL, BOARD, COVE } from './layout.js';
import { Shape, townMat, TOWN } from './buildings/shape.js';
import { cottage, footprint, works } from './buildings/cottage.js';
import { SHOPDRAW, bandstand, well, board, stall, greenBits } from './buildings/village.js';
import { YARD, PROPS, bridge, hump, dock, gardenFence, gate } from './buildings/farmyard.js';
import { sign, bunting, O } from './buildings/parts.js';
import { MAT } from '../gfx/kit.js';
const FARM = { coop: HOME.coop, hutch: HOME.hutch, barn: HOME.barn, stable: HOME.stable, glasshouse: HOME.glasshouse };
export const STALLS = [{ x: 124.6, z: 35.8, face: Math.PI * 0.86 }, { x: 127.8, z: 38, face: Math.PI * 0.95 }, { x: 131.4, z: 38.8, face: Math.PI }];
/** Where the big festival boards stand: by the south path and by the lane from home. */
export const FESTBOARDS = [{ x: 137, z: 42.4, face: -0.22 }, { x: 118.4, z: 28.7, face: -0.18 }];
const BRIDGE = { x: 34.9, z: 21, L: 3.6 }, ISLE = { x: 38.2, z: 21, r: 1.5 };
export default {
  id: 'buildings', defaults: () => ({ style: {} }),
  init(G) { G.buildings = this; this.G = G; this.sets = new Map(); this.refresh(); },
  start(G) {
    const g = G.world.grid, one = (id, p, draw, solid) => { this.put(id, { x: p.x, z: p.z, ry: p.face || 0, y: p.y || 0, build: (k, gl) => draw(k, gl), occ: p.occ }); if (solid) g.block(id, solid); };
    for (const s of SHOPS) one('shop_' + s.id, { ...s, occ: { r: Math.max(s.w, s.d) * 0.55, h: 5.5 } }, (k, gl) => SHOPDRAW[s.id](k, s, gl), { x: s.x, z: s.z, w: Math.abs(Math.sin(s.face)) > 0.5 ? s.d - 0.4 : s.w - 0.6, d: Math.abs(Math.sin(s.face)) > 0.5 ? s.w - 0.6 : s.d - 0.4 });
    one('bandstand', { ...BANDSTAND, occ: { r: 3, h: 4.5 } }, bandstand, { x: BANDSTAND.x, z: BANDSTAND.z, r: 2.95 }); one('vwell', VILLAGE_WELL, well, { ...VILLAGE_WELL, r: 1.05 }); one('board', BOARD, board, { x: BOARD.x, z: BOARD.z, w: 2.3, d: 0.4 }); STALLS.forEach((p, i) => one('stall' + i, p, (k) => { stall(k, i); if (!i) sign(k, 'market', { y: 2.5, z: 1.15, w: 1.5, h: 0.42 }); }, { x: p.x, z: p.z, w: 2.6, d: 1.3 })); one('green', GREEN, greenBits); this.greenSolid(g);
    one('postbox', { ...HOME.postbox }, PROPS.postbox, { ...HOME.postbox, r: 0.3 }); one('cratebox', { ...HOME.crate }, PROPS.crate, { x: HOME.crate.x, z: HOME.crate.z, w: 1.2, d: 0.8 }); one('bench1', HOME.bench, PROPS.bench, { x: HOME.bench.x, z: HOME.bench.z, w: 1.7, d: 0.6 }); one('fence', { x: 0, z: 0 }, gardenFence, [{ x: 23.1, z: 16, w: 13.4, d: 0.3 }, { x: 31.7, z: 16, w: 0.7, d: 0.3 }]);
    this.gate = new Shape(); gate(this.gate); this.gate = this.gate.mesh(TOWN()); this.gate.position.set(29.85, 0, 16); G.world.out.add(this.gate); if (G.state.flags.gardenopen) this.gate.rotation.y = 1.9; else g.block('gardengate', { x: 30.6, z: 16, w: 1.7, d: 0.4 });
    const D = HOME.dock; one('dock', { x: D.x, z: D.z - 0.4 }, (k) => dock(k, D.w, D.d + 0.8)); G.world.open(D.x, D.z - 0.4, D.w - 0.5, D.d + 0.6); G.world.addFloor((x, z) => (Math.abs(x - D.x) < D.w / 2 && Math.abs(z - D.z + 0.4) < D.d / 2 + 0.4 ? 0.21 : null)); const P = COVE.pier; one('pier', { x: P.x, z: P.z }, (k) => dock(k, P.w, P.d)); G.world.open(P.x, P.z, P.w - 0.5, P.d - 0.4); G.world.addFloor((x, z) => (Math.abs(x - P.x) < P.w / 2 && Math.abs(z - P.z) < P.d / 2 ? 0.21 : null));
    G.world.addFloor((x, z) => { const B = BRIDGE; if (!this.on('bridge')) return null; if (Math.abs(z - B.z) < 0.75 && Math.abs(x - B.x) < B.L / 2) return hump((x - B.x) / B.L + 0.5); if (this.on('island') && Math.hypot(x - ISLE.x, z - ISLE.z) < ISLE.r) return 0.18; return null; });
    this.farm(); G.bus.on('built', () => { this.refresh(); this.farm(); }); G.bus.on('order', () => this.refresh()); G.bus.on('plotdone', () => this.farm());
  },
  get s() { return this.G.state.buildings; }, on(id) { return this.G.builder.has(id); },
  greenSolid(g) { g.block('greenbits', [...[[-9.5, -5], [9.5, -5], [-9.5, 6], [9.5, 6], [-20, 2.6], [-29, -2.4], [3.4, 16], [20, 2], [-3.6, -7.6], [3.6, -7.6], [-9.2, 0.4], [9.2, 0.4]].map(([x, z]) => ({ x: GREEN.x + x, z: GREEN.z + z, r: 0.3 })), ...[[-6, -6.4], [6, -6.4], [-7.6, 4.6], [0.8, 8.4]].map(([x, z]) => ({ x: GREEN.x + x, z: GREEN.z + z, r: 0.55 }))]); },
  put(id, { x = 0, y = 0, z = 0, ry = 0, build, occ }) {
    this.drop(id); const k = new Shape(), g = new Shape(), set = { meshes: [], mat: occ ? townMat() : TOWN(), own: !!occ }; build(k, g);
    const add = (m) => { m.position.set(x, y, z); m.rotation.y = ry; m.updateMatrix(); m.matrixAutoUpdate = false; m.name = 'b_' + id; this.G.world.out.add(m); set.meshes.push(m); };
    add(k.mesh(set.mat)); if (g.count) add(g.mesh(MAT.glass, { cast: false, receive: false })); this.sets.set(id, set); set.tris = k.tris + g.tris; if (occ) { set.occ = { x, z, r: occ.r, h: occ.h, set: (v) => { set.mat.userData.fade.value = v; } }; this.G.cam?.occluders.push(set.occ); } return set;
  },
  drop(id) { const s = this.sets.get(id); if (!s) return; for (const m of s.meshes) { m.geometry.dispose(); m.removeFromParent(); } if (s.own) s.mat.dispose(); if (s.occ) { const o = this.G.cam.occluders; o.splice(o.indexOf(s.occ), 1); } this.sets.delete(id); },
  /** The cottage from outside, with every finished room, and Oswin's scaffolding where he is busy. */
  refresh() { const G = this.G, has = (q) => G.builder.has(q); let extra = []; this.put('cottage', { x: COTTAGE.x, z: COTTAGE.z, occ: { r: 5.2, h: has('stairs') ? 8 : 5.4 }, build: (k, g) => { cottage(k, g, has, this.s.style); const j = G.builder.job; if (j && ['kitchen', 'bathroom', 'bedroom', 'living', 'sunroom', 'side', 'stairs', 'west', 'east', 'attic', 'cellar', 'tower'].includes(j.id)) extra = works(k, j.id, has) || []; } }); G.world.grid.block('cottage', [...footprint(has, COTTAGE.x, COTTAGE.z), ...extra.map((e) => ({ ...e, x: e.x + COTTAGE.x, z: e.z + COTTAGE.z }))]); },
  farm() {
    const G = this.G, g = G.world.grid, has = (q) => this.on(q); for (const id in FARM) { const p = FARM[id]; if (!has(id)) { this.drop(id); continue; } const key = id + has('coop2') + has('barn2'); if (this.sets.get(id)?.key === key) continue; this.put(id, { x: p.x, z: p.z, ry: p.face, occ: { r: Math.max(p.w, p.d) * 0.55, h: 5 }, build: (k, gl) => YARD[id](k, has, gl) }).key = key; if (id === 'glasshouse') { const w = [[0, -5, 10.2, 0.3], [-5, 0, 0.3, 10.2], [5, 0, 0.3, 10.2], [-3.1, 5, 4, 0.3], [3.1, 5, 4, 0.3]]; g.block(id, w.map(([a, b, c, d]) => ({ x: p.x + b, z: p.z - a, w: d, d: c }))); } else g.block(id, { x: p.x, z: p.z, w: p.w - 0.5, d: p.d - 0.8 }); }
    const one = (id, x, z, ry, draw, y = 0) => { if (this.on(id) && !this.sets.get(id)) { this.put(id, { x, y, z, ry, build: draw }); return true; } }; const Q = HOME.pond;
    if (one('sluice', Q.x + 1.5, Q.z - Q.rz - 0.5, 0, YARD.sluice)) g.block('sluice', { x: Q.x + 1.5, z: Q.z - Q.rz - 0.5, w: 2, d: 0.6 }); one('duckhouse', Q.x + 2.9, Q.z - 1.3, 0.5, YARD.duckhouse, -0.18);
    if (one('bridge', BRIDGE.x, BRIDGE.z, 0, (k) => bridge(k, BRIDGE.L))) G.world.open(BRIDGE.x, BRIDGE.z, BRIDGE.L + 0.4, 1); if (one('island', ISLE.x, ISLE.z, 0, (k) => { k.cyl(1.55, 1.9, 0.75, { y: -0.58, seg: 14, color: '#b98d5f', top: '#8fc75a' }); k.puff(1.5, { y: 0.12, s: [1, 0.06, 1], d: 1, color: '#8fc75a' }); PROPS.bench(k); })) { G.world.open(ISLE.x, ISLE.z, 2.1, 2.1); g.block('islebench', { x: ISLE.x, z: ISLE.z - 0.15, w: 1.5, d: 0.3 }); }
    const cl = (id) => G.state.flags.all || G.farm?.plotCleared?.(id); if (cl('workshop') && !this.sets.get('craftbench')) { this.put('craftbench', { x: HOME.craftBench.x, z: HOME.craftBench.z, build: PROPS.craftbench }); g.block('craftbench', { x: HOME.craftBench.x, z: HOME.craftBench.z, w: 2.8, d: 1.1 }); } if (cl('garden') && !this.sets.get('hammock')) { this.put('hammock', { x: HOME.hammock.x, z: HOME.hammock.z, build: PROPS.hammock }); g.block('hammock', { x: HOME.hammock.x, z: HOME.hammock.z, w: 3.6, d: 0.6 }); } if (cl('pond') && !this.sets.get('bench2')) { this.put('bench2', { ...HOME.bench2, ry: HOME.bench2.face, build: PROPS.bench }); g.block('bench2', { x: HOME.bench2.x, z: HOME.bench2.z, w: 0.6, d: 1.7 }); }
  },
  /** A loose copy of a prop, to carry about: cart, bench, crate, postbox, stall. */
  prop(id) { const k = new Shape(); if (id === 'stall') stall(k, 0); else PROPS[id]?.(k); const m = k.mesh(TOWN()), o = new THREE.Group(); o.add(m); o.userData.seatY = 0.87; return o; },
  get gateOpen() { return !!this.G.state.flags.gardenopen; },
  gardenGate(open = true) { const m = this.gate, a = m.rotation.y; return this.G.sched.tween(1.1, (k) => { m.rotation.y = a + ((open ? 1.9 : 0) - a) * k; }); },
  /** Paint the outside. part: wall | roof | door */
  houseStyle(part, id) { if (part) { this.s.style[part] = id; this.refresh(); this.G.save(); } return this.s.style; },
  /** Flags and a banner on the green while a festival is on; null takes them down. */
  setFestival(id) {
    const g = this.G.world.grid; for (const i of [0, 1]) { this.drop('festboard' + i); g.unblock('festboard' + i); } this.drop('fest'); if (!id) return;
    // a tall board at each way on to the green, with a star on top that can be seen over the stalls
    FESTBOARDS.forEach((p, i) => { this.put('festboard' + i, { x: p.x, z: p.z, ry: p.face, build: (k) => {
      for (const s of [-1, 1]) { k.cyl(0.1, 0.13, 3.1, { x: s * 1.5, color: '#fffaf0', seg: 8 }); for (let j = 0; j < 5; j++) k.torus(0.115, 0.03, { x: s * 1.5, y: 0.35 + j * 0.55, rx: 1.5708, color: '#d9486e', seg: 10, rad: 4 }); k.puff(0.19, { x: s * 1.5, y: 3.2, d: 1, color: '#ffd24a', glow: 0.8 }); k.puff(0.34, { x: s * 1.5, y: 0.06, d: 1, s: [1, 0.6, 1], color: '#7fbf5e' }); }
      k.plate([[-1.56, 0], [1.56, 0], [1.56, 1.35], [0.8, 1.72], [0, 1.84], [-0.8, 1.72], [-1.56, 1.35]], 0.16, { y: 0.95, color: '#a4713f' }); sign(k, 'fest_' + id, { y: 1.72, z: 0.1, w: 2.76, h: 0.46 }); sign(k, 'fest_join', { y: 1.08, z: 0.1, w: 2.3, h: 0.38, edge: '#d9486e' });
      k.plate(O.star(0.46), 0.14, { y: 3.12, z: 0.03, color: '#ffce3d', glow: -0.9 }); k.beam([0, 2.6, 0], [0, 3.0, 0], 0.1, { color: '#a4713f' }); bunting(k, [-1.5, 3.05, 0.08], [1.5, 3.05, 0.08], { sag: 0.3, size: 0.24, n: 9 });
    } }); g.block('festboard' + i, { x: p.x, z: p.z, w: 3.2, d: 0.6, a: p.face }); }); this.put('fest', { x: GREEN.x, z: GREEN.z, build: (k) => { const P = [[-9.5, -5], [9.5, -5], [9.5, 6], [-9.5, 6]]; P.forEach(([x, z], i) => { const [u, v] = P[(i + 1) % 4]; bunting(k, [x, 2.6, z], [0, 4.6, -4.5], { sag: 0.6, size: 0.34 }); bunting(k, [x, 2.55, z], [u, 2.55, v], { sag: 0.7, size: 0.3 }); }); sign(k, 'fest_' + id, { y: 3.15, z: -1.45, w: 4.6, h: 0.76 }); } });
  },
};
