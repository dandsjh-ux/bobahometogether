// Builder for everything man-made outdoors. Extends the shared Kit with cheap bevelled shapes, glow, painted signs and one material,
// so a whole building (walls, lit windows, lettering) is a single mesh and a single draw call.
import * as THREE from 'three';
import { Kit, U, patch } from '../../gfx/kit.js';
import { atlas, SIGNS, WHITE } from './signs.js';

const _m = new THREE.Matrix4(), _n = new THREE.Matrix3(), _v = new THREE.Vector3(), _c = new THREE.Color();
const cols = new Map();
/** '#hex' or [r,g,b] (linear) → [r,g,b] linear */
export const rgb = (c) => { if (Array.isArray(c)) return c; if (!cols.has(c)) { _c.set(c); cols.set(c, [_c.r, _c.g, _c.b]); } return cols.get(c); };
export const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const lite = (c, k = 0.25) => mix(c, '#fff6e6', k);
export const deep = (c, k = 0.25) => mix(c, '#4a2f2a', k);
/** Quick repeatable 0..1 from numbers. */
export const h1 = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

/** The material: vertex paint x sign atlas, warm glow after dusk, snow and wet from the shared kit, and a dithered fade. */
export function townMat() {
  const uFade = { value: 1 }, m = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), {
    key: 'town', uniforms: { uFade, uAtlas: { get value() { return atlas(); } } },
    vertHead: 'attribute vec3 aFx; varying vec3 vFx;\n', vert: 'vFx = aFx;',
    fragHead: `uniform float uFade; uniform sampler2D uAtlas; varying vec3 vFx;
      float bay2(vec2 a){ a = floor(a); return fract(a.x*.5+a.y*a.y*.75); } float bay4(vec2 a){ return bay2(.5*a)*.25+bay2(a); }\n`,
    frag: `if (uFade < .995 && bay4(gl_FragCoord.xy)+.03 > mix(.16,1.,uFade)) discard;
      diffuseColor.rgb *= texture2D(uAtlas, vFx.yz).rgb;
      diffuseColor.rgb *= 1.+.045*sin(vWP.x*2.9+1.7*sin(vWP.y*2.1+vWP.z))*sin(vWP.z*2.6+vWP.y*3.3+1.3*sin(vWP.x*1.7));\n`,
  });
  const old = m.onBeforeCompile; m.onBeforeCompile = (s) => { old(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += abs(vFx.x)*uNight*(vFx.x > 0. ? vec3(1.,.70,.33)*1.2 : vColor.rgb*1.5);'); };
  m.userData.fade = uFade; return m;
}
let shared = null; export const TOWN = () => (shared ??= townMat());

const geos = new Map(); const memo = (key, f) => { let g = geos.get(key); if (!g) geos.set(key, (g = f())); return g; };
function mk(pos, nor, idx, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g; }
/** Box with cut corners and shared normals: 44 triangles, looks rounded. */
function chamfer(w, h, d, b) {
  const H = [w / 2, h / 2, d / 2], pos = [], nor = [], idx = [], id = {};
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) for (const p of [-1, 1]) for (const q of [-1, 1]) { const v = [0, 0, 0], n = [0, 0, 0], u = (a + 1) % 3, t = (a + 2) % 3; v[a] = s * H[a]; v[u] = p * (H[u] - b); v[t] = q * (H[t] - b); n[a] = s; const sg = [0, 0, 0]; sg[a] = s; sg[u] = p; sg[t] = q; id[a + '|' + sg] = pos.length / 3; pos.push(v[0], v[1] + H[1], v[2]); nor.push(...n); }
  const at = (a, sg) => id[a + '|' + sg], P = (i) => [pos[i * 3], pos[i * 3 + 1] - H[1], pos[i * 3 + 2]];
  const tri = (a, b2, c) => { const A = P(a), B = P(b2), C = P(c), e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; idx.push(...(n[0] * (A[0] + B[0] + C[0]) + n[1] * (A[1] + B[1] + C[1]) + n[2] * (A[2] + B[2] + C[2]) > 0 ? [a, b2, c] : [a, c, b2])); };
  const quad = (a, b2, c, e) => { tri(a, b2, c); tri(a, c, e); };
  const S = [-1, 1];
  for (let a = 0; a < 3; a++) { const u = (a + 1) % 3, t = (a + 2) % 3; for (const s of S) { const f = (p, q) => { const g = [0, 0, 0]; g[a] = s; g[u] = p; g[t] = q; return at(a, g); }; quad(f(-1, -1), f(1, -1), f(1, 1), f(-1, 1)); }
    for (const p of S) for (const q of S) { const f = (ax, r) => { const g = [0, 0, 0]; g[a] = r; g[u] = p; g[t] = q; return at(ax, g); }; quad(f(u, -1), f(u, 1), f(t, 1), f(t, -1)); } }
  for (const x of S) for (const y of S) for (const z of S) tri(at(0, [x, y, z]), at(1, [x, y, z]), at(2, [x, y, z]));
  return mk(pos, nor, idx);
}
const area = (pts) => { let a = 0; for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], [p, q] = pts[(i + 1) % pts.length]; a += x * q - p * y; } return a / 2; };
const ccw = (pts) => (area(pts) < 0 ? pts.slice().reverse() : pts);
/** outward unit normals of an anticlockwise outline, at corners */
function outs(pts) { const n = pts.length; return pts.map((p, i) => { const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], e = [p[0] - a[0], p[1] - a[1]], f = [b[0] - p[0], b[1] - p[1]], le = Math.hypot(...e) || 1, lf = Math.hypot(...f) || 1; let x = e[1] / le + f[1] / lf, y = -e[0] / le - f[0] / lf; const l = Math.hypot(x, y) || 1; x /= l; y /= l; const c = Math.max(0.35, x * (e[1] / le) + y * (-e[0] / le)); return [x, y, 1 / c]; }); }
/** Flat outline with soft edges, facing +z, centred on z. sharp: keep corner shading crisp (walls). */
function plateGeo(pts, depth, b, sharp) {
  pts = ccw(pts); const n = pts.length, o = outs(pts), pos = [], nor = [], idx = [], inn = pts.map((p, i) => [p[0] - o[i][0] * b * o[i][2], p[1] - o[i][1] * b * o[i][2]]), z = depth / 2;
  const F = pos.length / 3; for (const p of inn) { pos.push(p[0], p[1], z); nor.push(0, 0, 1); } const B = pos.length / 3; for (const p of inn) { pos.push(p[0], p[1], -z); nor.push(0, 0, -1); }
  const T = THREE.ShapeUtils.triangulateShape(inn.map((p) => new THREE.Vector2(...p)), []); for (const [a, c, d] of T) { const [A, C, D] = [inn[a], inn[c], inn[d]]; const ok = (C[0] - A[0]) * (D[1] - A[1]) - (D[0] - A[0]) * (C[1] - A[1]) > 0; idx.push(F + a, F + (ok ? c : d), F + (ok ? d : c), B + a, B + (ok ? d : c), B + (ok ? c : d)); }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, e = [pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]], l = Math.hypot(...e) || 1, en = [e[1] / l, -e[0] / l]; const ni = sharp ? en : o[i], nj = sharp ? en : o[j], k = pos.length / 3;
    pos.push(...pts[i], z - b, ...pts[j], z - b, ...pts[i], -z + b, ...pts[j], -z + b); nor.push(ni[0], ni[1], 0, nj[0], nj[1], 0, ni[0], ni[1], 0, nj[0], nj[1], 0);
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); if (b) idx.push(F + i, k, F + j, F + j, k, k + 1, B + i, B + j, k + 2, B + j, k + 3, k + 2);
  }
  return mk(pos, nor, idx);
}
/** Picture-frame round an outline: grows outwards by w. */
function frameGeo(pts, w, depth) {
  pts = ccw(pts); const n = pts.length, o = outs(pts), out = pts.map((p, i) => [p[0] + o[i][0] * w * o[i][2], p[1] + o[i][1] * w * o[i][2]]), pos = [], nor = [], idx = [], z = depth;
  for (let i = 0; i < n; i++) { const a = pts[i], b = out[i], q = o[i], m = [a[0] + (b[0] - a[0]) * 0.75, a[1] + (b[1] - a[1]) * 0.75]; pos.push(a[0], a[1], 0, a[0], a[1], z, m[0], m[1], z, b[0], b[1], z * 0.7, b[0], b[1], 0); nor.push(-q[0], -q[1], 0, 0, 0, 1, q[0] * 0.3, q[1] * 0.3, 0.95, q[0], q[1], 0.2, q[0], q[1], 0); }
  for (let i = 0; i < n; i++) { const a = i * 5, b = ((i + 1) % n) * 5; for (let k = 0; k < 4; k++) idx.push(a + k, a + k + 1, b + k, b + k, a + k + 1, b + k + 1); }
  return mk(pos, nor, idx);
}
/** One roof tile: x across (-.5...5), y up the slope (0..1), z out. */
const tileGeo = (round) => memo('tile' + round, () => {
  const pos = [], nor = [], idx = [], N = round ? 5 : 1, rim = []; for (let i = 0; i <= N; i++) { const a = Math.PI + (Math.PI * i) / N; rim.push(round ? [Math.cos(a) * 0.5, 0.42 + Math.sin(a) * 0.42] : [i - 0.5, 0]); } rim.push([0.5, 1.1], [-0.5, 1.1]);
  const Z = (y) => 1 - y * 0.85; for (const [x, y] of rim) { pos.push(x, y, Z(y)); const l = Math.hypot(x * 0.7, 0.25, 1); nor.push((x * 0.7) / l, -0.25 / l, 1 / l); } for (let i = 1; i < rim.length - 1; i++) idx.push(0, i, i + 1);
  for (let i = 0; i < N; i++) { const a = rim[i], b = rim[i + 1], k = pos.length / 3, l = Math.hypot(b[1] - a[1], b[0] - a[0]), n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; pos.push(...a, Z(a[1]), ...b, Z(b[1]), ...a, Z(a[1]) - 1.1, ...b, Z(b[1]) - 1.1); for (let q = 0; q < 4; q++) nor.push(n[0], n[1], 0.15); idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  return mk(pos, nor, idx);
});
const puffGeo = (r, d) => memo(`p${r},${d}`, () => { const g = new THREE.IcosahedronGeometry(r, d), p = g.attributes.position, map = new Map(), pos = [], nor = [], idx = []; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], key = v.map((q) => Math.round(q * 1e4)).join(); if (!map.has(key)) { map.set(key, pos.length / 3); pos.push(...v); nor.push(v[0] / r, v[1] / r, v[2] / r); } idx.push(map.get(key)); } return mk(pos, nor, idx); });

// ---------- outlines [[x,y]…], standing on y = 0 unless said otherwise
export const O = {
  rect: (w, h) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]],
  soft: (w, h, r = 0.1, n = 3) => { const p = []; for (const [cx, cy, a] of [[w / 2 - r, r, -Math.PI / 2], [w / 2 - r, h - r, 0], [-w / 2 + r, h - r, Math.PI / 2], [-w / 2 + r, r, Math.PI]]) for (let i = 0; i <= n; i++) { const t = a + (i / n) * (Math.PI / 2); p.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return p; },
  arch: (w, h, k = 1, n = 8) => { const r = w / 2, p = [[-r, 0], [r, 0]]; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; p.push([Math.cos(a) * r, h - r * k + Math.sin(a) * r * k]); } return p; },
  round: (r, n = 14, cy = r) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r]),
  heart: (s, n = 16) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [(Math.sin(t) ** 3) * s * 0.5, ((13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 32) * s + s * 0.52]; }),
  star: (r, k = 5, inner = 0.45) => Array.from({ length: k * 2 }, (_, i) => { const a = Math.PI / 2 + (i / (k * 2)) * Math.PI * 2, q = i % 2 ? r * inner : r; return [Math.cos(a) * q, Math.sin(a) * q]; }),
  tri: (w, h) => [[-w / 2, h], [0, 0], [w / 2, h]],
  gable: (w, h, rise) => [[-w / 2, 0], [w / 2, 0], [w / 2, h], [0, h + rise], [-w / 2, h]],
  fish: (L) => [[0.5, 0], [0.42, 0.1], [0.25, 0.19], [0.02, 0.2], [-0.2, 0.1], [-0.33, 0.03], [-0.5, 0.17], [-0.45, 0], [-0.5, -0.17], [-0.33, -0.03], [-0.2, -0.1], [0.02, -0.2], [0.25, -0.17], [0.42, -0.08]].map(([x, y]) => [x * L, y * L]),
};

export class Shape extends Kit {
  constructor() { super(); this.pos = []; this.nor = []; this.col = []; this.fx = []; this.idx = []; this.seq = 0; }
  get count() { return this.pos.length / 3; }
  get tris() { return this.idx.length / 3; }
  _mat(o) { return o.m || super._mat(o); }
  /** Extra options over Kit: glow (0..1 warm at night, negative = its own colour), sign (id in the atlas, needs uv), jit (brightness jitter per piece), keep. */
  add(geo, o = {}) {
    const M = _m.copy(this.stack[this.stack.length - 1]).multiply(this._mat(o)); _n.getNormalMatrix(M); const flip = M.determinant() < 0, p = geo.attributes.position, n = geo.attributes.normal, base = this.count, { pos, nor, col, fx, idx } = this;
    if (!geo.boundingBox) geo.computeBoundingBox(); const y0 = geo.boundingBox.min.y, H = geo.boundingBox.max.y - y0 || 1; let c = rgb(o.color || '#ffffff'); const t = o.top && rgb(o.top), shade = o.shade ?? 0.16, noise = o.noise ?? 0.02, kc = o.keep && geo.attributes.color; const J = o.jit ? 1 + (h1(++this.seq, 3.7) - 0.5) * 2 * o.jit : 1;
    const g = o.glow || 0, S = o.sign && SIGNS[o.sign], uv = S && geo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i); _v.set(x, y, z).applyMatrix4(M); pos.push(_v.x, _v.y, _v.z); _v.set(n.getX(i), n.getY(i), n.getZ(i)).applyMatrix3(_n).normalize(); nor.push(_v.x, _v.y, _v.z);
      const u = (y - y0) / H, k = (1 - shade * (1 - u) * (1 - u) + (noise ? (h1(x, y, z) - 0.5) * 2 * noise : 0)) * J; let a = kc ? [kc.getX(i), kc.getY(i), kc.getZ(i)] : c;
      if (t) a = [a[0] + (t[0] - a[0]) * u, a[1] + (t[1] - a[1]) * u, a[2] + (t[2] - a[2]) * u]; col.push(a[0] * k, a[1] * k, a[2] * k);
      fx.push(g, uv ? S.u0 + (S.u1 - S.u0) * uv.getX(i) : WHITE[0], uv ? S.v0 + (S.v1 - S.v0) * uv.getY(i) : WHITE[1]);
    }
    const I = geo.index, m = I ? I.count : p.count; for (let i = 0; i < m; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; idx.push(base + a, base + (flip ? d : b), base + (flip ? b : d)); }
    return this;
  }
  box(w, h, d, o = {}) { const r = Math.min(o.round ?? 0.04, w / 2.05, h / 2.05, d / 2.05); return this.add(memo(`b${w},${h},${d},${r}`, () => (r > 0.004 ? chamfer(w, h, d, r) : new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0))), o); }
  /** Outline [[x,y]…] pushed out by depth, soft edges. */
  plate(pts, depth, o = {}) { return this.add(plateGeo(pts, depth, o.bevel ?? Math.min(0.03, depth / 3), o.sharp), o); }
  frame(pts, w, depth, o = {}) { return this.add(frameGeo(pts, w, depth), o); }
  /** Soft round lump, few triangles. centre-placed. d: 0 (20 triangles) or 1 (80). */
  puff(r, o = {}) { return this.add(puffGeo(r, o.d ?? 0), o); }
  /** Bar from a to b, w wide (d deep). */
  beam(a, b, w = 0.12, o = {}) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); const m = new THREE.Matrix4().compose(A, q, new THREE.Vector3(1, 1, 1)); if (o.cyl) return this.cyl(o.rt ?? w, w, L, { seg: 7, ...o, m }); return this.box(w, L, o.deep ?? w, { round: 0.025, ...o, m }); }
  rope(pts, r = 0.02, o = {}) { return this.tube(pts, r, { rad: 4, seg: pts.length * 3, ...o }); }
  /** Flat picture or lettering facing +z, base-centred. */
  pic(sign, w, h, o = {}) { return this.add(memo(`q${w},${h}`, () => new THREE.PlaneGeometry(w, h).translate(0, h / 2, 0)), { shade: 0, noise: 0, ...o, sign }); }
  tile(m, round, o) { return this.add(tileGeo(round), { ...o, m }); }
  /** Raw surface: points grid [rows][cols] = [x,y,z], colours likewise; smooth normals. */
  grid(P, C, { closed = false, glow = 0 } = {}) {
    const R = P.length, K = P[0].length, pos = [], idx = []; for (const row of P) for (const p of row) pos.push(...p); const K1 = closed ? K : K - 1; for (let i = 0; i < R - 1; i++) for (let j = 0; j < K1; j++) { const a = i * K + j, b = i * K + ((j + 1) % K), c = a + K, d = b + K; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C.flat().flatMap((c) => rgb(c)), 3)); g.setIndex(idx); g.computeVertexNormals(); return this.add(g, { keep: true, shade: 0, noise: 0.015, glow });
  }
  /** Like grid, with the painted straw picture mirrored over every cell. */
  straw(P, C, closed = true) { const a = this.count; this.grid(P, C, { closed }); const S = SIGNS.straw, K = P[0].length; for (let i = 0; i < P.length; i++) for (let j = 0; j < K; j++) { const q = (a + i * K + j) * 3; this.fx[q + 1] = i % 2 ? S.u1 : S.u0; this.fx[q + 2] = j % 2 ? S.v1 : S.v0; } return this; }
  /** Hand-made crookedness: bends everything added since `from` by a slow wave, more higher up. */
  wobble(amp = 0.05, seed = 1, from = 0) { const p = this.pos; for (let i = from * 3; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], k = amp * Math.min(1, Math.max(0, y) / 2.2); p[i] += k * Math.sin(y * 0.62 + seed * 1.7 + z * 0.21); p[i + 2] += k * 0.8 * Math.sin(y * 0.55 + seed * 2.9 + x * 0.23); p[i + 1] += k * 0.8 * Math.sin(x * 0.44 + seed * 0.8) * Math.cos(z * 0.35 + seed); } return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3)); g.setAttribute('aFx', new THREE.Float32BufferAttribute(this.fx, 3)); g.setIndex(this.idx); return g; }
  mesh(mat = TOWN(), { cast = true, receive = true } = {}) { const m = new THREE.Mesh(this.count ? this.geo() : new THREE.BufferGeometry(), mat); m.castShadow = cast; m.receiveShadow = receive; return m; }
}
export { U };
