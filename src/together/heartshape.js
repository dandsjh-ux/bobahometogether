// The Heart Tree's crown: a little round sapling that turns, night by night, into a great big heart.
import * as THREE from 'three';
import { Grow } from '../world/land/flora.js';
import { clamp, lerp, smooth, hash01 } from '../core/util.js';
const BARK = '#8d624c', PALE = '#b28468', U = 0.126, MID = 3.62;
export const curve = (t) => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)];
/** Where each ball of leaves sits: [round x,y,z,r, heart x,y,z,r]. The big ones inside come first. */
const BALLS = (() => {
  const l = [], add = (hx, hy, hz, hr) => { const i = l.length, a = i * 2.4, k = 1 - ((i * 0.618) % 1) * 1.5, s = Math.sqrt(Math.max(0, 1 - k * k)), R = i < 7 ? 0.62 : 1.02; l.push([Math.cos(a) * s * R, 3.05 + k * R * 0.92, Math.sin(a) * s * R, i < 7 ? 0.78 : 0.6, hx, hy, hz, hr]); };
  add(0, MID - 0.15, 0, 1.0); add(-1.0, MID + 0.62, 0.05, 0.86); add(1.0, MID + 0.62, 0.05, 0.86); add(0, MID - 1.0, 0, 0.74); add(-0.62, MID - 0.42, 0.12, 0.78); add(0.62, MID - 0.42, 0.12, 0.78); add(0, MID - 0.02, 0.32, 0.66);
  for (let n = 0; n < 20; n++) { const i = (n * 7) % 20, t = ((i + 0.5) / 20) * 6.2832, [x, y] = curve(t), q = 0.86; const cleft = Math.abs(x) < 3 && y > 0; add(x * U * q * 1.02, MID + (cleft ? y - 2.6 : y) * U * q * 1.1, (hash01('hz', i) - 0.5) * 0.18, y < -11 ? 0.27 : cleft ? 0.3 : 0.44); } return l;
})();
/** Geometry for one stage. n: 0..12 nights grown, full: in bloom. → {leaves (with the trunk), petals, S, spots} */
export function shape(n, full) {
  const q = full ? 1 : n / 12, S = full ? 1.06 : lerp(0.36, 0.84, Math.pow(q, 0.8)), K = full ? 1 : 0.62 * smooth((q - 0.18) / 0.82), share = full ? 0.86 : 0.74 * smooth((q - 0.22) / 0.85), many = full ? BALLS.length : Math.round(clamp(lerp(4, 30, q * 1.15), 4, BALLS.length)), tilt = 0.24 * K, ct = Math.cos(tilt), st = Math.sin(tilt);
  const at = (x, y, z) => { const h = y - 1.5; return [x * S, (1.5 + h * ct + z * st) * S, (z * ct - h * st) * S]; };
  const balls = BALLS.slice(0, many).map((b, i) => { const p = at(lerp(b[0], b[4], K), lerp(b[1], b[5], K), lerp(b[2], b[6], K)); return [...p, lerp(b[3], b[7], K) * S * (full ? 1 : 0.94), 0.95, hash01('pk', i) < share]; });
  const g = new Grow('heart' + n + full), p = new Grow('petal' + n + full), o = { y0: 1.35 * S, y1: 5.1 * S, dark: full ? 0.74 : 0.62 }, w = Math.pow(S, 1.25), L = (x, y, z) => at(x, y, z), fork = L(0, 1.55, 0);
  g.limb([[0, -0.03, 0], [0.05 * S, 0.45 * S, 0.02], [-0.04 * S, 1.02 * S, 0], fork], 0.27 * w, 0.17 * w, BARK, { seg: 8, top: PALE }); if (S > 0.5) for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; g.limb([[Math.cos(a) * 0.46 * w, -0.04, Math.sin(a) * 0.46 * w], [Math.cos(a) * 0.15 * w, 0.26 * w, Math.sin(a) * 0.15 * w]], 0.05 * w, 0.11 * w, BARK, { seg: 4 }); }
  for (const s of [-1, 1]) { const e = L(s * lerp(0.6, 0.98, K), lerp(3.1, MID + 0.3, K), 0); g.limb([fork, [(fork[0] + e[0]) / 2 + s * 0.16 * S, (fork[1] + e[1]) / 2 - 0.06 * S, e[2] * 0.5], e], 0.13 * w, 0.05 * w, BARK, { seg: 6, top: PALE }); } g.limb([fork, L(0.05, 2.4, 0.05), L(0, 3.3, 0)], 0.09 * w, 0.03 * w, BARK, { seg: 5, top: PALE });
  balls.forEach((b, i) => (b[5] ? p : g).puff(b[0], b[1], b[2], b[3], { ...o, sy: b[4], detail: b[3] > 0.55 ? 2 : 1, bump: 0.1, seed: i * 1.7 + 1 })); const cards = Math.round(full ? 620 : 40 + 230 * q), size = (full ? 0.4 : 0.44) * Math.pow(S, 0.55);
  g.cards(balls, Math.round(cards * (1 - share)), size, { cell: 0, ...o }); if (share > 0.01) p.cards(balls, Math.round(cards * share), size * 0.95, { cell: 0, ...o });
  return { leaves: g.geo(), petals: share > 0.01 ? p.geo() : null, S, spots: balls.map((b) => [b[0], b[1], b[2], b[3]]) };
}
/** A plump little heart, one metre wide. */
export function heartGeo(depth = 0.22) { const s = new THREE.Shape(); for (let i = 0; i <= 28; i++) { const [x, y] = curve((i / 28) * 6.2832); i ? s.lineTo(x / 32, y / 32) : s.moveTo(x / 32, y / 32); } const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.07, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -depth / 2); return g; }
