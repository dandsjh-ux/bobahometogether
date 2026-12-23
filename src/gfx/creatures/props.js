// Things that go into paws. Handles run along +y, the business end is up and faces +z. Built once, then cloned.
import * as THREE from 'three';
import { Kit, MAT } from '../kit.js';
const W = '#b98350', D = '#8a5c3a', M = '#aab4bd', C = '#fff7e8', R = '#d9486e', G = '#5fa55a';
const shaft = (k, a, b, r = 0.017) => k.cyl(r, r * 1.1, b - a, { y: a, color: W });
const MAKE = {
  hoe: (k) => { shaft(k, -0.5, 0.42); k.box(0.17, 0.03, 0.12, { y: 0.40, z: 0.07, color: M, round: 0.01 }).cyl(0.026, 0.026, 0.06, { y: 0.37, color: D }); },
  can: (k) => { k.at({ y: -0.24, z: 0.06 }, (q) => q.cyl(0.095, 0.105, 0.17, { color: '#6fb0c8' }).torus(0.098, 0.012, { y: 0.165, rx: Math.PI / 2, color: '#4f8fa8' }).tube([[0, 0.05, 0.09], [0, 0.10, 0.17], [0, 0.20, 0.25]], 0.02, { color: '#6fb0c8' }).cyl(0.045, 0.022, 0.04, { y: 0.19, z: 0.25, rx: 0.8, color: '#4f8fa8' })).tube([[0, -0.08, 0.13], [0, 0.0, 0.05], [0, -0.03, -0.05], [0, -0.16, -0.05]], 0.013, { color: '#4f8fa8' }); },
  sickle: (k) => { shaft(k, -0.07, 0.09, 0.02); k.tube([[0, 0.08, 0], [0, 0.17, 0.02], [0, 0.26, 0.10], [0, 0.25, 0.21], [0, 0.18, 0.27]], 0.013, { color: M }); },
  axe: (k) => { shaft(k, -0.34, 0.24, 0.019); k.slab([[-0.02, -0.05], [0.12, -0.09], [0.15, 0], [0.12, 0.09], [-0.02, 0.05]], 0.026, { y: 0.19, ry: -Math.PI / 2, color: M, bevel: 0.008 }).box(0.045, 0.09, 0.05, { y: 0.145, color: R }); },
  hammer: (k) => { shaft(k, -0.10, 0.17, 0.017); k.cyl(0.034, 0.034, 0.13, { y: 0.17, z: -0.065, rx: Math.PI / 2, color: '#7f8a94' }); },
  rod: (k) => { shaft(k, -0.18, 0.12, 0.02); k.cyl(0.004, 0.013, 1.15, { y: 0.12, color: '#d9ab74' }).cyl(0.032, 0.032, 0.035, { x: 0.03, y: -0.02, rz: Math.PI / 2, color: R }); },
  nozzle: (k) => { k.cyl(0.026, 0.032, 0.17, { y: -0.09, color: '#c9963e' }).cyl(0.046, 0.026, 0.07, { y: 0.08, color: '#e3b557' }).cyl(0.036, 0.036, 0.02, { y: 0.135, color: '#8a6226' }).torus(0.034, 0.010, { y: -0.03, rx: Math.PI / 2, color: '#a87b2e' }).cyl(0.030, 0.034, 0.05, { y: -0.14, color: '#3f8f57' }); },
  spoon: (k) => { shaft(k, -0.10, 0.24, 0.012); k.ball(0.035, { y: 0.21, s: [1, 1.2, 0.45], color: W }); },
  book: (k) => { for (const s of [1, -1]) k.at({ rx: -0.55, ry: s * -0.28 }, (q) => q.box(0.15, 0.21, 0.016, { x: s * 0.078, y: -0.09, color: '#b8486a', round: 0.006 }).box(0.138, 0.19, 0.018, { x: s * 0.074, y: -0.08, z: -0.012, color: C, round: 0.006 })); },
  needle: (k) => k.cyl(0.006, 0.006, 0.26, { y: -0.10, color: '#d9ab74' }).ball(0.013, { y: -0.12, color: R }),
  knitting: (k) => { k.cyl(0.006, 0.006, 0.26, { y: -0.10, color: '#d9ab74' }); k.box(0.12, 0.17, 0.02, { x: 0.05, y: -0.17, rz: -0.9, color: R, round: 0.01 }).ball(0.05, { x: 0.10, y: -0.26, z: 0.06, color: '#e8839c' }); },
  snack: (k) => k.ball(0.052, { y: -0.02, z: 0.03, s: [1.1, 0.75, 1.1], color: '#d99a50', top: '#e8b878' }).ball(0.014, { y: 0.045, z: 0.03, color: R }),
  cup: (k) => k.lathe([[0, 0], [0.032, 0], [0.047, 0.03], [0.05, 0.075], [0.043, 0.075], [0.04, 0.03], [0, 0.02]], { y: -0.035, z: 0.045, color: C }).torus(0.02, 0.007, { x: -0.055, y: 0.005, z: 0.045, color: C }).cyl(0.043, 0.043, 0.004, { y: 0.026, z: 0.045, color: '#a8663a' }).torus(0.0495, 0.005, { y: 0.03, z: 0.045, rx: Math.PI / 2, color: G }),
  brush: (k) => { shaft(k, -0.05, 0.13, 0.009); k.cone(0.016, 0.045, { y: 0.13, color: R }); },
  palette: (k) => k.cyl(0.085, 0.085, 0.012, { rx: 0.3, color: '#d9ab74' }).ball(0.018, { x: 0.04, y: 0.01, z: 0.03, s: [1, 0.4, 1], color: R }).ball(0.018, { x: -0.03, y: 0.0, z: 0.045, s: [1, 0.4, 1], color: '#f4b740' }).ball(0.018, { x: 0.0, y: 0.02, z: -0.03, s: [1, 0.4, 1], color: '#7cbfe0' }),
  camera: (k) => k.box(0.16, 0.10, 0.06, { y: -0.05, color: '#5a4a44' }).box(0.16, 0.03, 0.062, { y: 0.03, color: '#d9ab74', round: 0.01 }).cyl(0.036, 0.04, 0.045, { y: -0.005, z: 0.03, rx: Math.PI / 2, color: '#33302e' }).box(0.03, 0.02, 0.03, { x: 0.05, y: 0.055, color: R, round: 0.008 }),
  groom: (k) => k.box(0.05, 0.13, 0.025, { y: -0.03, color: W, round: 0.012 }).box(0.04, 0.10, 0.03, { y: -0.015, z: 0.022, color: C, round: 0.004 }),
  reins: (k) => k.tube([[0, 0, 0], [0.06, -0.06, 0.20], [0.10, -0.04, 0.42]], 0.008, { color: D }),
  fiddle: (k) => k.at({ y: 0.02, z: -0.02 }, (q) => q.ball(0.07, { y: -0.16, s: [1, 1, 0.45], color: '#b5652f' }).ball(0.055, { y: -0.06, s: [1, 1, 0.45], color: '#b5652f' }).box(0.022, 0.20, 0.018, { y: 0.02, z: 0.02, color: '#4a2f24', round: 0.006 })),
  bow: (k) => k.cyl(0.006, 0.006, 0.42, { y: -0.12, color: D }).box(0.004, 0.38, 0.012, { y: -0.10, z: 0.014, color: C, round: 0 }),
};
const cache = new Map();
/** A fresh copy of a tool, sharing its geometry. rod has a child named 'tip' at the end of the line. */
export function prop(id) {
  if (!MAKE[id]) return null; if (!cache.has(id)) { const k = new Kit(); MAKE[id](k); const g = k.geo(); g.userData.shared = true; cache.set(id, g); }
  const m = new THREE.Mesh(cache.get(id), id === 'can' || id === 'cup' ? MAT.gloss : MAT.indoor); m.castShadow = true; m.userData.shared = true; const o = new THREE.Group(); o.add(m); if (id === 'rod') { const t = new THREE.Object3D(); t.name = 'tip'; t.position.y = 1.27; o.add(t); o.userData.tip = true; } return o;
}
