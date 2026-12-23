// Eyes, brows, mouth and nose: patches laid over the head so they follow its curve, drawn by the face shader.
import * as THREE from 'three';
import { cast, grad } from './sdf.js';
const V = (a) => new THREE.Vector3(...a);
function patch(S, c, dir, r, part, off, n, lift, bulge, out) {
  const d = V(dir).normalize(), right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(right), base = out.pos.length / 3, g = [0, 0, 0], ctr = V(c);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, o = ctr.clone().addScaledVector(right, u * r).addScaledVector(up, v * r).addScaledVector(d, r * 1.6); let p = cast(S, [o.x, o.y, o.z], [-d.x, -d.y, -d.z], r * 4); if (!p) p = o.addScaledVector(d, -r * 1.9).toArray();
    grad(S, p[0], p[1], p[2], g); const h = bulge * Math.sqrt(1 - Math.min(1, u * u + v * v)); p = [p[0] + g[0] * lift + d.x * h, p[1] + g[1] * lift + d.y * h, p[2] + g[2] * lift + d.z * h];
    out.pos.push(p[0] - off[0], p[1] - off[1], p[2] - off[2]); const nn = V(g).addScaledVector(right, u * bulge / r * 0.9).addScaledVector(up, v * bulge / r * 0.9).normalize(); out.nrm.push(nn.x, nn.y, nn.z); out.uv.push(u * 1.42, v * 1.42); out.part.push(part);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i, b = a + 1, e = a + n + 1, f = e + 1; out.idx.push(a, b, f, a, f, e); }
}
/** Where a face part sits on the surface: {p, d}. Give dir for parts that do not face forwards. */
export function seatOf(S, e) { const s = e.dir ? null : cast(S, [e.x, e.y, 3], [0, 0, -1], 6); if (s) { const g = grad(S, ...s, [0, 0, 0]); return { p: s, d: [g[0] * 0.62, g[1] * 0.35, Math.max(0.4, g[2])] }; } const d = e.dir || [0, 0, 1], o = [e.x + d[0], e.y + d[1], (e.z ?? 0) + d[2]]; return { p: cast(S, o, [-d[0], -d[1], -d[2]], 4) || [e.x, e.y, e.z ?? 0], d }; }
const NOSE = { button: [1, 0.92, 0.75, 0], oval: [1.22, 0.82, 0.72, 0.2], heart: [1.15, 0.95, 0.7, 0.5], triangle: [1.18, 0.86, 0.72, 0.42], tiny: [1.12, 0.82, 0.75, 0.34], big: [1.1, 0.86, 0.8, 0.28] };
export function faceGeometry(S, sp, off) {
  const out = { pos: [], nrm: [], uv: [], part: [], idx: [] }, info = {}, E = sp.eyes, n = sp.hero ? 12 : 9;
  if (E) info.eye = seatOf(S, E);
  if (E && sp.brow) for (const f of [1, -1]) { const b = seatOf(S, { x: E.x * 0.94, y: E.y + sp.brow.y, z: E.z, dir: E.dir }); patch(S, [b.p[0] * f, b.p[1], b.p[2]], [b.d[0] * f, b.d[1], b.d[2]], E.r, f > 0 ? 3 : 4, off, 7, sp.brow.lift ?? 0.022, 0, out); }
  if (sp.mouth) { const s = seatOf(S, { x: 0, ...sp.mouth }); info.mouth = s; patch(S, s.p, sp.mouth.dir || [0, s.d[1] * 0.6, s.d[2]], sp.mouth.r, 2, off, 12, sp.mouth.lift ?? 0.0105, 0, out); }
  if (E) for (const f of [1, -1]) { const s = info.eye; patch(S, [s.p[0] * f, s.p[1], s.p[2]], [s.d[0] * f, s.d[1], s.d[2]], E.r * 1.42, f > 0 ? 0 : 1, off, n, 0.0045 * (E.lift ?? 1), E.r * (E.bulge ?? 0.34), out); }
  if (sp.nose) {
    const N = sp.nose, s = N.z !== undefined ? { p: [0, N.y, N.z], d: [0, 0, 1] } : seatOf(S, { x: 0, y: N.y }), sh = NOSE[N.type] || NOSE.triangle; info.nose = s; const g = new THREE.SphereGeometry(1, 16, 12), p = g.attributes.position, base = out.pos.length / 3, c = Math.cos(-(N.tilt ?? 0.35)), q = Math.sin(-(N.tilt ?? 0.35));
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const nx = x, ny = y, nz = z; x *= 1 - sh[3] * (0.5 - y * 0.5); if (N.type === 'heart') y -= 0.30 * Math.exp(-((x / 0.34) ** 2)) * Math.max(0, y); x *= sh[0] * N.r * (N.sx || 1); y *= sh[1] * N.r * (N.sy || 1); z *= sh[2] * N.r; out.pos.push(s.p[0] + x - off[0], s.p[1] + y * c - z * q - off[1], s.p[2] + y * q + z * c + N.r * 0.30 - off[2]); out.nrm.push(nx, ny * c - nz * q, ny * q + nz * c); out.uv.push(nx, ny); out.part.push(5); }
    for (let i = 0; i < g.index.count; i++) out.idx.push(base + g.index.getX(i));
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(out.nrm, 3)); g.setAttribute('aUV', new THREE.Float32BufferAttribute(out.uv, 2)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(out.part, 1)); g.setIndex(out.idx); return { geo: g, info };
}
/** What each expression does to the resting face. */
export const EXPR = {
  neutral: {}, happy: { smile: 1, open: 0.35, brow: 0.35, blush: 0.4, w: 1.1 }, asleep: { close: 1, smile: 0.6 }, sleepy: { lid: 0.3, smile: 0.4, brow: 0.1 }, surprised: { pupil: 0.72, smile: 0.1, one: 1, open: 0.75, w: 0.55, brow: 0.9, browOn: 0.6, lid: -1 },
  sad: { smile: -0.75, one: 1, w: 0.7, brow: 0.35, angle: 0.55, browOn: 1, tears: 0.8, lid: 0.08, lookY: -0.3 }, love: { smile: 1, close: 0.96, joy: 1, blush: 1, brow: 0.3 }, think: { smile: 0.15, one: 1, w: 0.45, lookX: 0.8, lookY: 0.9, brow: 0.5, angle: -0.1, browOn: 0.6 },
  busy: { smile: 0.55, w: 0.75, angle: -0.42, brow: -0.25, browOn: 0.9, lid: 0.10 }, read: { lookY: -0.75, lid: 0.18, smile: 0.7 }, munch: { smile: 0.9, blush: 0.5, close: 0.96, joy: 1 }, wink: { smile: 1, wink: 1, joy: 1, open: 0.25 }, hearts: { smile: 1, open: 0.35, heart: 1, blush: 1 },
  cross: { smile: -0.5, one: 1, w: 0.7, angle: -0.5, brow: -0.2, browOn: 1, lid: 0.15 }, shy: { smile: 0.4, blush: 1.2, lookX: -0.5, lookY: -0.6, lid: 0.12 },
  laugh: { smile: 1, open: 0.85, close: 0.96, joy: 1, blush: 0.6, brow: 0.55, w: 1.18 }, excited: { smile: 1, open: 0.7, brow: 0.85, blush: 0.6, w: 1.15, pupil: 1.2 },
  worried: { smile: -0.3, one: 1, w: 0.55, open: 0.14, brow: 0.55, angle: 0.55, browOn: 1, lookY: -0.15 }, proud: { smile: 0.95, lid: 0.26, brow: 0.45, blush: 0.25, lookY: 0.35, w: 1.05 },
};
