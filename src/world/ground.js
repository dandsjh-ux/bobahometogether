// Height of the ground anywhere. Flat where bears farm and shop, lower in pond, brook and sea, hills all round.
import { ZONES, HOME, BROOK, COVE } from './layout.js';
import { clamp, smooth } from '../core/util.js';
export const WATER = { pond: -0.16, brook: -0.28, sea: -0.9 };
export function brookDist(x, z) { let d = 1e9; const P = BROOK.pts; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; }
/** 0 at the pond's middle, 1 at its edge. */
export const pondDist = (x, z) => Math.hypot((x - HOME.pond.x) / HOME.pond.rx, (z - HOME.pond.z) / HOME.pond.rz);
/** Metres outside the playable areas; 0 inside. */
export function outside(x, z) { let d = 1e9; for (const q of ZONES) { const dx = Math.max(q.x - x, 0, x - q.x - q.w), dz = Math.max(q.z - z, 0, z - q.z - q.d); d = Math.min(d, Math.hypot(dx, dz)); } return d; }
/** Past the edge of the map the brook winds away through its own little valley. */
const TAIL = [[-56, 70], [-53, 84], [-60, 100], [-55, 122], [-66, 150], [-60, 210]];
function tailDist(x, z) { let d = 1e9; for (let i = 0; i < TAIL.length - 1; i++) { const [ax, az] = TAIL[i], [bx, bz] = TAIL[i + 1], vx = bx - ax, vz = bz - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); } return d; }
/** 1 where the bay opens to the sea, 0 on land. */
export function bay(x, z) { if (z < 84 || x < 20 || x > 250) return 0; const open = Math.max(0, z - 100) * 0.62; return smooth((x - (84 - open)) / 12) * smooth((180 + open - x) / 12) * smooth((z - 85) / 13); }
export function height(x, z) {
  let h = 0;
  const pd = pondDist(x, z); if (pd < 1.12) h -= 1.15 * smooth((1.12 - pd) / 0.6);
  if (x < -30) { let bd = brookDist(x, z); if (z > 66) bd = Math.min(bd, tailDist(x, z)); if (bd < BROOK.w * 0.75) h -= 0.8 * smooth((BROOK.w * 0.75 - bd) / (BROOK.w * 0.5)); }
  if (z > 78 && x > 20) { const open = Math.max(0, z - 100) * 0.62, side = smooth((x - 84 + open) / 10) * smooth((180 + open - x) / 10); h -= (z - 78) * 0.045 * side; }
  const o = outside(x, z);
  if (o > 0) {
    // gentle at first so the camera can stand there, then rising to wooded hills
    let k = smooth(o / 12) * 1.3 + smooth((o - 7) / 42) * 11.5 + smooth(o / 9) * (0.5 + 0.5 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11)) * 0.9 + smooth((o - 16) / 30) * (Math.sin(x * 0.061 + z * 0.03) + Math.cos(z * 0.073 - x * 0.021)) * 2.1;
    if (z > 66 && x < -20) k *= 0.12 + 0.88 * smooth((tailDist(x, z) - 1.4) / 13);
    if (z < 0 && x < -36) k *= 0.55 + 0.45 * smooth((Math.abs(x + 56) - 1.2) / 7);
    if (z > 63 && z < 75 && x > 94 && x < 170) k += smooth(Math.min(z - 64, 74 - z) / 4) * (0.7 + 0.45 * Math.sin(x * 0.55) + 0.3 * Math.sin(x * 1.31)); // dunes
    h += k * (1 - bay(x, z));
  }
  return h;
}
