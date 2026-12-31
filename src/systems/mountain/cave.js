// Inside the old mine: a snug cave of glowing crystals, new things to dig out every morning, and a pond at the back where the rare fish live.
import * as THREE from 'three';
import { Grid } from '../../core/grid.js';
import { clamp, smooth, rng } from '../../core/util.js';
import { Shape, TOWN, h1, mix } from '../../world/buildings/shape.js';
import { lantern, crate, sign, barrel } from '../../world/buildings/parts.js';
import { halo } from '../festivals/stage.js';

export const POND = { x: 5.2, z: -4.2, rx: 4.6, rz: 3.2 }, DOOR = { x: -3, z: 9.2 };
const edge = (x, z) => { const a = Math.atan2(z, x), R = 11.4 + 0.8 * Math.sin(a * 3 + 1) + 0.5 * Math.sin(a * 7), q = Math.hypot(x, z * 1.16); return q - R; };
export const pondDist = (x, z) => (Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) - 1) * 3.4;
function land(x, z) { const p = pondDist(x, z); if (p < 0) return -0.75 * smooth(clamp(-p / 0.9)); const e = edge(x, z), top = 5.6 - 5 * smooth(clamp((z + 1) / 7)); return 0.05 * Math.sin(x * 1.3) * Math.sin(z * 1.1) * clamp(p) + (e > 0 ? top * smooth(clamp(e / 1.5)) + (h1(Math.round(x * 1.2), Math.round(z * 1.2)) - 0.5) * Math.min(1.1, e) * (top / 5.6) : 0); }

/** What a lump looks like from outside, and what is inside. */
export const KINDS = {
  rock: { label: 'Dig the rock', icon: 'stone' }, ore: { label: 'Dig the ore', icon: 'ore' }, crystal: { label: 'Dig the crystals', icon: 'crystal' }, mound: { label: 'Dig the mound', icon: 'oldcoin' }, glimmer: { label: 'What’s this?', icon: 'icediamond' },
};
function model(kind, seed) {
  const k = new Shape(), R = (i) => h1(i, seed), S = ['#8b86a8', '#9a94b6', '#77729a']; if (kind === 'mound') { for (let i = 0; i < 7; i++) k.puff(0.34 + R(i) * 0.16, { x: Math.cos(i * 0.9) * 0.36, y: 0.12, z: Math.sin(i * 0.9) * 0.36, d: 1, color: ['#8a6a55', '#9a785f', '#795b49'][i % 3] }); k.puff(0.42, { y: 0.34, d: 1, color: '#a07f64' }); for (let i = 0; i < 4; i++) k.cyl(0.09, 0.09, 0.03, { x: Math.cos(i * 1.7) * 0.4, y: 0.42 - (i % 2) * 0.12, z: Math.sin(i * 1.7) * 0.36 + 0.05, rx: 0.8, seg: 9, color: '#f0c24c', glow: -0.4 }); return k.geo(); }
  for (let i = 0; i < 6; i++) k.puff(0.4 + R(i) * 0.2, { x: Math.cos(i * 1.05 + seed) * 0.34 * (i ? 1 : 0), y: 0.26 + R(i + 9) * 0.14, z: Math.sin(i * 1.05 + seed) * 0.34 * (i ? 1 : 0), d: 1, color: S[i % 3], jit: 0.05 }); k.puff(0.42, { y: 0.56, d: 1, color: S[1] });
  if (kind === 'ore') for (let i = 0; i < 12; i++) { const a = i * 2.4; k.puff(0.09 + R(i + 3) * 0.05, { x: Math.cos(a) * 0.6, y: 0.22 + (i % 4) * 0.2, z: Math.sin(a) * 0.6, d: 0, color: i % 4 ? '#f0913f' : '#ffd27a', glow: -0.5 }); }
  if (kind === 'crystal' || kind === 'glimmer') { const C = kind === 'glimmer' ? ['#fff3b8', '#c9f6ff', '#ffe28a'] : [['#c79bf0', '#e0c2ff'], ['#f5a8c8', '#ffd0e2'], ['#8fe0f5', '#c9f6ff']][Math.floor(R(1) * 3)]; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.12 + (i / 9) * 0.45; k.cone(0.17, 1.15 - (i / 9) * 0.45, { x: Math.cos(a) * r, y: 0.52 - r * 0.4, z: Math.sin(a) * r, rx: Math.sin(a) * r * 1.5, rz: -Math.cos(a) * r * 1.5, seg: 6, color: C[i % C.length], glow: -0.85 }); } }
  return k.geo();
}

export class Cave {
  constructor(G) {
    this.G = G; this.group = new THREE.Group(); this.group.name = 'mine'; const g = (this.grid = new Grid(-13, -12, 26, 24, 0.5)); this.nodes = [];
    for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) { const x = g.x0 + (i + 0.5) * g.cell, z = g.z0 + (j + 0.5) * g.cell; if (edge(x, z) > -0.45 || pondDist(x, z) < 0.25) g.n[j * g.nx + i]++; }
    g.block('cart', { x: -7.6, z: 4.6, w: 1.5, d: 1.9, a: 0.3 }); g.block('crates', { x: 6.6, z: 5.8, r: 1.1 });
    this.pool = { spot: { x: 2.2, z: 0.6 }, stand: { x: 3.4, z: 0 }, to: { x: 4.8, z: -3.6 }, y: 0.02, wander: 1.2, cam: { yaw: 0.05, pitch: 0.66, dist: 8.6 } };
  }
  height(x, z) { return Math.max(0, pondDist(x, z) < 0 ? 0 : land(x, z)); }
  build() {
    if (this.built) return; this.built = true; const { group } = this, P = [], K = []; for (let z = -17; z <= 14.01; z += 0.62) { const a = [], b = []; for (let x = -19; x <= 19.01; x += 0.62) { const h = land(x, z), e = edge(x, z), w = pondDist(x, z); a.push([x, h, z]); b.push(e > 0 ? mix('#5d567e', '#837bab', clamp(h / 5) * 0.8 + h1(Math.round(x), Math.round(z)) * 0.25) : w < 0.5 ? mix('#4f7f92', '#8a7f9c', clamp(w * 2)) : mix('#b3a0b2', '#9787a0', h1(Math.round(x * 1.5), Math.round(z * 1.5)))); } P.push(a); K.push(b); }
    const gk = new Shape(); gk.grid(P, K); group.add(gk.mesh(TOWN(), { cast: false }));
    const k = new Shape(), r = rng(12); // crystals along the walls, bigger towards the back
    this.shine = []; for (let i = 0; i < 17; i++) { const a = Math.PI * (1.02 + (i / 16) * 0.96) + (r() - 0.5) * 0.1, R = 11.3 + r() * 0.6, x = Math.cos(a) * R, z = Math.sin(a) * R / 1.16, c = ['#c79bf0', '#8fe0f5', '#f5a8c8', '#9af0c8'][i % 4], s = 0.8 + r() * 0.9, y = land(x, z) * 0.55; for (let j = 0; j < 6; j++) k.cone(0.2 * s, (1.6 - j * 0.17) * s, { x: x + Math.cos(j * 1.9) * 0.3 * s, y, z: z + Math.sin(j * 1.9) * 0.3 * s, rz: -Math.cos(a) * -0.3 + Math.cos(j * 1.9) * -0.35, rx: 0.3 + Math.sin(j * 1.9) * 0.35, seg: 6, color: c, glow: -0.9 }); if (i % 2 === 0) { const q = halo(c, 4.4, 0.34); q.position.set(x * 0.95, y + 0.9, z * 0.95 + 0.4); group.add(q); this.shine.push(q); } }
    // timbers, rails, a cart and lanterns
    for (const [x, z] of [[-9, -3.6], [-3.4, -8], [10.2, 1.6]]) { const y = Math.max(0, land(x, z)); k.beam([x, y * 0.2, z], [x, 3.4, z], 0.26, { color: '#8a5c3a' }); lantern(k, { x: x + 0.28, y: 2.1, z: z + 0.3, s: 1.2 }); const q = halo('#ffc873', 3.6, 0.5); q.position.set(x + 0.28, 2.3, z + 0.35); group.add(q); this.shine.push(q); }
    k.beam([-9.2, 3.35, -3.6], [-3.2, 3.6, -8.2], 0.28, { color: '#7a5232' }); { const cv = new THREE.CatmullRomCurve3([[DOOR.x, 11.2], [DOOR.x - 0.4, 8.4], [-5.4, 6.4], [-7.3, 5], [-8.4, 2.6]].map(([x, z]) => new THREE.Vector3(x, 0.06, z))), side = (u, s) => { const p = cv.getPointAt(u), t = cv.getTangentAt(u); return [p.x - t.z * s, 0.06, p.z + t.x * s]; }; for (const s of [-0.42, 0.42]) k.tube(Array.from({ length: 14 }, (_, i) => side(i / 13, s)), 0.045, { color: '#6d7189', seg: 26, rad: 5 }); for (let i = 0; i < 15; i++) { const u = (i + 0.4) / 15, p = cv.getPointAt(u), t = cv.getTangentAt(u); k.box(1.25, 0.05, 0.17, { x: p.x, z: p.z, ry: Math.atan2(t.x, t.z), color: '#7a5232', jit: 0.1 }); } } { const q = halo('#dff0ff', 6, 0.5); q.material.depthTest = false; q.position.set(DOOR.x, 0.8, DOOR.z + 1.9); group.add(q); }
    k.at({ x: -7.6, z: 4.6, ry: 0.42 }, () => { k.at({ y: 0.32 }, () => { k.box(1.15, 0.7, 1.6, { color: '#8a5c3a', round: 0.08 }); k.box(1.28, 0.1, 1.74, { y: 0.66, color: '#6d7189' }); }); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(0.2, 0.2, 0.1, { x: a * 0.6 + 0.05, y: 0.22, z: b * 0.52, rz: 1.5708, seg: 11, color: '#4a4c60' }); for (let i = 0; i < 9; i++) k.puff(0.22, { x: (h1(i) - 0.5) * 0.8, y: 1.12 + h1(i, 2) * 0.12, z: (h1(i, 3) - 0.5) * 1.2, d: 1, color: ['#8b86a8', '#f0913f', '#8fe0f5'][i % 3], glow: i % 3 ? -0.4 : 0 }); });
    crate(k, 6.4, 6, { w: 0.9, h: 0.65, d: 0.7, ry: 0.3 }); crate(k, 7.2, 5.2, { w: 0.7, h: 0.5, d: 0.6, ry: -0.4 }); barrel(k, 5.8, 5.1, {}); lantern(k, { x: 6.4, y: 0.65, z: 6 }); { const q = halo('#ffc873', 2.6, 0.5); q.position.set(6.4, 0.9, 6); group.add(q); this.shine.push(q); }
    for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2; k.puff(0.24 + h1(i, 4) * 0.2, { x: POND.x + Math.cos(a) * (POND.rx + 0.25), y: 0.05, z: POND.z + Math.sin(a) * (POND.rz + 0.2), d: 1, color: '#77729a' }); } for (let i = 0; i < 10; i++) { const x = -10 + h1(i, 6) * 13, z = -7 + h1(i, 8) * 12; if (edge(x, z) > -0.9 || pondDist(x, z) < 0.6) continue; k.cyl(0.03, 0.04, 0.16, { x, z, seg: 5, color: '#efe6f5' }); k.cone(0.13, 0.13, { x, y: 0.14, z, seg: 8, color: '#7ff0d8', glow: -0.9 }); }
    sign(k, 'mine', { x: -6.2, y: 2.3, z: -5.72, w: 2.3, ry: 0.65 }); group.add(k.mesh());
    // the pond glows by itself
    const s = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.2832; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (POND.rx + 0.12), Math.sin(a) * (POND.rz + 0.12)); } this.water = new THREE.Mesh(new THREE.ShapeGeometry(s, 20).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float t; varying vec2 p; void main(){ float r = length(p/vec2(${(POND.rx + 0.12).toFixed(2)},${(POND.rz + 0.12).toFixed(2)})); float w = sin(p.x*3.1+t*.9+sin(p.y*2.3-t*.6)*1.4)*sin(p.y*3.7-t*.7+sin(p.x*1.9+t*.5)*1.2); vec3 c = mix(vec3(.10,.62,.66),vec3(.05,.27,.50),smoothstep(0.,1.,1.-r)); c = mix(c,vec3(.42,.95,.90),smoothstep(.55,.95,w)*.55); c = mix(c,vec3(.75,1.,.96),smoothstep(.93,1.,r)*.7); gl_FragColor = vec4(c,.93);
#include <colorspace_fragment>
}` })); this.water.position.set(POND.x, 0.015, POND.z); group.add(this.water); const q = halo('#5ff0e0', 9, 0.3); q.material.depthTest = false; q.position.set(POND.x, 0.8, POND.z - 0.5); group.add(q); this.shine.push(q);
    const N = 50, A = new Float32Array(N * 3); for (let i = 0; i < N; i++) { A[i * 3] = (Math.random() - 0.5) * 20; A[i * 3 + 1] = 0.3 + Math.random() * 3; A[i * 3 + 2] = (Math.random() - 0.5) * 17; } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(A, 3)); this.motes = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#bff6ff', size: 0.07, transparent: true, opacity: 0.8, depthWrite: false })); group.add(this.motes);
  }
  /** A fresh set of things to dig. The same for both players. got: what has gone already. */
  fill(got) {
    for (const n of this.nodes) { n.mesh?.removeFromParent(); n.mesh?.geometry.dispose(); n.halo?.removeFromParent(); this.grid.unblock(n.id); } this.nodes = []; const r = this.G.dayRng('mine'), kinds = ['rock', 'rock', 'rock', 'ore', 'ore', 'ore', 'crystal', 'crystal', 'crystal', 'mound', 'mound', r() < 0.5 ? 'rock' : 'crystal', r() < 0.65 ? 'glimmer' : 'ore'];
    for (let t = 0; t < 1200 && this.nodes.length < kinds.length; t++) { const x = (r() * 2 - 1) * 11, z = (r() * 2 - 1) * 9, q = r(); if (edge(x, z) > -1.5 || pondDist(x, z) < 1.3 || Math.hypot(x - DOOR.x, z - DOOR.z) < 3.2 || Math.hypot(x - this.pool.stand.x, z - this.pool.stand.z) < 2.2 || !this.grid.isFree(x, z) || this.nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 2.3)) continue; const i = this.nodes.length, id = 'dig' + i; this.nodes.push({ id, i, kind: kinds[i], x, z, ry: q * 6, gone: got.includes(id) }); }
    for (const n of this.nodes) if (!n.gone) this.grid.block(n.id, { x: n.x, z: n.z, r: 0.5 }); this.show();
  }
  show() { if (!this.built) return; for (const n of this.nodes) { if (n.gone || n.mesh) continue; n.mesh = new THREE.Mesh(model(n.kind, n.i), TOWN()); n.mesh.position.set(n.x, 0, n.z); n.mesh.rotation.y = n.ry; n.mesh.castShadow = n.mesh.receiveShadow = true; this.group.add(n.mesh); if (n.kind === 'glimmer') { n.halo = halo('#ffe9a0', 3, 0.6); n.halo.position.set(n.x, 0.8, n.z); this.group.add(n.halo); } } }
  gone(n) { if (n.gone) return; n.gone = true; this.grid.unblock(n.id); n.mesh?.removeFromParent(); n.mesh?.geometry.dispose(); n.mesh = null; n.halo?.removeFromParent(); n.halo = null; }
  update(dt, t) { if (!this.built) return; this.water.material.uniforms.t.value = t; this.shine.forEach((s, i) => { s.material.opacity = 0.32 + 0.07 * Math.sin(t * 1.3 + i * 1.7); }); this.motes.rotation.y = t * 0.02; this.motes.position.y = Math.sin(t * 0.5) * 0.2; for (const n of this.nodes) if (n.halo) n.halo.material.opacity = 0.45 + 0.2 * Math.sin(t * 3); }
}
