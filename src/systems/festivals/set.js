// The scenery round a stage: green, trees, toy houses, bunting, lanterns, sky and things that drift through the air.
import * as THREE from 'three';
import { Kit, MAT, patch, merge, paint } from '../../gfx/kit.js';
import { rng, lerp, smooth, clamp } from '../../core/util.js';
import { halo } from './stage.js';

const SKY = {
  day: ['#5fb7ea', '#a9dcf4', '#e8f6ef'], gold: ['#7fb4d8', '#ffd9a0', '#ffe9c4'], dusk: ['#4a4a94', '#c2789f', '#ffb98a'], night: ['#141c4c', '#2c3c80', '#5a66a8'], winter: ['#8fb7e0', '#cfe2f3', '#f3f4f2'],
};
const SEA = [
  { g: '#9fd267', g2: '#86bf55', far: '#8cc78b', leaf: ['#f7b7cb', '#f9cad8', '#a9d86f', '#f3a0bb'], bush: '#8ccb5b' },
  { g: '#74c052', g2: '#5fae47', far: '#6fb87a', leaf: ['#4f9f48', '#66b552', '#7cc25a', '#4a9450'], bush: '#5aa94c' },
  { g: '#cfab55', g2: '#bd9445', far: '#cf9d5c', leaf: ['#d9662f', '#e59a35', '#c9482f', '#eebb4d'], bush: '#c98a3a' },
  { g: '#eaf2fb', g2: '#dbe7f5', far: '#cfdcee', leaf: ['#5f8f78', '#6f9c86', '#57866f', '#7aa892'], bush: '#79a08f' },
];
const HOUSES = [[-17.5, -9.5, 0.75, 1.15, '#f6dfb8', '#d9694a'], [-10.5, -14.5, 0.4, 1.2, '#f3c9b2', '#6b8fb3'], [0.4, -17, 0, 1.3, '#fbeccb', '#c9553f'], [11, -14.8, -0.4, 1.15, '#cfe2c4', '#b0713f'], [18, -9.5, -0.8, 1.2, '#f6d3dc', '#7d6aa8']];
/** When a festival is held in the bears' own garden: their cottage, barn and coop stand behind, not the village. */
export const AT_HOME = { on: false }, OURS = [[-14, -11.5, 0.55, 0.95, '#c9553f', '#7d5a45'], [0.4, -13.2, 0, 1.45, '#fbeccb', '#8a6bb0'], [14.5, -12, -0.5, 0.85, '#f6dfb8', '#5FA55A']];
function skyDome(tod, clouds) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), S = SKY[tod] || SKY.day, gr = g.createLinearGradient(0, 0, 0, 290); gr.addColorStop(0, S[0]); gr.addColorStop(0.62, S[1]); gr.addColorStop(1, S[2]); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  const r = rng(5); if (clouds) for (let i = 0; i < 13; i++) { const x = i * 80 + r() * 40, y = 118 + r() * 95, s = 0.6 + r() * 0.8; g.fillStyle = tod === 'dusk' ? 'rgba(255,205,190,.55)' : tod === 'night' ? 'rgba(130,145,205,.28)' : 'rgba(255,255,255,.86)'; for (const [dx, dy, q] of [[0, 0, 20], [22, -9, 25], [48, -2, 21], [66, 5, 13], [-16, 6, 12]]) for (const o of [-1024, 0, 1024]) { g.beginPath(); g.ellipse(x + dx * s + o, y + dy * s, q * s, q * s * 0.72, 0, 0, 7); g.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })); m.renderOrder = -10; m.frustumCulled = false; return m;
}
export function starField(n = 420, r = 112, seed = 3) {
  const R = rng(seed), p = new Float32Array(n * 3), c = new Float32Array(n * 3), q = new THREE.Color(); for (let i = 0; i < n; i++) { const a = R() * Math.PI * 2, y = 0.08 + R() * 0.9, k = Math.sqrt(1 - y * y); p.set([Math.cos(a) * k * r, y * r, Math.sin(a) * k * r], i * 3); q.set(R.pick(['#fff', '#ffeecb', '#cfe0ff', '#ffdcd0'])).multiplyScalar(0.45 + R() * 0.55); c.set([q.r, q.g, q.b], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 2.6, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, depthWrite: false })); m.renderOrder = -9; m.frustumCulled = false; return m;
}
export function moon(size = 13, colour = '#fff3cf') {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = colour; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.globalAlpha = 0.16; g.fillStyle = '#c99a5a'; for (const [x, y, r] of [[92, 92, 26], [150, 70, 15], [168, 140, 30], [100, 168, 20], [66, 134, 12], [140, 196, 13]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const G = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, depthWrite: false })); s.scale.setScalar(size); const h = halo('#ffe9b4', size * 3.4, 0.5); h.renderOrder = -8; s.renderOrder = -7; G.add(h, s); return G;
}
/** One toy tree into a Kit. */
export function tree(k, x, z, s, season, r, { bare = false } = {}) {
  const C = SEA[season].leaf; k.at({ x, z, s, ry: r() * 6 }, () => {
    if (season === 3 && r() < 0.7 || bare) { k.cyl(0.1, 0.16, 0.7, { color: '#8a5f3f', seg: 7, noise: 0 }); for (let i = 0; i < 3; i++) k.cone(1.15 - i * 0.28, 1.15, { y: 0.5 + i * 0.68, seg: 9, color: C[i % 4], top: '#9dc3b0', noise: 0 }); return; }
    k.cyl(0.13, 0.22, 1.5, { color: '#8f6342', seg: 7, noise: 0 }); k.blob(0.95, { y: 1.15, seed: 1 + r() * 9, detail: 2, color: r.pick(C), noise: 0.02 }); k.blob(0.72, { x: 0.62, y: 1.05, z: 0.25, seed: r() * 9, detail: 2, color: r.pick(C), noise: 0.02 }); k.blob(0.68, { x: -0.6, y: 1.2, z: -0.1, seed: r() * 9, detail: 2, color: r.pick(C), noise: 0.02 }); k.blob(0.55, { x: 0.05, y: 2.0, seed: r() * 9, detail: 2, color: r.pick(C), noise: 0.02 });
  });
}
function house(k, w, x, z, ry, s, col, roof) {
  k.at({ x, z, ry, s }, () => { k.box(4, 2.6, 3.2, { color: col, round: 0.15, noise: 0 }); k.slab([[-2.5, 0], [2.5, 0], [0.2, 2.1], [-0.2, 2.1]], 3.8, { y: 2.5, color: roof, noise: 0, bevel: 0.08 }); k.box(0.6, 1.5, 0.6, { x: 1.2, y: 3.1, color: '#cbb9a4', noise: 0 }); k.box(0.9, 1.6, 0.12, { z: 1.62, x: -0.9, color: '#8a5c3a', round: 0.1, noise: 0 }); });
  w.at({ x, z, ry, s }, () => { w.box(0.9, 0.9, 0.1, { x: 0.85, y: 0.95, z: 1.6, color: '#9fc9dc', noise: 0 }); w.ball(0.36, { y: 3.2, z: 1.86, s: [1, 1, 0.2], color: '#9fc9dc', noise: 0 }); });
}
const TRI = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0.17, 0, 0, 0, -0.38, 0], 3)); g.setIndex([0, 2, 1]); g.computeVertexNormals(); return g; })();
/** Bunting from a to b ([x,y,z]). */
export function bunting(k, a, b, cols, { sag = 0.7, gap = 0.55, lamps } = {}) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * sag, lerp(a[2], b[2], t)], ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
  k.tube([0, 0.17, 0.34, 0.5, 0.66, 0.83, 1].map(at), 0.018, { color: '#fff7e8', rad: 4, noise: 0, shade: 0 }); const n = Math.floor(L / gap); for (let i = 1; i < n; i++) { const [x, y, z] = at(i / n); if (lamps && i % 2 === 0) lamps.ball(0.13, { x, y: y - 0.26, z, s: [1, 1.15, 1], color: cols[i % cols.length], noise: 0, shade: 0, seg: 9 }); else k.add(TRI, { x, y, z, ry, color: cols[i % cols.length], noise: 0, shade: 0 }); }
}
/** One warm paper lantern on a pole. */
export function pole(k, x, z, h = 3.2, col = '#d9ab74') { k.cyl(0.06, 0.08, h, { x, z, color: col, seg: 8, noise: 0 }); k.ball(0.12, { x, z, y: h - 0.05, color: '#F4B740', noise: 0 }); }

/**
 * Ready-made surroundings. o: {bunt:[colours], drift:'petal|leaf|snow|fly|ember|null', houses, lamps, trees, flowers, hill}
 * Returns {ground, lampGlow…} and adds everything to st.group.
 */
export function village(st, o = {}) {
  const { season, tod, group } = st, r = rng(o.seed ?? 11 + season), S = SEA[season], dark = tod === 'night' || tod === 'dusk', HS = AT_HOME.on ? OURS : HOUSES;
  group.add(skyDome(o.sky || (tod === 'winter' ? 'winter' : tod), true)); if (tod === 'night') group.add(starField()); if (o.moon) { const m = moon(o.moonSize || 13); m.position.set(...(o.moon === true ? [-26, 34, -88] : o.moon)); group.add(m); st.moon = m; }
  // ground
  const R = 76, g = new THREE.PlaneGeometry(R * 2, R * 2, 84, 84).rotateX(-Math.PI / 2), p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(S.g), b = new THREE.Color(S.g2), f = new THREE.Color(S.far), c = new THREE.Color(); if (dark && season !== 3) { const blue = new THREE.Color('#5a6bb0'), q = tod === 'night' ? 0.42 : 0.2; for (const z of [a, b, f]) z.lerp(blue, q); } if (dark && season !== 3) { const blue = new THREE.Color('#5a6bb0'), q = tod === 'night' ? 0.42 : 0.2; for (const z of [a, b, f]) z.lerp(blue, q); }
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const d0 = Math.hypot(x, z), kk = lerp(0.42, 1, clamp(d0 / R)); x *= kk; z *= kk; const d = Math.hypot(x, z), an = Math.atan2(z, x), hill = smooth((d - 15) / 34) * (5 + 3 * Math.sin(an * 5 + 1) + 2 * Math.sin(an * 9)) + smooth((d - 11) / 8) * 0.25; p.setXYZ(i, x, o.flat && z > -2 ? Math.min(hill, 0) : hill, z); const n = 0.5 + 0.5 * Math.sin(x * 0.9) * Math.cos(z * 0.7 + x * 0.2); c.copy(a).lerp(b, n * 0.6 + (d < 7 ? (Math.floor((x + 40) / 1.1) % 2 ? 0.25 : -0.1) : 0)); c.lerp(f, smooth((d - 14) / 30)); col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); const ground = new THREE.Mesh(g, MAT.paint); ground.receiveShadow = true; group.add(ground);
  // trees, bushes, houses
  const k = new Kit(), w = new Kit(), cloth = new Kit(), lamps = new Kit(); const H = (x, z) => { const d = Math.hypot(x, z), an = Math.atan2(z, x); return smooth((d - 15) / 34) * (5 + 3 * Math.sin(an * 5 + 1) + 2 * Math.sin(an * 9)); };
  if (o.trees !== false) for (let i = 0; i < 22; i++) { const an = -Math.PI * (0.02 + 0.96 * (i / 21)) + r() * 0.08, near = o.houses === false || !HS.some((q) => Math.abs(Math.atan2(q[1], q[0] / 1.15) - an) < 0.17), d = near ? 13 + r() * 5 : 22 + r() * 5, x = Math.cos(an) * d * 1.15, z = Math.sin(an) * d; k.at({ y: H(x, z) - 0.05 }, () => tree(k, x, z, 1.15 + r() * 0.8, season, r)); }
  for (let i = 0; i < 16; i++) { const an = -Math.PI * (i / 15) + r() * 0.2, d = 10.2 + r() * 2.4, x = Math.cos(an) * d * 1.2, z = Math.sin(an) * d; k.blob(0.45 + r() * 0.35, { x, y: -0.06, z, detail: 1, seed: r() * 9, color: r() < 0.3 ? S.leaf[i % 4] : S.bush, noise: 0.02 }); }
  if (o.houses !== false) HS.forEach(([x, z, ry, s, c1, c2]) => k.at({ y: H(x, z) - 0.2 }, () => w.at({ y: H(x, z) - 0.2 }, () => house(k, w, x, z, ry, s, c1, c2))));
  // bunting on poles across the back
  const cols = o.bunt || ['#D9486E', '#F4B740', '#7CBFE0', '#5FA55A', '#fff3dc']; if (o.bunt !== null) { const P = [[-9.5, -3.5], [-6.2, -7.2], [-1.8, -8.8], [2.8, -8.8], [7, -7], [10, -3.2]]; P.forEach(([x, z]) => pole(k, x, z)); for (let i = 0; i < P.length - 1; i++) bunting(cloth, [P[i][0], 3.15, P[i][1]], [P[i + 1][0], 3.15, P[i + 1][1]], cols, { lamps: o.lamps || dark ? lamps : null }); if (dark || o.lamps) P.forEach(([x, z]) => { const h = halo('#ffbf66', 2.6, dark ? 0.75 : 0.25); h.position.set(x, 3, z); group.add(h); }); }
  group.add(k.mesh(MAT.paint)); if (w.parts.length) group.add(w.mesh(MAT.glow, { cast: false })); if (cloth.parts.length) group.add(cloth.mesh(MAT.paint2, { cast: false })); if (lamps.parts.length) group.add(lamps.mesh(MAT.glow, { cast: false }));
  // grass tufts and little flowers round the edge
  if (o.flowers !== false) { const N = 260, tuft = new Kit(); for (let i = 0; i < 4; i++) tuft.cone(0.035, 0.24 + (i % 2) * 0.1, { x: Math.cos(i * 1.7) * 0.07, z: Math.sin(i * 1.7) * 0.07, rz: Math.cos(i * 1.7) * -0.3, rx: Math.sin(i * 1.7) * 0.3, seg: 3, color: S.g2, top: season === 3 ? '#ffffff' : S.g, noise: 0 }); const im = new THREE.InstancedMesh(tuft.geo(), MAT.sway, N), fl = new Kit(); fl.cyl(0.012, 0.012, 0.2, { seg: 3, color: '#6faa4a', noise: 0 }); for (let i = 0; i < 5; i++) fl.ball(0.05, { center: true, y: 0.22, x: Math.cos(i * 1.257) * 0.055, z: Math.sin(i * 1.257) * 0.055, seg: 5, color: '#ffffff', noise: 0, shade: 0 }); fl.ball(0.04, { center: true, y: 0.235, seg: 5, color: '#ffd65c', noise: 0, shade: 0 }); const fm = new THREE.InstancedMesh(fl.geo(), MAT.sway, N / 2); const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3(); const spot = () => { const an = r() * 7, d = 6.8 + r() * r() * 14; return [Math.cos(an) * d * 1.15, Math.sin(an) * d]; };
    for (let i = 0; i < N; i++) { const [x, z] = spot(); M.compose(ps.set(x, H(x, z), z), q.setFromEuler(e.set(0, r() * 6, 0)), sc.setScalar(0.8 + r() * 0.9)); im.setMatrixAt(i, M); } const FC = [['#fff', '#ffd9e6', '#ffe98f', '#e9b7e8'], ['#ff8a5c', '#fff', '#ffc933', '#8fb3f0'], ['#e8a33b', '#d9662f', '#f3d48a', '#b0713f'], ['#fff', '#eef5fb', '#dbe7f5', '#fff']][season], cc = new THREE.Color(); for (let i = 0; i < N / 2; i++) { const [x, z] = spot(); M.compose(ps.set(x, H(x, z), z), q.setFromEuler(e.set(0, r() * 6, 0)), sc.setScalar(season === 3 ? 0.001 : 0.8 + r() * 0.7)); fm.setMatrixAt(i, M); fm.setColorAt(i, cc.set(FC[i % 4])); } im.receiveShadow = fm.receiveShadow = true; group.add(im, fm); }
  if (o.drift) drift(st, o.drift, o.driftN);
  return { ground, H };
}
/** Petals, leaves, snow, fireflies or sparks that wander through the stage. */
export function drift(st, kind, n) {
  const D = { petal: { n: 70, s: 0.13, c: ['#ffc4d6', '#ffe3ec', '#f79ab8'], v: -0.55, w: 0.6 }, leaf: { n: 46, s: 0.19, c: ['#d9662f', '#eeb23d', '#c9482f', '#a8653a'], v: -0.7, w: 0.8 }, snow: { n: 170, s: 0.085, c: ['#ffffff'], v: -0.8, w: 0.35 }, fly: { n: 34, s: 0.1, c: ['#ffe98a', '#d8ff9a'], v: 0, w: 0.5, glow: true }, ember: { n: 24, s: 0.06, c: ['#ffb14a', '#ff7a3a'], v: 0.9, w: 0.3, glow: true } }[kind]; n = Math.round((n || D.n) * (st.calm ? 0.4 : 1));
  const m = new THREE.InstancedMesh(kind === 'snow' || D.glow ? new THREE.CircleGeometry(0.5, 7) : new THREE.PlaneGeometry(1, 0.7), D.glow || kind === 'snow' ? new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: !!D.glow, blending: D.glow ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !D.glow }) : new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), n), r = rng(9), c = new THREE.Color(), P = [], area = kind === 'ember' ? 1.2 : 11, top = kind === 'ember' ? 3 : 7.5; m.frustumCulled = false;
  for (let i = 0; i < n; i++) { P.push({ x: (r() * 2 - 1) * area, y: r() * top, z: (r() * 2 - 1) * area - (kind === 'ember' ? 0 : 1.5), a: r() * 7, b: r() * 7, k: 0.6 + r() * 0.8 }); m.setColorAt(i, c.set(r.pick(D.c))); }
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), po = new THREE.Vector3(); st.group.add(m);
  const f = (dt, t) => { for (let i = 0; i < n; i++) { const b = P[i]; b.y += D.v * b.k * dt; b.x += Math.sin(t * 0.9 + b.b) * D.w * dt; b.z += Math.cos(t * 0.7 + b.a) * D.w * 0.6 * dt; if (!D.v) b.y += Math.sin(t * 1.3 + b.a * 3) * 0.35 * dt; if (b.y < 0.02) { b.y = top; } if (b.y > top) b.y = 0.05; const k = D.glow ? D.s * (0.5 + 0.5 * Math.sin(t * 2.2 * b.k + b.a * 5)) : D.s * b.k; if (D.glow || kind === 'snow') q.copy(st.G.camera.quaternion); else q.setFromEuler(e.set(t * b.k + b.a, b.b + t * 0.6, t * 0.8 * b.k)); M.compose(po.set(b.x, b.y, b.z), q, sc.setScalar(k)); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; };
  st.on(f); f(0, 0); return { mesh: m, P };
}
export const SEASET = SEA;
