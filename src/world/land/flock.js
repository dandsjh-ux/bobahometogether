// Hundreds of trees, hedges, bushes and flowers in a handful of draw calls. Each kind is one instanced mesh per level of detail,
// refilled every frame with only the ones the camera can see (or whose shadow might fall into view).
import * as THREE from 'three';
import { clamp } from '../../core/util.js';
import { L } from './shared.js';
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _f = new THREE.Frustum(), _v = new THREE.Matrix4();

export class Flock {
  constructor(group) { this.group = group; this.kinds = []; this.by = new Map(); this.nearR = 26; }
  /** o: {geo, far, mat, depth, items, near (metres of full detail), max (metres drawn), r (bounding radius), h (height of its middle), cast, fade (melt when hiding the bear), tint} */
  kind(id, o) {
    const n = o.items.length, K = { id, near: 26, max: 170, r: 1, h: 0.5, cast: false, receive: true, fade: false, ...o, n, m: new Float32Array(n * 16), c: new Float32Array(n * 3).fill(1), d: new Float32Array(n * 4), sph: new Float32Array(n * 4), k: new Float32Array(n).fill(1) };
    o.items.forEach((t, i) => { const s = Array.isArray(t.s) ? t.s : [t.s, t.s, t.s]; _m.compose(_p.set(t.x, t.y, t.z), _q.setFromEuler(_e.set(t.rx || 0, t.ry || 0, t.rz || 0)), _s.set(...s)); _m.toArray(K.m, i * 16); const q = Math.max(s[0], s[1], s[2]); K.sph.set([t.x, t.y + K.h * s[1], t.z, K.r * q], i * 4); K.d.set([1, 1, t.v ?? (i * 0.618) % 1, 0], i * 4); });
    const mk = (geo) => { const g = new THREE.BufferGeometry(); g.index = geo.index; for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); const cap = Math.max(1, n); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('iDat', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage)); const q = new THREE.InstancedMesh(g, o.mat, cap); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.count = 0; q.frustumCulled = false; q.castShadow = K.cast; q.receiveShadow = K.receive; if (o.depth) q.customDepthMaterial = o.depth; q.name = 'land:' + id; this.group.add(q); return q; };
    K.A = mk(o.geo); if (o.far) { K.B = mk(o.far); K.B.name += ':far'; K.B.castShadow = false; } this.kinds.push(K); this.by.set(id, K); return K;
  }
  /** Set colour and leaf state per item: fn(item, i) → {c: Color, leaf 0..1, twig 0..1, show} */
  tint(id, fn) { const K = this.by.get(id); if (!K) return; K.items.forEach((t, i) => { const o = fn(t, i); if (o.c) o.c.toArray(K.c, i * 3); K.d[i * 4 + 1] = o.leaf ?? 1; K.d[i * 4 + 3] = o.twig ?? 0; K.d[i * 4] = o.show === false ? 0 : 1; }); }
  cast(on) { for (const K of this.kinds) K.A.castShadow = K.cast && on; }
  update(cam, focus, dt, detail = 1) {
    _v.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _f.setFromProjectionMatrix(_v); const pl = _f.planes, cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, Ln = L.uLine.value, hide = Ln.w > 0; const bx = Ln.x - cx, by = Ln.y - cy, bz = Ln.z - cz, bl = Math.hypot(bx, by, bz) || 1;
    for (const K of this.kinds) {
      let a = 0, b = 0; const { n, sph, m, c, d, k, A, B } = K, nearR = K.near * detail, max = K.max * (B ? 1 : detail > 0.8 ? 1 : 0.72), Am = A.instanceMatrix.array, Ac = A.geometry.attributes.iCol.array, Ad = A.geometry.attributes.iDat.array, Bm = B?.instanceMatrix.array, Bc = B?.geometry.attributes.iCol.array, Bd = B?.geometry.attributes.iDat.array;
      for (let i = 0; i < n; i++) {
        const j = i * 4; if (!d[j]) continue; const x = sph[j], y = sph[j + 1], z = sph[j + 2], r = sph[j + 3], dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz; if (d2 > max * max) continue;
        const fx = x - focus.x, fz = z - focus.z, f2 = fx * fx + fz * fz, shade = K.cast && f2 < 340; if (!shade) { let out = false; for (let q = 0; q < 5; q++) { const P = pl[q]; if (P.normal.x * x + P.normal.y * y + P.normal.z * z + P.constant < -r) { out = true; break; } } if (out) continue; }
        // melt trees that stand between the camera and the bear
        let want = 1; if (K.fade && hide) { const dy = y - cy, t = (dx * bx + dy * by + dz * bz) / (bl * bl), dc = Math.hypot(dx, dy, dz); if (t < 0.97 && dc < bl + 3) { const ox = dx - bx * t, oy = dy - by * t, oz = dz - bz * t, off = Math.hypot(ox, oy * 0.8, oz); if ((t > -0.1 && off < r * 0.95 + 0.5 * (1 - t)) || dc < r + 1.4) want = 0.0; } }
        if (k[i] !== want) k[i] = clamp(k[i] + (want > k[i] ? dt : -dt) * 4.5);
        const D = Math.sqrt(d2); let near = 1; if (B) near = 1 - clamp((D - nearR) / 0.7);
        if (near > 0) { const o = a++; Am.set(m.subarray(i * 16, i * 16 + 16), o * 16); Ac[o * 3] = c[i * 3]; Ac[o * 3 + 1] = c[i * 3 + 1]; Ac[o * 3 + 2] = c[i * 3 + 2]; Ad[o * 4] = Math.min(near, 1) * k[i]; Ad[o * 4 + 1] = d[j + 1]; Ad[o * 4 + 2] = d[j + 2]; Ad[o * 4 + 3] = d[j + 3]; }
        if (B && near < 1) { const o = b++; Bm.set(m.subarray(i * 16, i * 16 + 16), o * 16); Bc[o * 3] = c[i * 3]; Bc[o * 3 + 1] = c[i * 3 + 1]; Bc[o * 3 + 2] = c[i * 3 + 2]; Bd[o * 4] = near > 0 ? near - 1 : 1; Bd[o * 4 + 1] = d[j + 3] ? 0.8 : d[j + 1]; Bd[o * 4 + 2] = d[j + 2]; Bd[o * 4 + 3] = d[j + 3]; }
      }
      push(A, a); if (B) push(B, b);
    }
  }
}
function push(M, n) { M.count = n; M.visible = n > 0; if (!n) return; const g = M.geometry; for (const [a, s] of [[M.instanceMatrix, 16], [g.attributes.iCol, 3], [g.attributes.iDat, 4]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true; } }
