// Where everything in the landscape goes. Worked out once from fixed seeds, so the valley is the same for every save.
import { ZONES, HOME, SHOPS, GREEN, BANDSTAND, VILLAGE_WELL, BOARD, BROOK, WOOD_CLEARING, COVE, PLOTS, zoneAt, frontOf } from '../layout.js';
import { height, outside, brookDist, pondDist, bay } from '../ground.js';
import { rng, clamp, smooth } from '../../core/util.js';
import { noise } from './shared.js';

/** Soft lines on the ground: {p: points, w: half width}. */
export const EARTH = [
  { p: [[-1, 32], [20, 32.05], [40, 31.95], [65, 32]], w: 0.98 }, { p: [[24, 25.2], [24.1, 28], [24, 31.4]], w: 0.85 }, { p: [[24, 29.4], [27.4, 29.3], [29.6, 29.6]], w: 0.55 }, { p: [[24, 28.2], [20.6, 28]], w: 0.45 },
  { p: [[-9, 32], [-4, 32.2], [0, 32]], w: 1.25 }, { p: [[64, 32], [72, 31.8], [80, 32.25], [88, 31.8], [96, 32]], w: 1.42 },
  // Whispering Wood: out to the clearing and the bridge, with two loops
  { p: [[-8, 32], [-15, 31.2], [-23, 33.3], [-30, 32.2], [-34, 32]], w: 0.95 }, { p: [[-34, 32], [-41, 33], [-48, 31.9], [-54, 32], [-60, 32.2], [-65, 29]], w: 0.85 },
  { p: [[-26, 32.6], [-23.5, 24], [-26, 15], [-32, 9.5], [-41, 10], [-47.2, 17], [-48.6, 25], [-46, 32]], w: 0.62 }, { p: [[-30, 33.5], [-25.5, 42], [-27, 51], [-34, 56.5], [-43, 54], [-47.4, 46], [-45.6, 38], [-44, 33]], w: 0.62 },
  { p: [[-14, 31.2], [-12.4, 22], [-15, 12], [-22, 6.5], [-30, 9]], w: 0.55 }, { p: [[-16, 31.6], [-13, 42], [-15, 53], [-24, 58], [-32, 57]], w: 0.55 },
  { p: [[-60, 32.2], [-65.6, 40], [-64.6, 51], [-62, 58]], w: 0.55 }, { p: [[-65, 29], [-66, 19], [-63.4, 9]], w: 0.55 },
  { p: [[133, 62], [133.4, 68], [132.8, 74], [133, 79]], w: 1.45 }, { p: [[133, 77], [139, 86], [145.4, 95]], w: 0.5 },
];
export const COBBLE = [
  { p: [[95.4, 32], [109, 31.9], [123, 32]], w: 1.95 }, { p: [[133, 39.5], [133.1, 50], [133, 63.4]], w: 1.85 },
  { p: [[101.5, 16.6], [112, 15.4], [126, 14.9], [140, 15.1], [151.6, 15.6]], w: 1.35 }, { p: [[151.6, 15.6], [153.4, 22], [152.9, 31], [153.2, 40], [152, 48.2]], w: 1.35 },
  { p: [[105, 48], [114, 48.9], [124, 49.4], [133, 48.6], [143, 49.6], [152, 48.2], [160, 47.8]], w: 1.35 }, { p: [[132, 20], [132, 15.4]], w: 1.35 }, { p: [[142, 29.6], [148, 30.6], [153, 30.8]], w: 1.35 },
  { p: [[125, 24], [120, 19.4], [116.6, 15.6]], w: 0.95 }, { p: [[110.6, 33], [110, 40], [110, 48.4]], w: 1.05 }, { p: [[125.4, 38], [122.6, 43], [121.8, 49]], w: 0.8 }, { p: [[139.6, 37.6], [143, 43], [144.4, 49.4]], w: 0.8 },
  ...SHOPS.map((s) => { const a = frontOf(s, -0.4), b = frontOf(s, 3); return { p: [[a.x, a.z], [b.x, b.z]], w: 1.05 }; }),
];
/** Round patches of cobble: {x,z,r, ring: half width of a ring, none = filled} */
export const PADS = [{ x: GREEN.x, z: GREEN.z, r: GREEN.r + 1.15, ring: 1.15 }, { x: BANDSTAND.x, z: BANDSTAND.z, r: BANDSTAND.r + 0.7 }, { x: VILLAGE_WELL.x, z: VILLAGE_WELL.z, r: 1.7 }, { x: BOARD.x, z: BOARD.z, r: 1.2 }, { x: 132, z: 34.4, r: 0.9 }, { x: 132, z: 37.6, r: 0.9 }, { x: 132, z: 30.8, r: 0.9 }];

export function segDist(p, x, z) { let d = 1e9; for (let i = 0; i < p.length - 1; i++) { const ax = p[i][0], az = p[i][1], vx = p[i + 1][0] - ax, vz = p[i + 1][1] - az, t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)); const q = Math.hypot(x - ax - vx * t, z - az - vz * t); if (q < d) d = q; } return d; }
const inBox = (x, z, a, b, c, d) => x > a && x < b && z > c && z < d;
/** Metres to the nearest path edge, below 0 on a path. */
export function pathDist(x, z) { let d = 1e9; for (const L of [EARTH, COBBLE]) for (const s of L) { const p = s.p; const q = segDist(p, x, z) - s.w; if (q < d) d = q; } for (const q of PADS) { const e = Math.hypot(x - q.x, z - q.z), k = q.ring ? Math.abs(e - q.r) - q.ring : e - q.r; if (k < d) d = k; } return d; }
/** How sandy: above 0 on sand. */
export const sandAt = (x, z) => (x > 70 && x < 194 ? Math.min(z - 76.2 + 1.7 * (noise(x * 0.16, 3.3) - 0.5) + 1.1 * (noise(x * 0.5, 9) - 0.5), (x - 88 + Math.max(0, z - 100) * 0.62) * 0.8, (176 + Math.max(0, z - 100) * 0.62 - x) * 0.8) : -9);
const shopNear = (x, z, m) => SHOPS.some((s) => { const side = Math.abs(Math.sin(s.face)) > 0.5, w = side ? s.d : s.w, d = side ? s.w : s.d; return Math.abs(x - s.x) < w / 2 + m && Math.abs(z - s.z) < d / 2 + m; });
export { shopNear };

/** Trees: {id, x, y, z, s, ry, trunk (radius to block, 0 = none), low (small ones near the edge)} */
export function planTrees() {
  const r = rng('valley trees'), out = [], cell = new Map(), key = (x, z) => `${Math.floor(x / 6)},${Math.floor(z / 6)}`;
  const near = (x, z, d) => { const i = Math.floor(x / 6), j = Math.floor(z / 6); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const t of cell.get(`${i + a},${j + b}`) || []) if (Math.hypot(t.x - x, t.z - z) < Math.min(d, 6)) return true; return false; };
  const put = (id, x, z, s, o = {}) => { const t = { id, x, z, y: height(x, z) - 0.05, s, ry: r() * 6.28, trunk: 0, ...o }; out.push(t); const k = key(x, z); if (!cell.has(k)) cell.set(k, []); cell.get(k).push(t); return t; };
  // --- chosen by hand
  for (const [id, x, z, s] of [['willow', 34.1, 18.9, 1.05], ['willow', 46.9, 19.3, 0.92],
    ['blossom', 123.1, 26.4, 1.05], ['blossom', 141.6, 23.4, 1.1], ['oak', 119.4, 38.6, 1], ['birch', 146.8, 37.2, 0.95], ['maple', 104, 24, 1.02], ['blossom', 99.6, 10.4, 0.95], ['birch', 112.9, 7.6, 0.95], ['oak', 125.8, 5.4, 0.95], ['blossom', 139, 7, 0.95], ['birch', 153.6, 7, 1], ['maple', 160.6, 11.4, 1], ['oak', 163, 28.6, 1.05], ['blossom', 157.4, 29.6, 0.8],
    ['maple', 103.4, 41.6, 1], ['blossom', 99.4, 50, 1], ['birch', 115.9, 58.8, 1], ['maple', 129.4, 56.6, 0.95], ['blossom', 137.2, 55.6, 0.95], ['oak', 150.4, 59.2, 0.9], ['birch', 115.6, 25.2, 0.9], ['blossom', 147.4, 43.4, 0.92], ['maple', 160.4, 47.3, 0.8], ['birch', 100.4, 58.6, 1], ['oak', 126.6, 43.8, 0.86]]) put(id, x, z, s, { trunk: 0.42 });
  // --- Whispering Wood: thick, but every path keeps its light
  const wood = ZONES.find((q) => q.id === 'wood'); let n = 0;
  for (let k = 0; k < 9000 && n < 205; k++) {
    const x = wood.x + 0.8 + r() * (wood.w - 1.6), z = wood.z + 0.8 + r() * (wood.d - 1.6), pd = pathDist(x, z); if (pd < 0.95) continue; if (brookDist(x, z) < 2.5) continue; const cd = Math.hypot(x - WOOD_CLEARING.x, z - WOOD_CLEARING.z); if (cd < WOOD_CLEARING.r + 1.2) continue; if (Math.hypot(x - BROOK.fishing.x, z - BROOK.fishing.z) < 2.4) continue;
    const g = noise(x * 0.07 + 5, z * 0.07 + 9); if (near(x, z, 2.75 + g * 1.9)) continue; const id = g > 0.62 ? 'pine' : g < 0.36 ? 'birch' : r() < 0.24 ? 'maple' : r() < 0.14 ? 'pine' : 'oak'; put(id, x, z, 0.98 + r() * 0.32, { trunk: 0.34, wood: 1 }); n++;
  }
  // --- all round the edge and up the hills
  const pick = (x, z, o) => { const g = noise(x * 0.045 + 3, z * 0.045 + 7), q = r(); if (x < 2 && x > -90) return g > 0.55 ? 'pine' : q < 0.35 ? 'birch' : q < 0.8 ? 'oak' : 'maple'; if (z > 64 && x > 84) return q < 0.7 ? 'pine' : 'oak'; if (g > 0.6 - Math.min(o, 40) * 0.004) return q < 0.86 ? 'pine' : 'birch'; if (g < 0.4) return q < 0.46 ? 'blossom' : q < 0.8 ? 'birch' : 'oak'; return q < 0.42 ? 'oak' : q < 0.78 ? 'maple' : 'birch'; };
  for (let k = 0; k < 26000; k++) {
    const x = -146 + r() * 388, z = -74 + r() * 262, o = outside(x, z); if (o < 1.9 || o > 74) continue; if (bay(x, z) > 0.04) continue; if (sandAt(x, z) > -1.5) continue; const h = height(x, z); if (h < -0.25 || brookDist(x, z) < 3 || (z > 60 && x < -30 && h < 1.1)) continue;
    if (z > 63 && z < 75 && x > 94 && x < 170) continue; // dunes keep the view open
    const wild = x < 2 && x > -90, lo = o < 9.5 && !wild; let d = lo ? 5.6 : o < 30 ? 3.9 : 5.2; if (wild && o < 12) d = 3.2; if (o > 46) d = 5.9; if (near(x, z, d)) continue; if (lo && r() < 0.35) continue;
    if (z > 24 && z < 40 && x > -10 && x < 100 && o < 1) continue;
    const id = lo ? r.pick(['blossom', 'blossom', 'birch', 'maple']) : pick(x, z, o); put(id, x, z, lo ? 0.7 + r() * 0.2 : (0.95 + r() * 0.45) * (o > 30 ? 1.18 : 1), { out: o });
  }
  return out;
}
/** Hedge pieces two metres long, and which grid cells they fill inside the zones. */
export function planHedges() {
  const out = [], solid = []; const r = rng('hedges');
  const run = (x0, z0, x1, z1, inZone) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 1.9)), a = Math.atan2(-(z1 - z0), x1 - x0); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; out.push({ x, z, y: height(x, z) - 0.06, ry: a + (r() < 0.5 ? Math.PI : 0), s: [L / n / 1.9 * 1.04, 0.92 + r() * 0.2, 0.95 + r() * 0.16] }); } if (inZone) solid.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: Math.abs(x1 - x0) + 0.9, d: Math.abs(z1 - z0) + 0.9 }); };
  run(-0.8, -0.75, 64.8, -0.75); run(-0.8, 64.75, 64.8, 64.75); run(-0.75, -0.4, -0.75, 27); run(-0.75, 37, -0.75, 64.4); run(64.75, -0.4, 64.75, 26); run(64.75, 38, 64.75, 64.4);
  run(-0.75, 27, -0.75, 30, 1); run(-0.75, 34, -0.75, 37, 1); run(-7.6, 26.6, -0.75, 26.6); run(-7.6, 37.4, -0.75, 37.4); // the wood path
  run(64.75, 26.4, 95.2, 26.6, 1); run(64.75, 37.6, 95.2, 37.4, 1); run(64.75, 26.4, 64.75, 30, 1); run(64.75, 34, 64.75, 37.6, 1); run(95.4, 26.6, 95.4, 29.4, 1); run(95.4, 34.6, 95.4, 37.4, 1); // Hedge Lane
  run(95.25, -0.7, 95.25, 26.4); run(95.25, 37.6, 95.25, 64.7); run(95.25, -0.75, 168.8, -0.75); run(168.75, -0.4, 168.75, 64.4); run(95.25, 64.75, 127.6, 64.75); run(138.4, 64.75, 168.8, 64.75);
  run(127.5, 65, 127.5, 72); run(138.5, 65, 138.5, 72);
  return { list: out, solid };
}
/** Bushes, ferns, flowers, rocks, logs and the like. Each is {id, x, y, z, ry, s, v (variant 0..1)}. */
export function planPlants(trees) {
  const r = rng('undergrowth'), out = [], P = (id, x, z, s = 1, o = {}) => out.push({ id, x, z, y: height(x, z) - 0.03, ry: r() * 6.28, s, v: r(), ...o });
  const clear = (x, z, m = 0.3) => pathDist(x, z) > m && !shopNear(x, z, 0.9);
  // the belt just outside the hedges: bushes and rocks so the edge is soft
  for (let k = 0; k < 1500; k++) { const x = -86 + r() * 268, z = -14 + r() * 142, o = outside(x, z); if (o < 1.7 || o > 14 || bay(x, z) > 0.02 || brookDist(x, z) < 2.6 || sandAt(x, z) > 0) continue; const dune = z > 63 && z < 76 && x > 94 && x < 170; if (dune) { if (r() < 0.75) P('marram', x, z, 0.8 + r() * 0.6); continue; } const q = r(); if (q < 0.5) P('bush', x, z, 0.75 + r() * 0.65); else if (q < 0.62) P('rock', x, z, 0.5 + r() * 0.9); else if (q < 0.85) P('fern', x, z, 0.9 + r() * 0.6); else P('flower', x, z, 0.9 + r() * 0.4, { c: 'edge' }); }
  // Whispering Wood
  const Z = { x: -72, z: 0, w: 64, d: 64 }; const cx = WOOD_CLEARING.x, cz = WOOD_CLEARING.z;
  for (let k = 0; k < 2600; k++) { const x = Z.x + r() * Z.w, z = Z.z + r() * Z.d, bd = brookDist(x, z), pd = pathDist(x, z), cd = Math.hypot(x - cx, z - cz); if (bd < 1.55 || pd < 0.35) continue; const g = noise(x * 0.12 + 40, z * 0.12 + 11), q = r();
    if (cd < WOOD_CLEARING.r - 0.4) { if (q < 0.5 && cd > 2.6) P('flower', x, z, 0.8 + r() * 0.4, { c: 'clearing' }); continue; }
    if (bd < 2.6) { if (q < 0.4) P('fern', x, z, 0.8 + r() * 0.5); else if (q < 0.52) P('rock', x, z, 0.3 + r() * 0.5); else if (q < 0.66) P('reed', x, z, 0.6 + r() * 0.3); continue; }
    if (g > 0.52) { if (q < 0.72) P('flower', x, z, 0.9 + r() * 0.5, { c: 'wood' }); else if (q < 0.8) P('fern', x, z, 0.9 + r() * 0.5); } else if (q < 0.42) P('fern', x, z, 0.8 + r() * 0.7); else if (q < 0.47) P('shroom', x, z, 0.8 + r() * 0.7); else if (q < 0.5 && pd > 1.3) P('rock', x, z, 0.45 + r() * 0.5); }
  for (const t of trees) if (t.wood && r() < 0.3) { const a = r() * 6.28; if (clear(t.x + Math.cos(a) * 0.7, t.z + Math.sin(a) * 0.7, 0.2)) P('shroom', t.x + Math.cos(a) * 0.7, t.z + Math.sin(a) * 0.7, 0.9 + r() * 0.7); }
  // Hedge Lane and the wood path: flowers and ferns on the verges
  for (let k = 0; k < 520; k++) { const x = 65.6 + r() * 29, z = 27.3 + r() * 9.4; if (pathDist(x, z) < 0.35) continue; const e = Math.min(z - 27, 37 - z); if (r() < 0.25 + 0.6 * (1 - clamp(e / 2.6))) P(r() < 0.86 ? 'flower' : 'fern', x, z, 0.8 + r() * 0.45, { c: 'lane' }); }
  for (let k = 0; k < 60; k++) { const x = -7.6 + r() * 6.4, z = 27.3 + r() * 9.4; if (pathDist(x, z) < 0.4) continue; P(r() < 0.6 ? 'fern' : 'flower', x, z, 0.8 + r() * 0.5, { c: 'wood' }); }
  // homestead: only a ribbon at the foot of the hedges and both sides of the lane
  for (let k = 0; k < 420; k++) { const t = r() * 64, side = r.int(0, 3), i = 0.05 + r() * 0.3, x = side === 0 ? t : side === 1 ? t : side === 2 ? i : 64 - i, z = side === 0 ? i : side === 1 ? 64 - i : t; if ((side > 1 && Math.abs(z - 32) < 2.4) || noise(x * 0.3, z * 0.3 + 30) < 0.42) continue; P('flower', x, z, 0.75 + r() * 0.35, { c: 'home' }); }
  // village: beds under trees, against shops and round the green
  for (const t of trees) if (!t.wood && t.trunk && t.x > 90) for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 0.65 + r() * 1.1, x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; if (clear(x, z, 0.15)) P('flower', x, z, 0.8 + r() * 0.35, { c: 'village' }); }
  for (let k = 0; k < 1700; k++) { const x = 96.6 + r() * 71, z = 0.5 + r() * 63, g = noise(x * 0.17 + 70, z * 0.17 + 20); if (g < 0.63 || !clear(x, z, 0.35) || Math.hypot(x - GREEN.x, z - GREEN.z) < 9.6) continue; P(r() < 0.93 ? 'flower' : 'fern', x, z, 0.75 + r() * 0.4, { c: 'village' }); }
  for (const [x, z, s] of [[97.6, 27.6, 0.8], [97.6, 36.6, 0.8], [166.8, 2.6, 1], [97.4, 2.4, 1], [166.4, 62.4, 1], [97.4, 62.4, 1], [125.6, 60.8, 0.8], [140.6, 61.2, 0.8], [166.6, 14, 0.9], [115, 3.2, 0.9], [136.8, 2.6, 0.9], [151.4, 2.8, 1], [106, 60.6, 0.8]]) P('bush', x, z, s, { solid: 0.7 });
  // pond: reeds and rushes, willow roots, stones
  for (let k = 0; k < 240; k++) { const a = r() * 6.28, d = 0.94 + r() * 0.2, x = HOME.pond.x + Math.cos(a) * HOME.pond.rx * d, z = HOME.pond.z + Math.sin(a) * HOME.pond.rz * d; const south = Math.abs(x - HOME.dock.x) < 2.4 && z > HOME.pond.z; if (south || noise(a * 3 + 9, 4) < 0.45) continue; P(r() < 0.72 ? 'reed' : r() < 0.6 ? 'fern' : 'rock', x, z, 0.6 + r() * 0.45, { c: 'pond' }); }
  for (let k = 0; k < 190; k++) { const a = r() * 6.28, d = Math.sqrt(r()) * 0.86, x = HOME.pond.x + Math.cos(a) * HOME.pond.rx * d, z = HOME.pond.z + Math.sin(a) * HOME.pond.rz * d; if (Math.hypot(x - HOME.pond.x - 0.6, z - HOME.pond.z) < 1.7) continue; P('reed', x, z, 0.8 + r() * 0.55, { c: 'mud' }); }
  // Shell Cove
  for (let k = 0; k < 900; k++) { const x = 90 + r() * 84, z = 73.4 + r() * 12; const sx = Math.min(x - 96, 168 - x), e = Math.min(z - 74, sx); if (Math.abs(x - 133) < 5.4 && z < 80) continue; if (r() > clamp(1 - e / 6)) continue; if (z > 80 && sx > 3) continue; P('marram', x, z, 0.7 + r() * 0.6); }
  for (const p of COVE.pools) for (let i = 0; i < 17; i++) { const a = i / 17 * 6.28 + r() * 0.2, d = p.r + 0.12 + r() * 0.35; P('rock', p.x + Math.cos(a) * d, p.z + Math.sin(a) * d, 0.32 + r() * 0.38, { c: 'sea' }); }
  for (let k = 0; k < 46; k++) { const e = r() < 0.5, x = e ? 88 + r() * 9 : 167 + r() * 10, z = 84 + r() * 30; P('rock', x, z, 0.9 + r() * 1.7, { c: 'sea' }); }
  for (let k = 0; k < 60; k++) { const x = 98 + r() * 68, z = 78 + r() * 18; if (COVE.pools.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 1) || Math.abs(x - COVE.pier.x) < 3) continue; if (r() < 0.55) P('pebbles', x, z, 0.7 + r() * 0.6, { c: 'sea' }); }
  return out;
}
/** Metres of clear lawn round things, for grass. 0 = none, 1 = long. */
export function grassAt(x, z, o) {
  if (x >= 0 && z >= 0 && x <= 64 && z <= 64) { const e = Math.min(x, z, 64 - x, 64 - z), lane = Math.min(Math.abs(z - 30.72), Math.abs(z - 33.28)); if (pondDist(x, z) < 1.25) return pondDist(x, z) > 1 ? 0.5 : 0; if (lane < 0.24) return 0.34; if (e < 0.55) return 0.85; const yard = inBox(x, z, 16.1, 31.9, 16.2, 30.8) ? Math.min(x - 16, 32 - x, 31 - z) : 9; if (yard < 0.5) return 0.4; return 0; }
  if (x > 95.5 && z > 0 && x < 168.5 && z < 64) { const g = Math.hypot(x - GREEN.x, z - GREEN.z); if (g < 9.2) return 0.17; return 0.2 + 0.55 * smooth((noise(x * 0.14 + 9, z * 0.14) - 0.42) * 4); }
  if (x < -8 && x > -72 && z > 0 && z < 64) { const cd = Math.hypot(x - WOOD_CLEARING.x, z - WOOD_CLEARING.z); if (cd < 6.6) return 0.42; return 0.62 * smooth((noise(x * 0.15, z * 0.15 + 50) - 0.45) * 4); }
  return o > 0 ? 0.75 : 0.6;
}
