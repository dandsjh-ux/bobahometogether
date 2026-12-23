// Models for the farm: troughs, bells, nest box, hives, jumps, cart, saddle blankets, pails. All toy-like, stitched and rounded.
import * as THREE from 'three';
import { Kit, MAT, WOODC, STONEC } from '../../gfx/kit.js';
const straw = '#f0cf7a', straw2 = '#dcb25a', brass = '#f0b73f', cream = '#fff3dc';

/** A wooden trough on little feet, with a painted heart. */
export function trough(len = 1.7) {
  const k = new Kit(), w = 0.56, h = 0.34;
  for (const x of [-len / 2 + 0.18, len / 2 - 0.18]) { k.box(0.14, 0.2, w + 0.16, { x, color: WOODC.deep, round: 0.04 }); }
  k.box(len, 0.08, w - 0.08, { y: 0.14, color: WOODC.dark }).box(len + 0.06, h, 0.09, { y: 0.16, z: w / 2, rx: 0.16, color: WOODC.light, round: 0.04 }).box(len + 0.06, h, 0.09, { y: 0.16, z: -w / 2, rx: -0.16, color: WOODC.light, round: 0.04 });
  for (const x of [-len / 2, len / 2]) k.box(0.1, h + 0.05, w + 0.08, { x, y: 0.15, color: WOODC.mid, round: 0.04 });
  k.slab([[0, -0.07], [0.085, 0.03], [0.06, 0.085], [0, 0.05], [-0.06, 0.085], [-0.085, 0.03]], 0.03, { y: 0.34, z: w / 2 + 0.075, rx: 0.16, color: '#D9486E', bevel: 0.012 });
  return k;
}
/** The heap of feed inside; scaled up and down with the level. */
export function feedHeap(len = 1.55) { const k = new Kit(); k.ball(0.5, { s: [len, 0.3, 0.42], y: -0.12, color: '#e8bf66', top: '#f8de94', seg: 14 }); for (let i = 0; i < 12; i++) k.ball(0.035, { x: Math.sin(i * 5.1) * len * 0.36, y: 0.145, z: Math.cos(i * 3.7) * 0.11, color: i % 3 ? '#fbe9b2' : '#c98a4b', seg: 6 }); return k; }
/** Post with an arm for the bell. The bell itself swings, so it is separate. */
export function bellPost(k = new Kit()) {
  return k.cyl(0.055, 0.07, 1.5, { color: WOODC.mid, seg: 8 }).ball(0.09, { y: 1.46, color: WOODC.light, seg: 8 }).box(0.5, 0.08, 0.08, { x: 0.2, y: 1.3, color: WOODC.dark, round: 0.03 }).box(0.3, 0.06, 0.06, { x: 0.1, y: 1.08, rz: 0.75, color: WOODC.dark, round: 0.02 }).blob(0.15, { s: [1.3, 0.7, 1.3], y: -0.05, color: STONEC.mid, seed: 3 });
}
export function bell() { const k = new Kit(); k.cyl(0.012, 0.012, 0.09, { y: -0.09, color: '#7a5236', seg: 5 }).lathe([[0.002, 0.2], [0.05, 0.195], [0.075, 0.15], [0.085, 0.07], [0.12, 0.012], [0.125, 0], [0.1, 0.002]], { y: -0.29, color: brass, top: '#ffe08a' }).ball(0.03, { y: -0.33, color: '#8a5c3a', seg: 6 }); return k.mesh(MAT.gloss); }
/** Double nest box with straw, open at the front so eggs can be seen. Two rows of four hollows. */
export function nestBox(k = new Kit()) {
  k.box(2.0, 0.1, 0.62, { y: 0.24, color: WOODC.mid }).box(2.0, 0.62, 0.08, { y: 0.24, z: -0.29, color: WOODC.light }).box(0.09, 0.62, 0.62, { x: -0.98, y: 0.24, color: WOODC.light }).box(0.09, 0.62, 0.62, { x: 0.98, y: 0.24, color: WOODC.light }).box(0.07, 0.4, 0.5, { y: 0.3, z: -0.04, color: WOODC.mid });
  k.box(2.24, 0.1, 0.86, { y: 0.83, z: -0.02, rx: 0.2, color: '#c9554a', round: 0.05 }).box(2.0, 0.13, 0.07, { y: 0.24, z: 0.29, color: WOODC.light });
  for (const x of [-0.85, 0.85]) for (const z of [-0.22, 0.22]) k.cyl(0.045, 0.05, 0.26, { x, z, color: WOODC.deep, seg: 7 });
  for (const x of [-0.49, 0.49]) { k.ball(0.42, { x, y: 0.29, z: 0.0, s: [1.02, 0.3, 0.6], color: straw, top: '#f9e3a0' }); for (let i = 0; i < 9; i++) k.box(0.02, 0.018, 0.24, { x: x + Math.sin(i * 2.4) * 0.34, y: 0.42 + (i % 3) * 0.02, z: Math.cos(i * 1.7) * 0.16, ry: i * 1.3, rx: 0.2 * Math.sin(i), color: i % 2 ? straw2 : '#ffe9a8', round: 0 }); }
  return k;
}
export const NEST_SLOTS = [[-0.7, 0.14], [-0.42, 0.16], [0.42, 0.16], [0.7, 0.14], [-0.62, -0.06], [-0.34, -0.04], [0.34, -0.04], [0.62, -0.06], [-0.52, 0.22], [0.52, 0.22], [-0.82, 0.02], [0.82, 0.02]];
const eggGeo = (c, t) => { const k = new Kit(); k.ball(0.085, { s: [0.85, 1.12, 0.85], color: c, top: t, shade: 0.12, noise: 0, seg: 12 }); return k; };
export const EGG = { egg: () => eggGeo('#f3c9a0', '#ffe9cf'), duckegg: () => eggGeo('#bfe0dc', '#eefaf4') };
/** Straw skep-style hive on a stand: rounds of plaited straw, a round door and a flower. */
export function hive(tint = '#f3cf77') {
  const k = new Kit(); k.box(0.95, 0.09, 0.8, { y: 0.42, color: WOODC.light }).box(0.5, 0.05, 0.22, { y: 0.44, z: 0.46, color: WOODC.mid });
  for (const x of [-0.36, 0.36]) for (const z of [-0.28, 0.28]) k.cyl(0.045, 0.06, 0.44, { x, z, color: WOODC.dark, seg: 7 });
  const R = [0.39, 0.42, 0.41, 0.37, 0.3, 0.2, 0.09]; R.forEach((r, i) => k.torus(r, 0.075, { y: 0.57 + i * 0.105, rx: Math.PI / 2, color: i % 2 ? straw2 : tint, seg: 20, rad: 7 }));
  k.cyl(0.38, 0.39, 0.32, { y: 0.52, color: straw2, seg: 18 }).cyl(0.18, 0.37, 0.3, { y: 0.83, color: straw2, seg: 18 }).ball(0.07, { y: 1.18, color: tint, seg: 8 });
  k.cyl(0.095, 0.095, 0.04, { y: 0.6, z: 0.445, rx: Math.PI / 2, color: '#5a3b2e', seg: 12 }).torus(0.1, 0.024, { y: 0.6, z: 0.455, color: WOODC.dark, seg: 12, rad: 5 });
  k.cyl(0.028, 0.034, 0.14, { x: 0.28, y: 0.5, z: 0.4, rx: Math.PI / 2, color: brass, seg: 8 }).ball(0.035, { x: 0.28, y: 0.52, z: 0.53, color: brass, seg: 6 });
  return k;
}
export function honeyJar() { const k = new Kit(); k.cyl(0.12, 0.12, 0.2, { color: '#f0a32e', top: '#ffcf5e', seg: 14 }).cyl(0.13, 0.13, 0.05, { y: 0.2, color: '#fff3dc', seg: 14 }).cyl(0.135, 0.13, 0.03, { y: 0.235, color: '#D9486E', seg: 14 }); return k.mesh(MAT.gloss); }
export function bee() { const k = new Kit(); k.ball(0.045, { center: true, s: [0.85, 0.85, 1.25], color: '#ffcc45', noise: 0 }).torus(0.036, 0.012, { z: -0.012, color: '#4a3328', seg: 8, rad: 4 }).torus(0.03, 0.011, { z: 0.024, color: '#4a3328', seg: 8, rad: 4 }).ball(0.026, { center: true, z: 0.052, color: '#4a3328', seg: 6, noise: 0 }); for (const s of [-1, 1]) k.ball(0.035, { center: true, x: s * 0.04, y: 0.045, s: [1.1, 0.25, 0.65], rz: s * 0.5, color: '#ffffff', noise: 0, shade: 0, seg: 6 }); return k.geo(); }
/** One small jump: two striped wings, a pole and flowers. The pole lies along x. */
export function jump(i, k = new Kit()) {
  const C = ['#D9486E', '#6fb3dc', '#f4b740'][i % 3];
  for (const s of [-1, 1]) { k.box(0.12, 0.72, 0.5, { x: s * 1.12, color: '#fffaf0', round: 0.05 }).box(0.13, 0.12, 0.52, { x: s * 1.12, y: 0.2, color: C, round: 0.03 }).box(0.13, 0.12, 0.52, { x: s * 1.12, y: 0.48, color: C, round: 0.03 }).ball(0.08, { x: s * 1.12, y: 0.7, color: C, seg: 8 }); for (let q = 0; q < 3; q++) k.ball(0.06, { x: s * (1.12 + Math.sin(q * 2) * 0.12), y: 0.02, z: 0.34 + q * 0.03, s: [1, 1, 1], color: ['#ffd65c', '#f7b7c8', '#ffffff'][q], seg: 7 }); k.blob(0.13, { x: s * 1.12, y: -0.05, z: 0.36, s: [1.4, 0.8, 0.8], color: '#7fb955', seed: q0(i, s) }); }
  for (let q = 0; q < 6; q++) k.cyl(0.045, 0.045, 0.36, { x: -0.72 + q * 0.36, y: 0.3, rz: -Math.PI / 2, color: q % 2 ? '#fffaf0' : C, seg: 9 });
  return k;
}
const q0 = (i, s) => i * 3 + s + 2;
/** Flat straw patch where an animal steps out of a doorway. */
export function strawPatch() { const k = new Kit(); k.ball(0.9, { s: [1, 0.05, 0.8], color: straw, top: '#f9e3a0', seg: 16 }); for (let i = 0; i < 22; i++) k.box(0.025, 0.02, 0.36, { x: Math.sin(i * 2.4) * 0.8, y: 0.05, z: Math.cos(i * 1.7) * 0.6, ry: i * 1.3, color: i % 2 ? straw2 : '#ffe9a8', round: 0 }); const m = k.mesh(MAT.paint, { cast: false }); return m; }
/** Tin pail. The milk disc is child 0 so it can rise. */
export function pail() {
  const g = new THREE.Group(), k = new Kit(); k.cyl(0.17, 0.13, 0.26, { color: '#c9d3da', top: '#eef4f7', open: true, seg: 16 }).cyl(0.13, 0.13, 0.02, { color: '#aab6bf', seg: 16 }).torus(0.17, 0.014, { y: 0.26, rx: Math.PI / 2, color: '#f6fafc', seg: 18, rad: 5 }).torus(0.165, 0.011, { y: 0.27, arc: Math.PI, color: '#8d9aa4', seg: 14, rad: 5 }); const b = k.mesh(DS); g.add(b);
  const m = new Kit(); m.cyl(0.15, 0.13, 0.02, { color: '#fffef8', noise: 0, shade: 0, seg: 16 }); const milk = m.mesh(MAT.indoor, { cast: false }); milk.position.y = 0.03; g.add(milk); g.userData.milk = milk; return g;
}
const DS = MAT.paint2;
export const WOOL = () => { const k = new Kit(); k.blob(0.16, { bump: 0.32, detail: 2, seed: 4, color: '#ffffff', shade: 0.22, noise: 0.05 }); return k.geo(); };
/** Saddle blanket and little saddle, origin on the pony's back. */
export function saddle(S) {
  const k = new Kit(); k.cyl(0.33, 0.33, 0.52, { rx: Math.PI / 2, y: -0.34, z: -0.26, s: [1.02, 1, 1], color: S.col, seg: 16, noise: 0.02 });
  for (const z of [-0.24, 0.24]) k.torus(0.335, 0.022, { y: -0.34, z, color: S.trim, seg: 20, rad: 5 });
  k.ball(0.19, { y: -0.08, s: [0.95, 0.42, 1.25], color: '#9a6239', top: '#c58a55' }).ball(0.08, { y: 0.0, z: 0.21, s: [1, 1.1, 0.7], color: '#8a5430' }).ball(0.13, { y: 0.0, z: -0.22, s: [1.1, 0.7, 0.45], color: '#8a5430' }); return k.mesh(MAT.indoor);
}
/** Two-seat cart. Origin on the ground under the axle, facing +z. Wheels are separate so they turn. */
export function cart() {
  const g = new THREE.Group(), k = new Kit();
  k.box(1.25, 0.1, 1.0, { y: 0.5, color: WOODC.light, round: 0.05 }).box(1.3, 0.34, 0.09, { y: 0.56, z: -0.48, color: '#6fa35c', round: 0.05 }).box(0.09, 0.26, 0.98, { x: -0.62, y: 0.56, color: '#6fa35c', round: 0.05 }).box(0.09, 0.26, 0.98, { x: 0.62, y: 0.56, color: '#6fa35c', round: 0.05 });
  k.box(1.12, 0.2, 0.42, { y: 0.6, z: -0.16, color: WOODC.mid, round: 0.05 }).box(1.1, 0.1, 0.42, { y: 0.79, z: -0.16, color: '#D9486E', top: '#ef7f9b', round: 0.05 }).box(1.14, 0.46, 0.1, { y: 0.84, z: -0.42, rx: -0.12, color: '#D9486E', top: '#ef7f9b', round: 0.05 });
  for (let i = 0; i < 5; i++) k.ball(0.028, { x: -0.44 + i * 0.22, y: 1.06, z: -0.36, color: cream, seg: 6 });
  k.box(1.1, 0.24, 0.06, { y: 0.56, z: 0.47, rx: -0.4, color: '#6fa35c', round: 0.03 });
  for (const s of [-1, 1]) k.tube([[s * 0.42, 0.52, 0.4], [s * 0.44, 0.56, 1.0], [s * 0.4, 0.72, 1.9]], 0.035, { color: WOODC.dark, seg: 10, rad: 6 });
  k.box(1.2, 0.07, 0.07, { y: 0.42, color: WOODC.deep }); for (const s of [-1, 1]) { k.cyl(0.02, 0.02, 0.5, { x: s * 0.58, y: 0.8, z: 0.44, color: WOODC.dark, seg: 6 }).ball(0.07, { x: s * 0.58, y: 1.28, z: 0.44, color: '#ffd98a', seg: 8 }); }
  g.add(k.mesh());
  const wg = spokes(); g.userData.wheels = [-1, 1].map((s) => { const m = new THREE.Mesh(wg, MAT.paint); m.castShadow = true; m.position.set(s * 0.72, 0.42, 0); g.add(m); return m; }); return g;
}
function spokes() { const w = new Kit(); w.torus(0.38, 0.045, { ry: Math.PI / 2, color: WOODC.deep, seg: 22, rad: 6 }).torus(0.345, 0.022, { ry: Math.PI / 2, color: '#f4b740', seg: 22, rad: 5 }).cyl(0.075, 0.075, 0.14, { rz: Math.PI / 2, x: 0.07, color: '#D9486E', seg: 10 }); for (let i = 0; i < 4; i++) w.at({ rx: (i * Math.PI) / 4 }, (q) => q.box(0.045, 0.72, 0.05, { y: -0.36, color: WOODC.light, round: 0.01 })); return w.geo(); }
/** Small mound a pet has dug up. */
export function mound() { const k = new Kit(); k.blob(0.2, { s: [1.3, 0.55, 1.2], y: -0.04, color: '#8a6040', top: '#a97a52', seed: 5, bump: 0.3 }).ball(0.05, { x: 0.22, z: 0.12, color: '#7a5236', seg: 6 }).ball(0.04, { x: -0.24, z: 0.05, color: '#7a5236', seg: 6 }); return k.mesh(); }
/** A cardboard-coloured box with a blanket, for the day-ten visitor. Lid flaps open. */
export function strayBox() { const k = new Kit(); k.box(0.62, 0.05, 0.5, { color: '#c99a62' }).box(0.62, 0.36, 0.04, { z: 0.24, color: '#d9ad74', round: 0.01 }).box(0.62, 0.36, 0.04, { z: -0.24, color: '#d9ad74', round: 0.01 }).box(0.04, 0.36, 0.5, { x: 0.3, color: '#cfa067', round: 0.01 }).box(0.04, 0.36, 0.5, { x: -0.3, color: '#cfa067', round: 0.01 }).box(0.6, 0.03, 0.2, { y: 0.34, z: 0.33, rx: 0.5, color: '#e3bb84', round: 0.01 }).box(0.2, 0.03, 0.48, { x: 0.38, y: 0.34, rz: -0.6, color: '#e3bb84', round: 0.01 }).ball(0.3, { y: 0.18, s: [0.95, 0.35, 0.75], color: '#8fb8dc', top: '#b9d8ee' }).slab([[0, -0.06], [0.075, 0.025], [0.05, 0.075], [0, 0.045], [-0.05, 0.075], [-0.075, 0.025]], 0.02, { y: 0.2, z: 0.27, color: '#D9486E', bevel: 0.01 }); return k.mesh(); }
/** Puffs that fly up from paws or a dig. Reused, one draw call. */
export class Puffs {
  constructor(G, n = 24) { this.G = G; const g = new THREE.IcosahedronGeometry(0.06, 1); this.m = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.9 }), n); this.m.frustumCulled = false; this.p = Array.from({ length: n }, () => ({ t: 9 })); this.i = 0; this.m.visible = false; this.o = new THREE.Object3D(); this.c = new THREE.Color(); G.scene.add(this.m); for (let i = 0; i < n; i++) this.m.setColorAt(i, this.c.set('#fff')); }
  burst(x, y, z, { n = 8, col = '#fff6e2', up = 1.4, out = 0.9, s = 1, life = 0.8 } = {}) { this.m.visible = true; for (let k = 0; k < n; k++) { const i = this.i++ % this.p.length, a = Math.random() * 6.28, q = this.p[i]; q.t = 0; q.x = x; q.y = y; q.z = z; q.vx = Math.cos(a) * out * (0.4 + Math.random()); q.vz = Math.sin(a) * out * (0.4 + Math.random()); q.vy = up * (0.6 + Math.random() * 0.7); q.s = s * (0.7 + Math.random() * 0.8); q.life = life; this.m.setColorAt(i, this.c.set(col)); } this.m.instanceColor.needsUpdate = true; }
  update(dt) { if (!this.m.visible) return; let live = false; for (let i = 0; i < this.p.length; i++) { const q = this.p[i], o = this.o; if (q.t < (q.life || 0)) { live = true; q.t += dt; q.vy -= 3.4 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const k = 1 - q.t / q.life; o.position.set(q.x, q.y, q.z); o.scale.setScalar(Math.max(0.001, q.s * Math.sqrt(Math.max(0, k)))); } else o.scale.setScalar(0.0001); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); } this.m.instanceMatrix.needsUpdate = true; if (!live) this.m.visible = false; }
}
