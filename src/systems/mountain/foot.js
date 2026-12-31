// The foot of the Snowy Mountain: the frozen river, a round lake, the old mine on the left and the start of the Tumble Run on the right.
// Its own place, with its own light. All numbers are metres from the middle of the clearing; north, towards the peak, is -z.
import * as THREE from 'three';
import { Grid } from '../../core/grid.js';
import { clamp, smooth, rng } from '../../core/util.js';
import { scatter } from '../../gfx/kit.js';
import { Shape, TOWN, O, h1, mix } from '../../world/buildings/shape.js';
import { sign, lamp, lantern, bench, bunting, rock, crate } from '../../world/buildings/parts.js';
import { halo } from '../festivals/stage.js';

export const SOUTH = 62, MINE = { x: -13, z: -13.4 }, GATE = { x: 10.5, z: -14.5 }, FIRE = { x: -1.5, z: -13 };
const LAKE = { x: 0, z: -2, rx: 8.6, rz: 6.6 };
/** Middle of the river at z. */
export const mid = (z) => 5.5 * Math.sin(z * 0.105) * smooth(clamp((z - 4) / 12));
/** Metres from the edge of the ice; below nought is on it. */
export function iceDist(x, z) { const q = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz), a = (q - 1) * Math.min(LAKE.rx, LAKE.rz), b = z > 0 ? Math.abs(x - mid(z)) - 2.9 : 99; return Math.min(a, b); }
/** How far outside the part where bears may walk. */
const out = (x, z) => { const a = Math.abs(x - mid(z)) - 7.4, b = Math.max(Math.abs(x) - 19.5, z - 9, -19 - z); return Math.max(0, Math.min(a + (z < 5 ? 50 : 0), b), z - SOUTH); };
const wave = (x, z) => 0.16 * Math.sin(x * 0.5 + z * 0.23) + 0.12 * Math.sin(z * 0.61 - x * 0.31);
/** Height of the snow, mountain and all. */
export function land(x, z) {
  const d = iceDist(x, z); if (d < 0) return Math.max(-0.45, d * 0.45); const bank = 0.42 * (1 - Math.exp(-d * 0.9)) + wave(x, z) * clamp((d - 1.5) / 4), o = out(x, z); let h = bank + 0.05 * o * o * (o < 6 ? 1 : 6 / o) + (o > 6 ? (o - 6) * 0.22 : 0) + (o > 1 ? (h1(Math.round(x / 2), Math.round(z / 2)) - 0.5) * Math.min(1.4, o * 0.12) : 0);
  const peak = (cx, cz, R, H, s) => { const q = Math.hypot((x - cx) * (1 + 0.1 * Math.sin(z * 0.09 + s)), (z - cz) * 1.1) / R; if (q > 1) return 0; const a = Math.atan2(z - cz, x - cx), k = 1 - q; return H * (Math.pow(k, 1.25) + 0.05 * k * Math.sin(a * 7 + s) + 0.035 * k * Math.sin(a * 13 + q * 9)); };
  if (z < -19) h = Math.max(h * 0.6, h + peak(4, -78, 62, 54, 1) * smooth(clamp((-19 - z) / 14)), h + peak(-46, -70, 44, 30, 3) * smooth(clamp((-19 - z) / 16)), h + peak(58, -72, 46, 27, 5) * smooth(clamp((-19 - z) / 16))); return h;
}
const iceMat = () => {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(9); g.fillStyle = '#b9dff0'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '240,251,255' : '140,196,226'},.16)`; g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 80, 20 + r() * 50, r() * 3, 0, 7); g.fill(); }
  g.lineCap = 'round'; for (let i = 0; i < 34; i++) { g.strokeStyle = `rgba(250,254,255,${0.25 + r() * 0.4})`; g.lineWidth = 1 + r() * 2; const x = r() * 512, y = r() * 512, R = 60 + r() * 220, a = r() * 6; g.beginPath(); g.arc(x, y, R, a, a + 0.4 + r() * 0.8); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 14); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshPhongMaterial({ map: t, shininess: 90, specular: 0x7f9fb5 });
};
export function fir(k, { h = 3.4, snow = 1, green = '#4c7d63' } = {}) { k.cyl(0.13, 0.2, h * 0.3, { seg: 6, color: '#6d4a34' }); for (let i = 0; i < 4; i++) { const y = h * (0.16 + i * 0.2), r = h * (0.31 - i * 0.062); k.cone(r, h * 0.34, { y, seg: 9, color: mix(green, '#2f5a4c', 0.35 - i * 0.1), top: '#7fae8c', ry: i * 0.5 }); if (snow) k.cone(r * 0.72, h * 0.2, { y: y + h * 0.145, seg: 9, color: '#f7fbff', top: '#ffffff', ry: i * 0.5 + 0.2, shade: 0.05 }); } }

export class Foot {
  constructor(G) {
    this.G = G; const group = (this.group = new THREE.Group()), g = (this.grid = new Grid(-24, -24, 48, SOUTH + 26, 0.5)); group.name = 'mountain'; this.built = false;
    for (let j = 0; j < g.nz; j++) for (let i = 0; i < g.nx; i++) if (out(g.x0 + (i + 0.5) * g.cell, g.z0 + (j + 0.5) * g.cell) > 0.1) g.n[j * g.nx + i]++;
    const B = (id, x, z, r) => g.block(id, { x, z, r }); g.block('mine', [{ x: MINE.x, z: MINE.z - 2.6, r: 2.7 }, { x: MINE.x - 2.9, z: MINE.z - 0.6, r: 1.5 }, { x: MINE.x + 2.9, z: MINE.z - 0.6, r: 1.5 }]); g.block('gate', [{ x: GATE.x - 2.3, z: GATE.z, r: 0.5 }, { x: GATE.x + 2.3, z: GATE.z, r: 0.5 }]); B('fire', FIRE.x, FIRE.z, 0.9); g.block('bench', { x: FIRE.x, z: FIRE.z - 2.1, w: 1.9, d: 0.7, a: 0 });
    const r = rng(41); this.firs = []; this.rocks = []; for (let i = 0; i < 900 && this.firs.length < 120; i++) { const x = (r() * 2 - 1) * 34, z = -24 + r() * (SOUTH + 34), o = out(x, z), d = iceDist(x, z); if (o > 16 || (o > 0.8 ? r() > 0.8 : d < 1.6 || r() > 0.14) || Math.hypot(x - GATE.x, z - GATE.z) < 6 || Math.hypot(x - MINE.x, z - MINE.z) < 6.4 || Math.hypot(x - FIRE.x, z - FIRE.z) < 4 || (z > SOUTH - 8 && Math.abs(x - mid(z)) < 4.4) || this.firs.some((q) => Math.hypot(q.x - x, q.z - z) < 1.9)) continue; const s = 0.7 + r() * 0.75; this.firs.push({ x, z, y: land(x, z) - 0.1, ry: r() * 6, s }); if (o < 1) B('fir' + i, x, z, 0.5); }
    for (let i = 0; i < 26; i++) { const x = (r() * 2 - 1) * 19, z = -18 + r() * 74, d = iceDist(x, z); if (d < 0.5 || Math.hypot(x - GATE.x, z - GATE.z) < 7 || Math.hypot(x - MINE.x, z - MINE.z) < 5 || out(x, z) > 2 || this.firs.some((q) => Math.hypot(q.x - x, q.z - z) < 1.4)) continue; const s = 0.35 + r() * 0.5; this.rocks.push({ x, z, s, i }); B('rock' + i, x, z, s); }
  }
  height(x, z) { return iceDist(x, z) < 0 ? 0 : Math.max(0, land(x, z)); }
  surface(x, z) { return iceDist(x, z) < 0 ? 'ice' : 'snow'; }
  /** The models are only made when somebody first comes here. */
  build() {
    if (this.built) return; this.built = true; const { group } = this, xs = [], zs = []; for (let x = -90; x <= 90; x += x > -13 && x < 13 ? 0.5 : Math.abs(x) < 21 ? 1 : 3) xs.push(x); for (let z = -118; z <= SOUTH + 18; z += z >= -21 && z < SOUTH + 4 ? 0.6 : 3) zs.push(z);
    const P = [], K = [], snow = '#f3f8fe', shade = '#cfdff0', stone = '#8b93ab', stoneD = '#6d7692'; for (const z of zs) { const a = [], b = []; for (const x of xs) { const h = land(x, z), e = 1.2, sl = Math.hypot(land(x + e, z) - h, land(x, z + e) - h) / e, far = z < -24; a.push([x, h, z]); b.push(far && sl > 0.95 ? mix(stoneD, stone, h1(Math.round(x / 3), Math.round(z / 3))) : mix(snow, shade, clamp(sl * 0.6 + (iceDist(x, z) < 0.7 ? 0.35 : 0)))); } P.push(a); K.push(b); }
    const gk = new Shape(); gk.grid(P, K); const ground = gk.mesh(TOWN(), { cast: false }); group.add(ground);
    const ig = new THREE.PlaneGeometry(26, 74, 1, 1).rotateX(-Math.PI / 2); const ice = new THREE.Mesh(ig, iceMat()); ice.position.set(0, -0.012, 26.5); ice.receiveShadow = true; group.add(ice);
    const fk = new Shape(); fir(fk); group.add(scatter(fk.geo(), TOWN(), this.firs));
    const k = new Shape(), y = (x, z) => this.height(x, z); for (const q of this.rocks) { rock(k, q.x, q.z, q.s, { y: y(q.x, q.z) - 0.1, color: '#8f97ad', seed: q.i }); k.puff(q.s * 0.8, { x: q.x, y: y(q.x, q.z) + q.s * 0.72, z: q.z, d: 1, s: [1, 0.4, 1], color: '#fbfdff' }); }
    // lamps show the way up the river
    this.lamps = []; for (const [z, s] of [[50, 1], [39, -1], [28, 1], [17, -1], [9.5, -1]]) { const x = mid(z) + s * 5; lamp(k, x, z, { y: y(x, z), h: 2.3 }); this.grid.block('lamp' + z, { x, z, r: 0.3 }); this.lamps.push([x, y(x, z) + 2.45, z]); } for (const [x, z] of [[MINE.x + 3.8, MINE.z + 1.2], [GATE.x - 3.6, GATE.z + 0.8], [5.2, -11.5]]) { lamp(k, x, z, { y: y(x, z), h: 2.3 }); this.grid.block('lamp' + x, { x, z, r: 0.3 }); this.lamps.push([x, y(x, z) + 2.45, z]); }
    this._mine(k, y(MINE.x, MINE.z)); this._gate(k, y(GATE.x, GATE.z)); this._fire(k, y(FIRE.x, FIRE.z));
    // the board that points home, at the bottom of the river
    { const x = mid(SOUTH - 5) + 4.2, z = SOUTH - 5; k.at({ x, y: y(x, z), z, ry: -0.35 }, () => { k.beam([0, 0, -0.05], [0, 1.9, -0.05], 0.16, { color: '#7a5232' }); sign(k, 'to_valley', { y: 1.2, w: 2.4, back: true }); }); this.grid.block('home', { x, z, r: 0.4 }); this.sign = { x, z }; }
    group.add(k.mesh()); this.glows = this.lamps.map(([x, h, z]) => { const s = halo('#ffb65a', 2.2, 0.4); s.position.set(x, h, z); group.add(s); return s; });
    // the fire, and snow in the air
    this.flames = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.2 - i * 0.045, 0.75 - i * 0.16, 7).translate(0, 0.35, 0), new THREE.MeshBasicMaterial({ color: ['#ff8a3a', '#ffc04a', '#fff0a8'][i], fog: false })); m.position.set(FIRE.x, y(FIRE.x, FIRE.z) + 0.12, FIRE.z + i * 0.06); group.add(m); return m; }); const hg = halo('#ffa24a', 5, 0.5); hg.position.set(FIRE.x, y(FIRE.x, FIRE.z) + 0.7, FIRE.z); group.add(hg); this.warm = hg;
    const N = 420, pg = new THREE.BufferGeometry(), A = new Float32Array(N * 3); for (let i = 0; i < N; i++) { A[i * 3] = Math.random() * 40; A[i * 3 + 1] = Math.random() * 16; A[i * 3 + 2] = Math.random() * 40; } pg.setAttribute('position', new THREE.BufferAttribute(A, 3)); this.snow = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, transparent: true, opacity: 0.9, depthWrite: false })); this.snow.frustumCulled = false; group.add(this.snow);
    // northern lights, on clear nights
    const v = []; const cols = []; const ix = []; for (let i = 0; i <= 60; i++) { const u = i / 60, x = (u - 0.5) * 190, z = -92 + Math.sin(u * 9) * 9; for (let j = 0; j < 3; j++) { v.push(x, 46 + j * 13 + Math.sin(u * 14) * 4, z); const c = new THREE.Color(['#3dffb0', '#58c8ff', '#b98aff'][j]).multiplyScalar([0.75, 0.4, 0][j] * (0.55 + 0.45 * Math.sin(u * 37))); cols.push(c.r, c.g, c.b); } if (i < 60) for (let j = 0; j < 2; j++) { const a = i * 3 + j; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); ag.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); ag.setIndex(ix); this.aurora = new THREE.Mesh(ag, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); group.add(this.aurora);
  }
  _mine(k, y) {
    k.at({ x: MINE.x, y, z: MINE.z, ry: 0.28 }, () => {
      const G3 = ['#7f88a2', '#8f98b1', '#6f7893']; for (let i = 0; i < 26; i++) { const a = Math.PI * (i / 25), R = 2.5 + h1(i, 2) * 0.8; k.puff(1.05 + h1(i) * 0.7, { x: Math.cos(a) * (R + 0.3), y: Math.sin(a) * (R + 0.1) * 0.95 + 0.2, z: -1 - h1(i, 5) * 1.5, d: 1, color: G3[i % 3], ry: i }); }
      for (let i = 0; i < 12; i++) k.puff(1.7, { x: (h1(i, 8) - 0.5) * 5.4, y: 0.6 + h1(i, 9) * 2, z: -3.4 - h1(i, 7) * 1.6, d: 1, color: G3[i % 3] }); for (let i = 0; i < 9; i++) { const a = Math.PI * (0.12 + (i / 8) * 0.76); k.puff(0.95, { x: Math.cos(a) * 2.8, y: Math.sin(a) * 2.9 + 0.75, z: -1.3, d: 1, s: [1.15, 0.45, 1], color: '#fbfdff' }); }
      k.plate(O.arch(2.7, 2.7, 0.6, 9), 0.05, { z: 0.2, color: '#221a30', shade: 0 }); for (const s of [-1, 1]) k.beam([s * 1.42, 0, 0.75], [s * 1.3, 2.5, 0.75], 0.3, { color: '#8a5c3a' }); k.beam([-1.75, 2.5, 0.75], [1.75, 2.5, 0.75], 0.34, { color: '#7a5232' }); sign(k, 'mine', { y: 2.72, z: 0.98, w: 2.5 }); lantern(k, { x: -1.02, y: 1.72, z: 0.95 }); lantern(k, { x: 1.02, y: 1.72, z: 0.95 });
      for (const s of [-1, 1]) k.beam([s * 0.42, 0.05, 0.3], [s * 0.42, 0.05, 3.3], 0.07, { color: '#5e6278' }); for (let i = 0; i < 6; i++) k.box(1.3, 0.06, 0.2, { z: 0.5 + i * 0.52, color: '#7a5232', jit: 0.1 });
      for (const [x, z, s, c] of [[-2.6, 0.5, 0.42, '#c79bf0'], [2.7, 0.3, 0.36, '#8fe0f5'], [2.35, 0.75, 0.22, '#f5a8c8']]) for (let i = 0; i < 4; i++) k.cone(s * 0.34, s * (1.5 - i * 0.2), { x: x + (i % 2) * s * 0.4, z: z + (i >> 1) * s * 0.35, rz: (i - 1.5) * 0.3, seg: 5, color: c, glow: -0.8 });
    }); const s = halo('#ffc873', 3.4, 0.5); s.position.set(MINE.x + 0.3, y + 1.9, MINE.z + 0.4); this.group.add(s); this.mineGlow = s;
  }
  _gate(k, y) {
    k.at({ x: GATE.x, y, z: GATE.z }, () => {
      for (const s of [-1, 1]) { k.cyl(0.17, 0.2, 4, { x: s * 2.3, color: '#fffaf0', seg: 9 }); for (let i = 0; i < 7; i++) k.torus(0.2, 0.05, { x: s * 2.3, y: 0.4 + i * 0.55, rx: 1.25, color: '#d9486e', seg: 10, rad: 4 }); k.puff(0.3, { x: s * 2.3, y: 4.1, d: 1, color: '#ffd24a', glow: -0.6 }); k.puff(0.5, { x: s * 2.3, y: 0.05, d: 1, s: [1, 0.5, 1], color: '#fbfdff' }); }
      sign(k, 'course', { y: 3.1, z: 0.05, w: 3.9 }); bunting(k, [-2.3, 3.05, 0.1], [2.3, 3.05, 0.1], { sag: 0.4, size: 0.28, n: 11 }); k.plate(O.star(0.42), 0.14, { y: 4.35, z: 0, color: '#ffce3d', glow: -0.8 }); crate(k, 3.3, 0.5, { w: 0.8, h: 0.55, d: 0.6 }); for (let i = 0; i < 5; i++) k.puff(0.2, { x: 3.15 + (i % 3) * 0.17, y: 0.6 + (i > 2 ? 0.14 : 0), z: 0.4 + (i % 2) * 0.2, d: 1, color: '#ffffff' });
    });
  }
  _fire(k, y) { k.at({ x: FIRE.x, y, z: FIRE.z }, () => { for (let i = 0; i < 8; i++) k.puff(0.19, { x: Math.cos(i * 0.785) * 0.62, y: 0.07, z: Math.sin(i * 0.785) * 0.62, d: 1, color: '#8f97ad' }); for (let i = 0; i < 3; i++) k.beam([Math.cos(i * 2.1) * 0.45, 0.05, Math.sin(i * 2.1) * 0.45], [-Math.cos(i * 2.1) * 0.3, 0.3, -Math.sin(i * 2.1) * 0.3], 0.13, { color: '#6d4a34', cyl: true }); bench(k, { z: -2.1 }); }); }
  update(dt, t, night, cam) {
    if (!this.built) return; this.flames.forEach((m, i) => { m.scale.set(1 + 0.12 * Math.sin(t * 9 + i), 0.9 + 0.22 * Math.sin(t * 11 + i * 2), 1); m.rotation.y = t * 2 + i; }); this.warm.material.opacity = 0.22 + night * 0.36 + 0.05 * Math.sin(t * 8); for (const s of this.glows) s.material.opacity = 0.04 + night * 0.38; this.mineGlow.material.opacity = 0.16 + night * 0.4;
    const A = this.snow.geometry.attributes.position, fall = this.G.state.settings.calm ? 0.5 : 1; for (let i = 0; i < A.count; i++) { let y = A.getY(i) - dt * (0.7 + (i % 5) * 0.12) * fall; if (y < 0) y += 16; A.setY(i, y); A.setX(i, A.getX(i) + Math.sin(t * 0.7 + i) * dt * 0.25); } A.needsUpdate = true; this.snow.position.set(cam.x - 20, cam.y - 1.5, cam.z - 24); this.aurora.visible = night > 0.55; if (this.aurora.visible) { this.aurora.material.opacity = (night - 0.55) * 1.7; this.aurora.position.x = Math.sin(t * 0.07) * 10; this.aurora.scale.y = 1 + 0.05 * Math.sin(t * 0.4); }
  }
}

