// A few extra shapes the modelling kit does not have: bent leaves, soft-edged bricks, helpers for plants.
import * as THREE from 'three';
import { Kit } from '../../gfx/kit.js';
const memo = new Map(); const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
/**
 * A leaf that grows from the origin, up and out towards +z. w width, l length, lean: angle from upright at the root (radians),
 * bend: how much further it bows by the tip, wide: where it is widest 0..1, fold: raised edges. up: how much the light treats it as facing the sky.
 */
export function leafGeo(w, l, { lean = 0.3, bend = 0.8, wide = 0.45, fold = 0, seg = 3, up = 0.55, tip = 0 } = {}) {
  return once(['l', w, l, lean, bend, wide, fold, seg, up, tip].join(), () => {
    const pos = [], idx = []; let y = 0, z = 0; const mid = fold !== 0;
    for (let i = 0; i <= seg; i++) {
      const t = i / seg, a = lean + bend * t, prof = t < wide ? 0.35 + 0.65 * Math.sin((t / wide) * Math.PI / 2) : Math.max(tip, Math.cos(((t - wide) / (1 - wide)) * Math.PI / 2)), hw = (w / 2) * prof;
      if (i) { y += Math.cos(a) * l / seg; z += Math.sin(a) * l / seg; }
      const ly = y + Math.sin(a) * fold * hw, lz = z - Math.cos(a) * fold * hw * 0.4;
      if (mid) pos.push(-hw, ly, lz, 0, y, z, hw, ly, lz); else pos.push(-hw, y, z, hw, y, z);
      if (i) { const n = mid ? 3 : 2, b = i * n, c = b - n; for (let k = 0; k < n - 1; k++) idx.push(c + k, c + k + 1, b + k, c + k + 1, b + k + 1, b + k); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const n = g.attributes.normal, v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i); if (v.y < 0) v.negate(); v.lerp(new THREE.Vector3(0, 1, 0), up).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return g;
  });
}
/** A box of 12 triangles that catches the light as if its edges were rounded. Base at y 0. */
export function brickGeo(w, h, d, soft = 0.55) {
  return once(['b', w, h, d, soft].join(), () => { const g = new THREE.BoxGeometry(w, h, d), n = g.attributes.normal, p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.set(p.getX(i) / w * 2, p.getY(i) / h * 2, p.getZ(i) / d * 2).multiplyScalar(soft * 0.6).add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i))).normalize(); n.setXYZ(i, v.x, v.y, v.z); } return g.translate(0, h / 2, 0); });
}
/** Kit with plants: leaf(), brick(), ring() of leaves, berries(). */
export class PK extends Kit {
  leaf(w, l, o = {}) { return this.add(leafGeo(w, l, o), { shade: 0.35, noise: 0.04, ...o }); }
  brick(w, h, d, o = {}) { return this.add(brickGeo(w, h, d, o.soft), o); }
  /** n leaves round a centre. r: distance from it; jit: 0..1 disorder; o as leaf(). */
  rosette(n, w, l, o = {}) { const { r = 0, turn = 0, jit = 0.25, seed = 1, ...q } = o; for (let i = 0; i < n; i++) { const h = (k) => { const x = Math.sin(seed * 91.7 + i * 47.3 + k * 13.1) * 43758.5; return x - Math.floor(x); }; const a = turn + (i / n) * Math.PI * 2 + (h(1) - 0.5) * jit * 2, f = 1 + (h(2) - 0.5) * jit; this.at({ x: (o.x || 0) + Math.sin(a) * r, y: o.y || 0, z: (o.z || 0) + Math.cos(a) * r, ry: a }, (k) => k.leaf(w, l, { ...q, x: 0, y: 0, z: 0, s: f })); } return this; }
  /** Little balls at given points. */
  dots(pts, r, color, o = {}) { for (const [x, y, z] of pts) this.ball(r, { x, y, z, color, seg: 6, center: true, shade: 0.25, ...o }); return this; }
}
export const polar = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];

/** The same drawing with far fewer triangles, for plants a long way off. */
export class FarPK extends PK {
  leaf(w, l, o = {}) { this._n = (this._n || 0) + 1; return this._n % 2 ? super.leaf(w * 1.7, l * 1.04, { ...o, seg: l > 0.4 ? 2 : 1, fold: 0 }) : this; }
  brick(w, h, d, o = {}) { return super.brick(w, h, d, o); }
  cyl(a, b, h, o = {}) { if (h < 0.025) { this._r = (this._r || 0) + 1; if (this._r % 3 !== 1) return this; } return super.cyl(a, b, h, { ...o, seg: Math.max(3, Math.round((o.seg ?? 12) * 0.5)) }); }
  ball(r, o = {}) { if (r < 0.02) return this; return super.ball(r, { ...o, seg: r < 0.06 ? 4 : 5 }); }
  blob(r, o = {}) { return super.blob(r, { ...o, detail: Math.max(0, (o.detail ?? 2) - 1) }); }
  tube(p, r, o = {}) { return super.tube(p, r, { ...o, seg: Math.max(3, Math.round((o.seg ?? p.length * 4) * 0.5)), rad: 3 }); }
  dots(pts, r, color, o = {}) { return super.dots(pts.slice(0, 2), r * 1.25, color, o); }
}
