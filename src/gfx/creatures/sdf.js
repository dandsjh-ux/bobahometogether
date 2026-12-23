// Bodies as smooth-blended shapes: distance field → mesh (surface nets) → automatic bone weights.
import * as THREE from 'three';
const _e = new THREE.Euler(), _m = new THREE.Matrix4();

/** Ellipsoid: {p:[x,y,z], r:[x,y,z]|n, rot:[x,y,z]}. Capsule: {a, b, r:[ra,rb], sq:[x,z] squash}. Shared: k blend, bone name or [boneA, boneB] along a capsule,
 *  len fur length (m), m mirror to the other side, sub cut away. Bones ending in L swap to R when mirrored. */
export function compile(list) {
  const out = [];
  const swap = (b) => (Array.isArray(b) ? b.map(swap) : b.replace(/L(\d?)$/, 'R$1'));
  const push = (s, f) => {
    const o = { k: s.k ?? 0.06, bone: f < 0 ? swap(s.bone || 'hips') : s.bone || 'hips', len: s.len ?? 0.04, sub: !!s.sub, cap: !!s.a, tag: s.tag || '' };
    if (s.a) {
      const [ra, rb] = Array.isArray(s.r) ? s.r : [s.r, s.r]; Object.assign(o, { ax: s.a[0] * f, ay: s.a[1], az: s.a[2], bx: s.b[0] * f, by: s.b[1], bz: s.b[2], ra, rb });
      o.dx = o.bx - o.ax; o.dy = o.by - o.ay; o.dz = o.bz - o.az; o.dd = 1 / (o.dx * o.dx + o.dy * o.dy + o.dz * o.dz || 1);
      o.cx = (o.ax + o.bx) / 2; o.cy = (o.ay + o.by) / 2; o.cz = (o.az + o.bz) / 2; o.R = Math.hypot(o.dx, o.dy, o.dz) / 2 + Math.max(ra, rb);
    } else {
      const r = Array.isArray(s.r) ? s.r : [s.r, s.r, s.r]; Object.assign(o, { cx: s.p[0] * f, cy: s.p[1], cz: s.p[2], rx: 1 / r[0], ry: 1 / r[1], rz: 1 / r[2], R: Math.max(...r), rmin: Math.min(...r) });
      if (s.rot) { _m.makeRotationFromEuler(_e.set(s.rot[0], s.rot[1] * f, s.rot[2] * f)); const e = _m.elements; o.m = [e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10]]; }
    }
    out.push(o);
  };
  for (const s of list) { push(s, 1); if (s.m) push(s, -1); }
  return out;
}
let _h = 0;
function one(o, x, y, z) {
  if (o.cap) {
    const px = x - o.ax, py = y - o.ay, pz = z - o.az; let h = (px * o.dx + py * o.dy + pz * o.dz) * o.dd; h = h < 0 ? 0 : h > 1 ? 1 : h; _h = h;
    const qx = px - o.dx * h, qy = py - o.dy * h, qz = pz - o.dz * h; return Math.sqrt(qx * qx + qy * qy + qz * qz) - (o.ra + (o.rb - o.ra) * h);
  }
  let px = x - o.cx, py = y - o.cy, pz = z - o.cz;
  if (o.m) { const m = o.m, a = px * m[0] + py * m[1] + pz * m[2], b = px * m[3] + py * m[4] + pz * m[5], c = px * m[6] + py * m[7] + pz * m[8]; px = a; py = b; pz = c; }
  const ax = px * o.rx, ay = py * o.ry, az = pz * o.rz, k0 = Math.sqrt(ax * ax + ay * ay + az * az); if (k0 < 1e-5) return -o.rmin;
  const bx = ax * o.rx, by = ay * o.ry, bz = az * o.rz; return k0 * (k0 - 1) / Math.sqrt(bx * bx + by * by + bz * bz);
}
/** Signed distance of the whole body at a point. */
export function dist(S, x, y, z) {
  let d = 1e9;
  for (let i = 0; i < S.length; i++) {
    const o = S[i], dx = x - o.cx, dy = y - o.cy, dz = z - o.cz, lo = Math.sqrt(dx * dx + dy * dy + dz * dz) - o.R;
    if (o.sub) { if (lo > o.k) continue; const e = -one(o, x, y, z), h = o.k - Math.abs(d - e); d = Math.max(d, e) + (h > 0 ? h * h / (4 * o.k) : 0); continue; }
    if (lo > d + o.k) continue; const e = one(o, x, y, z), h = o.k - Math.abs(d - e); d = (d < e ? d : e) - (h > 0 ? h * h / (4 * o.k) : 0);
  }
  return d;
}
export function grad(S, x, y, z, out, e = 0.004) { const gx = dist(S, x + e, y, z) - dist(S, x - e, y, z), gy = dist(S, x, y + e, z) - dist(S, x, y - e, z), gz = dist(S, x, y, z + e) - dist(S, x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; out[0] = gx / l; out[1] = gy / l; out[2] = gz / l; return out; }
/** March from o along d until the surface. Returns the hit point or null. */
export function cast(S, o, d, max = 3, off = 0) { const l = Math.hypot(...d); let t = 0; for (let i = 0; i < 90 && t < max; i++) { const x = o[0] + d[0] / l * t, y = o[1] + d[1] / l * t, z = o[2] + d[2] / l * t, q = dist(S, x, y, z) - off; if (q < 0.0006) return [x, y, z]; t += q * 0.8; } return null; }

/** Mesh the field with cells of size h. bones: list of names. Returns arrays ready for a skinned geometry. */
export function mesh(S, h, bones, { wrap = 0.09, soft = 3 } = {}) {
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (const o of S) { if (o.sub) continue; const R = o.cap ? Math.max(o.ra, o.rb) : o.R; const a = o.cap ? [Math.min(o.ax, o.bx) - R, Math.min(o.ay, o.by) - R, Math.min(o.az, o.bz) - R, Math.max(o.ax, o.bx) + R, Math.max(o.ay, o.by) + R, Math.max(o.az, o.bz) + R] : [o.cx - R, o.cy - R, o.cz - R, o.cx + R, o.cy + R, o.cz + R]; x0 = Math.min(x0, a[0]); y0 = Math.min(y0, a[1]); z0 = Math.min(z0, a[2]); x1 = Math.max(x1, a[3]); y1 = Math.max(y1, a[4]); z1 = Math.max(z1, a[5]); }
  const mid = (x0 + x1) / 2, P = h * 2.2; x0 -= P; y0 -= P; z0 -= P; const B = 4, bx = Math.ceil((x1 + P - x0) / h / B), by = Math.ceil((y1 + P - y0) / h / B), bz = Math.ceil((z1 + P - z0) / h / B), nx = bx * B + 1, ny = by * B + 1, nz = bz * B + 1;
  x0 = mid - (nx - 1) * h / 2; // centred, so left and right halves match
  const V = new Float32Array(nx * ny * nz), sx = 1, sy = nx, sz = nx * ny, reach = h * B * 0.87 * 1.25 + h;
  V.fill(1);
  for (let k = 0; k < bz; k++) for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) {
    const c = dist(S, x0 + (i + 0.5) * B * h, y0 + (j + 0.5) * B * h, z0 + (k + 0.5) * B * h), far = Math.abs(c) > reach;
    for (let c2 = 0; c2 <= B; c2++) for (let b2 = 0; b2 <= B; b2++) for (let a2 = 0; a2 <= B; a2++) {
      const X = i * B + a2, Y = j * B + b2, Z = k * B + c2, q = X + Y * sy + Z * sz;
      if (far) { if (V[q] === 1) V[q] = c > 0 ? 9 : -9; } else if (V[q] === 1 || Math.abs(V[q]) === 9) V[q] = dist(S, x0 + X * h, y0 + Y * h, z0 + Z * h);
    }
  }
  const vi = new Int32Array(nx * ny * nz).fill(-1), pos = [], cn = [0, sx, sy, sx + sy, sz, sz + sx, sz + sy, sz + sx + sy];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const q = i + j * sy + k * sz; let m = 0; for (let c = 0; c < 8; c++) if (V[q + cn[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of E) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const va = V[q + cn[a]], vb = V[q + cn[b]], t = va / (va - vb); const ax = a & 1, ay = (a >> 1) & 1, az = a >> 2; X += ax + ((b & 1) - ax) * t; Y += ay + (((b >> 1) & 1) - ay) * t; Z += az + ((b >> 2) - az) * t; n++; }
    vi[q] = pos.length / 3; pos.push(x0 + (i + X / n) * h, y0 + (j + Y / n) * h, z0 + (k + Z / n) * h);
  }
  const N = pos.length / 3, nrm = new Float32Array(N * 3), g = [0, 0, 0];
  for (let it = 0; it < 2; it++) for (let i = 0; i < N; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; grad(S, x, y, z, g); const d = Math.max(-h * 0.5, Math.min(h * 0.5, dist(S, x, y, z))) * 0.9; pos[i * 3] = x - g[0] * d; pos[i * 3 + 1] = y - g[1] * d; pos[i * 3 + 2] = z - g[2] * d; if (it) { nrm[i * 3] = g[0]; nrm[i * 3 + 1] = g[1]; nrm[i * 3 + 2] = g[2]; } }
  const idx = [], quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; const D = (p, q) => (pos[p * 3] - pos[q * 3]) ** 2 + (pos[p * 3 + 1] - pos[q * 3 + 1]) ** 2 + (pos[p * 3 + 2] - pos[q * 3 + 2]) ** 2; if (D(a, c) < D(b, d)) f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); else f ? idx.push(a, b, d, b, c, d) : idx.push(a, d, b, b, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + j * sy + k * sz, s = V[q] < 0; if (s !== V[q + sx] < 0) quad(vi[q - sy - sz], vi[q - sz], vi[q], vi[q - sy], s); if (s !== V[q + sy] < 0) quad(vi[q - sx - sz], vi[q - sx], vi[q], vi[q - sz], s); if (s !== V[q + sz] < 0) quad(vi[q - sx - sy], vi[q - sy], vi[q], vi[q - sx], s);
  }
  // ---- weights: nearness to each shape, softened over the surface
  const nb = bones.length, bi = Object.fromEntries(bones.map((b, i) => [b, i])), W = new Float32Array(N * nb), solid = S.filter((o) => !o.sub), ds = new Float32Array(solid.length), hs = new Float32Array(solid.length);
  for (let i = 0; i < N; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; let mn = 1e9; for (let s = 0; s < solid.length; s++) { ds[s] = one(solid[s], x, y, z); hs[s] = _h; if (ds[s] < mn) mn = ds[s]; }
    let sum = 0; for (let s = 0; s < solid.length; s++) {
      const o = solid[s], d = ds[s] - mn; let w = 1 - d / wrap; if (w > 0) { w *= w; const b = o.bone; if (Array.isArray(b)) { const t = hs[s], u = t * t * (3 - 2 * t); W[i * nb + bi[b[0]]] += w * (1 - u); W[i * nb + bi[b[1]]] += w * u; } else W[i * nb + bi[b]] += w; sum += w; }
    }
    for (let b = 0; b < nb; b++) W[i * nb + b] /= sum;
  }
  const deg = new Uint8Array(N), adj = new Int32Array(N * 10); { const add = (a, b) => { for (let q = 0; q < deg[a]; q++) if (adj[a * 10 + q] === b) return; if (deg[a] < 10) adj[a * 10 + deg[a]++] = b; }; for (let t = 0; t < idx.length; t += 3) { const a = idx[t], b = idx[t + 1], c = idx[t + 2]; add(a, b); add(b, a); add(b, c); add(c, b); add(a, c); add(c, a); } }
  let src = W, dst = new Float32Array(N * nb); for (let it = 0; it < soft; it++) { for (let i = 0; i < N; i++) for (let b = 0; b < nb; b++) { let s = 0; const n = deg[i]; for (let q = 0; q < n; q++) s += src[adj[i * 10 + q] * nb + b]; dst[i * nb + b] = src[i * nb + b] * 0.45 + (s / (n || 1)) * 0.55; } [src, dst] = [dst, src]; }
  const si = new Uint8Array(N * 4), sw = new Float32Array(N * 4); for (let i = 0; i < N; i++) { let sum = 0; for (let c = 0; c < 4; c++) { let best = 0, bw = 0; for (let b = 0; b < nb; b++) if (src[i * nb + b] > bw) { bw = src[i * nb + b]; best = b; } src[i * nb + best] = 0; si[i * 4 + c] = best; sw[i * 4 + c] = bw; sum += bw; } for (let c = 0; c < 4; c++) sw[i * 4 + c] /= sum; }
  // ---- soft contact shade from the field itself
  const ao = new Float32Array(N); for (let i = 0; i < N; i++) { let a = 0; for (const [t, w] of [[0.03, 1], [0.07, 0.8], [0.14, 0.55]]) { const s = t * h / 0.026, d = dist(S, pos[i * 3] + nrm[i * 3] * s, pos[i * 3 + 1] + nrm[i * 3 + 1] * s, pos[i * 3 + 2] + nrm[i * 3 + 2] * s); a += w * Math.max(0, 1 - d / s); } ao[i] = Math.max(0, 1 - a * 0.62); }
  return { n: N, pos: new Float32Array(pos), nrm, idx: N > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), si, sw, ao, S, h, wrap };
}
/** Fur length at every vertex, blended from the shapes round it. Cheap to redo when only the lengths change. */
export function furLength(M, S) {
  const solid = S.filter((o) => !o.sub), ds = new Float32Array(solid.length), len = new Float32Array(M.n), r = M.wrap * 0.6;
  for (let i = 0; i < M.n; i++) { let mn = 1e9; for (let s = 0; s < solid.length; s++) { ds[s] = one(solid[s], M.pos[i * 3], M.pos[i * 3 + 1], M.pos[i * 3 + 2]); if (ds[s] < mn) mn = ds[s]; } let L = 0, w = 0; for (let s = 0; s < solid.length; s++) { let v = 1 - (ds[s] - mn) / r; if (v > 0) { v = v * v * v; L += v * solid[s].len; w += v; } } len[i] = L / w; }
  return len;
}
