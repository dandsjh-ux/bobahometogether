// Storybook building parts. Every function draws into a Shape `k`. A front looks along +z; ridges run along x unless turned with k.at({ry}).
import * as THREE from 'three';
import { O, mix, lite, deep, h1, rgb } from './shape.js';
import { WOODC, STONEC } from '../../gfx/kit.js';
export const C = {
  cream: '#fbeed3', wood: WOODC.mid, woodL: WOODC.light, woodD: WOODC.dark, deep: WOODC.deep, stone: STONEC.light, stoneM: STONEC.mid, stoneD: STONEC.dark,
  straw: '#e3bd6c', strawD: '#bd8f47', clay: '#d9774f', clayD: '#b2553a', leaf: '#6fa84a', leafD: '#4c8240', berry: '#d9486e', pane: '#9fd0e4', paneD: '#6fa9c8', brass: '#e0a93c', iron: '#5b5360', brick: '#c9745a', rope: '#d8bd8a', felt: '#fff7e8',
};
const PETAL = ['#f79ac0', '#ffd24a', '#fff8f0', '#e2504f', '#9a6fd0', '#ff9a5c'];
const HP = Math.PI / 2;

// ---------- walls
/** Solid house body with gables: ridge along x. h = wall height, rise = gable height above it. */
export function body(k, { x0, x1, z0, z1, h, rise = 0, color = C.cream, y = 0, shade = 0.12, top }) {
  const w = z1 - z0, zc = (z0 + z1) / 2, pts = rise ? O.gable(w, h, rise) : O.rect(w, h); return k.plate(pts, x1 - x0, { x: (x0 + x1) / 2, y, z: zc, ry: HP, color, bevel: 0.05, sharp: true, shade, top });
}
/** Course of rounded cobbles along the foot of the walls. sides: 'fblr' front back left right. */
export function footing(k, { x0, x1, z0, z1, h = 0.42, sides = 'flrb', color = C.stone, skip = [] }) {
  const run = (len, put, off) => { const n = Math.max(2, Math.round(len / 0.62)), w = len / n; for (let i = 0; i < n; i++) { const r = h1(i, off, 5), u = -len / 2 + (i + 0.5) * w; put(u, w * (0.93 + r * 0.16), h * (0.75 + 0.45 * h1(off, i, 2)), mix(color, r > 0.5 ? C.stoneM : '#e2d6c4', 0.35 * h1(i, 9, off))); } };
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, st = (x, z, w, d, hh, color) => { if (skip.some((s) => x > s[0] && x < s[1])) return; k.box(w, hh, d, { x, z, color, round: 0.09, shade: 0.28 }); };
  if (sides.includes('f')) run(x1 - x0, (u, w, hh, c) => st(cx + u, z1, w, 0.26, hh, c), 1); if (sides.includes('b')) run(x1 - x0, (u, w, hh, c) => k.box(w, hh, 0.26, { x: cx + u, z: z0, color: c, round: 0.09, shade: 0.28 }), 2);
  if (sides.includes('l')) run(z1 - z0, (u, w, hh, c) => k.box(0.26, hh, w, { x: x0, z: cz + u, color: c, round: 0.09, shade: 0.28 }), 3); if (sides.includes('r')) run(z1 - z0, (u, w, hh, c) => k.box(0.26, hh, w, { x: x1, z: cz + u, color: c, round: 0.09, shade: 0.28 }), 4);
}
/** Dark beams on the front (z1) or sides of a wall: posts at corners plus a rail, and slanting braces. */
export function timber(k, { x0, x1, z, h, y = 0, rail = true, posts = [], braces = [], color = C.woodD, w = 0.2 }) {
  for (const x of [x0 + w / 2, x1 - w / 2, ...posts]) k.box(w, h, 0.14, { x, y, z, color, round: 0.03 }); if (rail) k.box(x1 - x0, w * 0.9, 0.15, { x: (x0 + x1) / 2, y: y + h - w * 0.9, z, color, round: 0.03 });
  for (const [a, b] of braces) k.beam([a, y + 0.1, z], [b, y + h - 0.15, z], w * 0.75, { deep: 0.1, color });
}
/** Beams that follow a gable: two slopes, a king post. Facing +z at z. */
export function gableBeams(k, { x = 0, z, w, y, rise, color = C.woodD, b = 0.18, king = true }) {
  k.box(w, b, 0.14, { x, y: y - b / 2, z, color, round: 0.03 }); for (const s of [-1, 1]) k.beam([x + s * (w / 2 - 0.05), y, z], [x, y + rise - 0.1, z], b, { deep: 0.12, color }); if (king) k.box(b * 0.85, rise - 0.15, 0.12, { x, y, z, color, round: 0.03 });
}
/** A few bricks showing through the plaster. */
export function bricks(k, x, y, z, n = 5, ry = 0, seed = 1, color = C.brick) { k.at({ x, y, z, ry }, () => { for (let i = 0; i < n; i++) { const r = Math.floor(i / 2); k.box(0.3, 0.13, 0.05, { x: (i % 2) * 0.33 - 0.16 + (r % 2) * 0.15, y: r * 0.16, color: mix(color, '#e59a78', h1(i, seed)), round: 0.02 }); } }); }

// ---------- windows and doors
const shapeOf = (kind, w, h) => (kind === 'round' ? O.round(w / 2, 14) : kind === 'arch' ? O.arch(w, h, 0.75, 8) : kind === 'soft' ? O.soft(w, h, 0.14, 2) : O.rect(w, h));
/** Window facing +z; x,y,z is the middle of its sill. */
export function win(k, { x = 0, y = 1, z = 0, ry = 0, w = 0.9, h = 1, shape = 'arch', frame = C.woodL, box = false, shutters = null, curtain = C.felt, bars = 1, glow = 1, sill = true, seed = 1, flowers }) {
  k.at({ x, y, z, ry }, () => {
    const o = shapeOf(shape, w, h), hh = shape === 'round' ? w : h; k.plate(o, 0.04, { color: C.paneD, top: '#cdeaf4', glow, bevel: 0, shade: 0, z: 0.01 });
    if (curtain) for (const s of [-1, 1]) k.plate([[s * w * 0.46, hh * 0.1], [s * w * 0.3, hh * 0.08], [s * w * 0.2, hh * 0.5], [s * w * 0.06, hh * 0.86], [s * w * 0.4, hh * (shape === 'rect' ? 0.95 : 0.78)]], 0.02, { z: 0.035, color: curtain, glow: glow * 0.6, bevel: 0, shade: 0.25 });
    k.frame(o, 0.11, 0.13, { color: frame, noise: 0.03 }); if (bars) { k.box(0.055, hh * 0.97, 0.05, { z: 0.055, color: frame, round: 0 }); if (bars > 1) for (const s of [-1, 1]) k.box(0.045, hh * 0.86, 0.045, { x: s * w * 0.27, z: 0.055, color: frame, round: 0 }); k.box(w * 0.97, 0.055, 0.05, { y: hh * 0.48, z: 0.055, color: frame, round: 0 }); }
    if (sill && !box) k.box(w + 0.36, 0.1, 0.26, { y: -0.14, z: 0.09, color: lite(frame, 0.2) });
    if (shutters) for (const s of [-1, 1]) { const sx = s * (w * 0.75 + 0.14); k.plate(O.soft(w * 0.46, hh * 0.98, 0.07, 1), 0.07, { x: sx, z: 0.07, ry: -s * 0.16, color: shutters }); for (const q of [0.22, 0.72]) k.box(w * 0.4, 0.07, 0.03, { x: sx, y: hh * q, z: 0.12, ry: -s * 0.16, color: deep(shutters, 0.25), round: 0 }); k.plate(O.heart(w * 0.17, 10), 0.03, { x: sx, y: hh * 0.45, z: 0.115, ry: -s * 0.16, color: C.felt, bevel: 0 }); }
    if (box) flowerbox(k, { y: -0.3, z: 0.2, w: w + 0.3, seed, flowers });
  });
}
export function flowerbox(k, { x = 0, y = 0, z = 0, w = 1.2, seed = 1, color = C.wood, flowers = PETAL }) {
  k.at({ x, y, z }, () => { k.box(w, 0.24, 0.3, { color, round: 0.04 }); k.box(w * 0.94, 0.07, 0.24, { y: 0.2, color: '#6b4a35', round: 0.02 }); const n = Math.round(w / 0.17); for (let i = 0; i < n; i++) { const u = -w / 2 + 0.1 + (i + 0.5) * ((w - 0.2) / n), r = h1(i, seed); k.puff(0.11 + r * 0.03, { x: u, y: 0.29, z: (r - 0.5) * 0.12, color: mix(C.leaf, C.leafD, r), s: [1.1, 0.9, 1] }); if (i % 3 !== 1) k.puff(0.075, { x: u + 0.02, y: 0.4 + r * 0.07, z: 0.05 + r * 0.05, color: flowers[Math.floor(h1(seed, i, 7) * flowers.length)] }); if (i % 4 === 1) k.puff(0.08, { x: u, y: 0.14, z: 0.16, color: C.leaf, s: [0.8, 1.6, 0.6] }); } });
}
export function flowers(k, list, seed = 1) { list.forEach(([x, z, s = 1], i) => { const c = PETAL[Math.floor(h1(seed, i) * PETAL.length)]; k.puff(0.17 * s, { x, y: 0.12 * s, z, color: C.leaf, s: [1.2, 0.8, 1.2] }); for (let q = 0; q < 3; q++) k.puff(0.07 * s, { x: x + Math.cos(q * 2.1 + i) * 0.12 * s, y: 0.27 * s + 0.04 * q, z: z + Math.sin(q * 2.1 + i) * 0.12 * s, color: c }); }); }
export function pot(k, x, z, { y = 0, r = 0.2, seed = 1, plant = 'flowers', color = C.clay } = {}) {
  k.lathe([[0.001, 0], [r * 0.72, 0], [r * 0.95, r * 1.35], [r * 1.12, r * 1.35], [r * 1.12, r * 1.65], [r * 0.85, r * 1.6], [0.001, r * 1.45]], { x, y, z, color, seg: 9 }); const t = y + r * 1.7;
  if (plant === 'flowers') for (let i = 0; i < 5; i++) { const a = i * 1.26 + seed, c = PETAL[(seed + (i >> 1)) % PETAL.length]; k.puff(r * 0.62, { x: x + Math.cos(a) * r * 0.55, y: t + r * 0.1, z: z + Math.sin(a) * r * 0.55, color: C.leaf }); k.puff(r * 0.4, { x: x + Math.cos(a) * r * 0.6, y: t + r * (0.75 + 0.3 * h1(i, seed)), z: z + Math.sin(a) * r * 0.6, color: c }); }
  else if (plant === 'bush') { k.puff(r * 1.5, { x, y: t + r * 0.9, z, d: 1, color: C.leafD, top: lite(C.leaf, 0.2) }); } else if (plant === 'cone') { k.cone(r * 1.2, r * 4.4, { x, y: t - r * 0.3, z, seg: 9, color: C.leafD, top: lite(C.leaf, 0.25) }); }
  else if (plant === 'sprout') { for (let i = 0; i < 4; i++) { const a = i * 1.57 + seed; k.puff(r * 0.5, { x: x + Math.cos(a) * r * 0.45, y: t + r * 0.5, z: z + Math.sin(a) * r * 0.45, rz: -Math.cos(a) * 0.7, rx: Math.sin(a) * 0.7, s: [0.5, 1.5, 0.5], color: lite(C.leaf, 0.2) }); } }
}
/** Plank door facing +z, sill at y. glass: heart | round | none */
export function door(k, { x = 0, y = 0, z = 0, ry = 0, w = 1.15, h = 2.05, color = '#5f9a8c', frame = C.woodD, glass = 'heart', knob = C.brass, step = true, arch = 0.75 }) {
  k.at({ x, y, z, ry }, () => {
    const o = O.arch(w, h, arch, 9); k.plate(o, 0.1, { color, top: lite(color, 0.12), z: 0.03, bevel: 0.02 }); k.frame(o, 0.17, 0.2, { color: frame, noise: 0.04 }); for (let i = 1; i < 4; i++) { const u = -w / 2 + (w * i) / 4; k.box(0.025, h * (i === 2 ? 0.96 : 0.86), 0.02, { x: u, z: 0.085, color: deep(color, 0.45), round: 0 }); }
    for (const q of [0.16, 0.56]) { k.box(w * 0.62, 0.09, 0.03, { x: -w * 0.17, y: h * q, z: 0.09, color: C.iron, round: 0.012 }); } k.puff(0.075, { x: w * 0.33, y: h * 0.45, z: 0.15, d: 1, color: knob });
    if (glass === 'heart') { const g = O.heart(w * 0.4, 14); k.plate(g, 0.03, { y: h * 0.62, z: 0.1, color: '#ffe3a0', glow: 1, bevel: 0 }); k.frame(g, 0.045, 0.05, { y: h * 0.62, z: 0.09, color: lite(color, 0.45) }); } else if (glass === 'round') { const g = O.round(w * 0.2, 12); k.plate(g, 0.03, { y: h * 0.6, z: 0.1, color: '#ffe3a0', glow: 1, bevel: 0 }); k.frame(g, 0.05, 0.05, { y: h * 0.6, z: 0.09, color: lite(color, 0.45) }); }
    if (step) { k.box(w + 0.7, 0.12, 0.62, { z: 0.42, color: C.stone, round: 0.05 }); }
  });
}

// ---------- roofs
/** Fat soft thatch, ridge along x. x0..z1 are the WALL lines; eave = wall top; rise = ridge above that. */
export function thatch(k, { x0, x1, z0, z1, eave, rise, over = 0.5, gover = 0.42, g0 = gover, g1 = gover, th = 0.4, color = C.straw, dark = C.strawD, cap = true, seed = 1, capColor }) {
  const zc = (z0 + z1) / 2, hw = (z1 - z0) / 2, H = hw + over, m = rise / hw, base = eave + rise, e = Math.min(0.35, (0.5 * th) / m), soft = (u) => Math.sqrt(u * u + e * e) - e * 0.35, top = (u) => base + th * 1.05 - m * soft(u) + 0.16 * Math.pow(Math.abs(u) / H, 6), under = (u) => base - m * Math.abs(u) - 0.05;
  const N = 9, loop = []; for (let i = -N; i <= N; i++) { const s = i / N, u = Math.sign(s) * Math.pow(Math.abs(s), 0.85) * H; loop.push([u, top(u) + (Math.abs(i) % 2 ? 0.045 : -0.03) * (Math.abs(i) < 1 ? 0 : 1), Math.abs(i) % 2]); }
  loop.push([H + 0.07, top(H) - th * 0.45, 2], [H - 0.03, under(H) + 0.02, 3], [H * 0.5, under(H * 0.5), 3], [0, under(0), 3], [-H * 0.5, under(H * 0.5), 3], [-H + 0.03, under(H) + 0.02, 3], [-H - 0.07, top(H) - th * 0.45, 2]); loop.reverse();
  const L = x1 - x0 + g0 + g1, n = Math.max(4, Math.round(L / 0.42)), xs = [x0 - g0, x0 - g0 + 0.05]; for (let i = 1; i < n; i++) xs.push(x0 - g0 + 0.05 + (i / n) * (L - 0.1)); xs.push(x1 + g1 - 0.05, x1 + g1);
  const P = [], K = []; xs.forEach((x, i) => { const end = i === 0 || i === xs.length - 1, row = [], cr = []; loop.forEach(([u, y, t], j) => { const w = t < 3 ? (h1(i, j, seed) - 0.5) * 0.07 : 0, bow = 0.05 * Math.sin(i * 0.9 + seed); let yy = y + w + (t < 3 ? bow : 0); if (end && t < 2) yy -= 0.13; if (end && t === 2) yy -= 0.02; row.push([x, yy, zc + (end && t === 2 ? u * 0.985 : u)]); const st = h1(i, seed, 1), q = t === 3 ? mix(dark, '#7a5a34', 0.45) : mix(dark, color, (t === 1 ? 0.95 : 0.42) * 0.8 + st * 0.35 - (t === 2 ? 0.35 : 0)); cr.push(mix(q, '#fff0c0', 0.12 * h1(j, i, 9))); }); P.push(row); K.push(cr); });
  k.straw(P, K);
  for (const [r, s] of [[0, -1], [P.length - 1, 1]]) k.plate(P[r].map(([, y, z]) => [-(z - zc) * s, y]), 0.01, { x: P[r][0][0] - s * 0.005, z: zc, ry: s * HP, color: mix(dark, color, 0.6), bevel: 0, shade: 0.1 });
  if (cap) ridgeCap(k, { x0: x0 - g0, x1: x1 + g1, zc, top, m, color: capColor || mix(dark, '#a8743a', 0.5), seed });
}
function ridgeCap(k, { x0, x1, zc, top, color, seed }) {
  const L = x1 - x0, n = Math.max(6, Math.round(L / 0.3)) & ~1, P = [], K = []; for (let i = 0; i <= n; i++) { const x = x0 - 0.05 + ((L + 0.1) * i) / n, e = 0.62 + (i % 2 ? 0.26 : 0), row = [], cr = []; for (const [f, dy] of [[-1.02, 0.02], [-1, 0.1], [-0.55, 0.12], [-0.2, 0.14], [0.2, 0.14], [0.55, 0.12], [1, 0.1], [1.02, 0.02]]) { const u = f * e; row.push([x, top(u) + dy, zc + u]); cr.push(mix(color, C.straw, 0.25 + 0.3 * h1(i, f, seed))); } P.push(row.reverse()); K.push(cr); } k.straw(P, K, false);
  for (const s of [-1, 1]) k.beam([x0 + 0.08, top(0.42) + 0.12, zc + s * 0.42], [x1 - 0.08, top(0.42) + 0.12, zc + s * 0.42], 0.06, { color: C.woodD });
  for (let i = 0; i < n / 2; i++) for (const s of [-1, 1]) { const a = x0 + (L * (i + 0.15)) / (n / 2), b = x0 + (L * (i + 0.85)) / (n / 2); k.beam([a, top(0.62) + 0.13, zc + s * 0.62], [b, top(0.3) + 0.14, zc + s * 0.3], 0.04, { color: C.wood, round: 0 }); }
}
/** Rows of tiles up a curve. prof(t 0..1) → [out, y] from eave to ridge, measured from the ridge line, facing +z; span(t) → [xa, xb]. */
export function tileSide(k, { prof, span, w = 0.62, pitch = 0.5, th = 0.075, color = C.clay, round = 1, jit = 0.09, odd = null, seed = 1, len }) {
  const S = 24, pts = Array.from({ length: S + 1 }, (_, i) => prof(i / S)), ac = [0]; for (let i = 1; i <= S; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const T = ac[S], rows = Math.max(1, Math.round(T / pitch)), pr = T / rows, X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const at = (d) => { d = Math.min(Math.max(d, 0), T); let i = 1; while (i < S && ac[i] < d) i++; const f = (d - ac[i - 1]) / (ac[i] - ac[i - 1] || 1), a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (i - 1 + f) / S]; };
  for (let r = 0; r < rows; r++) { const p = at(r * pr - 0.02), q = at((r + 1) * pr), [xa, xb] = span(p[2]), n = Math.max(1, Math.round((xb - xa) / w)), tw = (xb - xa) / n, shift = r % 2 ? 0.5 : 0; Y.set(0, q[1] - p[1], q[0] - p[0]).normalize(); Z.crossVectors(X, Y).normalize();
    for (let i = 0; i < n + (shift ? 1 : 0); i++) { let x = xa + (i + 0.5 - shift) * tw, ww = tw; if (shift && i === 0) { x = xa + tw / 4; ww = tw / 2; } else if (shift && i === n) { x = xb - tw / 4; ww = tw / 2; } const j = h1(r, i, seed), m = new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(ww * 0.985), Y.clone().multiplyScalar(pr * 1.25), Z.clone().multiplyScalar(th)); m.setPosition(x, p[1] + (j - 0.5) * 0.015, p[0]); k.tile(m, round, { color: odd && j > 0.9 ? odd : mix(color, j > 0.5 ? '#fff0d0' : '#6a3428', Math.abs(j - 0.5) * 2 * jit * 2), shade: -0.12, noise: 0.03 }); } }
}
/** Tiled gable roof. sag bends the ridge-to-eave line softly. */
export function tiles(k, { x0, x1, z0, z1, eave, rise, over = 0.45, gover = 0.35, g0 = gover, g1 = gover, color = C.clay, deck = C.woodD, w = 0.62, pitch = 0.5, round = 1, sag = 0.12, ridge = true, odd, seed = 1, barge = C.woodL, th }) {
  const zc = (z0 + z1) / 2, hw = (z1 - z0) / 2, H = hw + over, m = rise / hw, a = x0 - g0, b = x1 + g1, top = eave + rise + 0.12, y = (u) => top - m * u - sag * Math.sin(Math.min(1, u / H) * Math.PI) + 0.1 * Math.pow(u / H, 5);
  const up = [], dn = []; for (let i = -6; i <= 6; i++) { const u = Math.abs(i / 6) * H; up.push([(i / 6) * H, y(u)]); dn.push([(i / 6) * H, y(u) - 0.15]); } dn[6][1] -= 0.1; k.plate([...dn, ...up.reverse()], b - a, { x: (a + b) / 2, z: zc, ry: HP, color: deck, bevel: 0, sharp: false, shade: 0 });
  for (const s of [0, Math.PI]) k.at({ x: (a + b) / 2, z: zc, ry: s }, () => tileSide(k, { prof: (t) => [H * (1 - t) + 0.02, y(H * (1 - t)) + 0.01], span: () => [-(b - a) / 2, (b - a) / 2], w, pitch, color, round, odd, seed: seed + s, th }));
  if (ridge) { const n = Math.round((b - a) / 0.5); for (let i = 0; i < n; i++) k.cyl(0.17, 0.19, (b - a) / n + 0.05, { x: a + ((b - a) * i) / n, y: top - 0.02, z: zc, rz: -HP, seg: 8, color: mix(color, '#6a3428', 0.12 + 0.12 * h1(i, seed)), shade: 0 }); }
  if (barge) for (const x of [...(g0 > 0 ? [a + 0.03] : []), ...(g1 > 0 ? [b - 0.03] : [])]) for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) { const u0 = (H * i) / 3, u1 = (H * (i + 1)) / 3; k.beam([x, y(u0) - 0.06, zc + s * u0], [x, y(u1) - 0.06, zc + s * u1], 0.1, { deep: 0.22, color: barge, round: 0.02 }); } }
  return { top, y };
}
/** Round or many-sided tiled cone (towers, bandstand, domes). prof(t) → [radius, y] from eave to tip. */
export function tileCone(k, { prof, w = 0.55, pitch = 0.45, color = C.clay, round = 1, seed = 1, jit = 0.09, odd, th = 0.07, a0 = 0, a1 = Math.PI * 2 }) {
  const S = 24, pts = Array.from({ length: S + 1 }, (_, i) => prof(i / S)), ac = [0]; for (let i = 1; i <= S; i++) ac.push(ac[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const T = ac[S], rows = Math.round(T / pitch), pr = T / rows;
  const at = (d) => { let i = 1; while (i < S && ac[i] < d) i++; const f = Math.min(1, (d - ac[i - 1]) / (ac[i] - ac[i - 1] || 1)), a = pts[i - 1], b = pts[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  const loop = pts.map(([r, y]) => [Math.max(0.001, r - 0.03), y - 0.03]); k.lathe(loop, { seg: 16, color: mix(color, '#5a2c24', 0.4), shade: 0 });
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  for (let r = 0; r < rows; r++) { const p = at(r * pr), q = at((r + 1) * pr); if (p[0] < 0.12) break; const n = Math.max(4, Math.round((p[0] * (a1 - a0)) / w)); for (let i = 0; i < n; i++) { const a = a0 + ((i + (r % 2) * 0.5) / n) * (a1 - a0), s = Math.sin(a), c = Math.cos(a), j = h1(r, i, seed), ww = 2 * p[0] * Math.tan((a1 - a0) / n / 2); X.set(c, 0, -s); Y.set(s * (q[0] - p[0]), q[1] - p[1], c * (q[0] - p[0])).normalize(); Z.crossVectors(X, Y); const m = new THREE.Matrix4().makeBasis(X.clone().multiplyScalar(ww), Y.clone().multiplyScalar(pr * 1.25), Z.clone().multiplyScalar(th)); m.setPosition(s * p[0], p[1], c * p[0]); k.tile(m, round, { color: odd && j > 0.9 ? odd : mix(color, j > 0.5 ? '#fff0d0' : '#6a3428', Math.abs(j - 0.5) * 2 * jit * 2), shade: -0.12 }); } }
}
/** Wide overlapping boards on a wall, facing +z. */
export function boards(k, { x0, x1, y0, y1, z, color = C.wood, vertical = true, w = 0.34, jit = 0.1, top = null, th = 0.06 }) {
  if (vertical) { const n = Math.round((x1 - x0) / w), q = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + (i + 0.5) * q, y = top ? top(x) : y1; k.box(q * 0.96, y - y0, th, { x, y: y0, z, color, jit, round: 0.02 }); } }
  else { const n = Math.round((y1 - y0) / w), q = (y1 - y0) / n; for (let i = 0; i < n; i++) k.box(x1 - x0, q * 1.02, th, { x: (x0 + x1) / 2, y: y0 + i * q, z, rx: 0.06, color, jit, round: 0.02 }); }
}
/** Crooked brick or stone chimney standing at y, h tall. */
export function chimney(k, { x, y, z, h = 1.6, w = 0.62, color = C.brick, lean = 0.05, pots = 1, seed = 1 }) {
  k.at({ x, y, z, rz: lean }, () => { const n = 4, q = h / n; for (let i = 0; i < n; i++) { const r = h1(i, seed) - 0.5; k.box(w * (1.02 - i * 0.03), q + 0.05, w * (1.02 - i * 0.03), { x: r * 0.05 + i * 0.015, y: i * q, ry: r * 0.16, color: mix(color, i % 2 ? '#e8a383' : '#a65a48', 0.25), round: 0.05, shade: 0.05 }); }
    for (let i = 0; i < 5; i++) { const s = i % 2 ? 1 : -1; k.box(0.2, 0.1, 0.05, { x: s * w * 0.18, y: h * (0.12 + i * 0.17), z: w * 0.5, color: mix(color, '#7e3f33', 0.35), round: 0.02 }); }
    k.box(w * 1.28, 0.16, w * 1.28, { y: h, color: C.stone, round: 0.05 }); for (let i = 0; i < pots; i++) k.lathe([[0.1, 0], [0.13, 0.05], [0.1, 0.3], [0.14, 0.34], [0.09, 0.36], [0.07, 0.1]], { x: pots > 1 ? (i - 0.5) * w * 0.5 : 0, y: h + 0.15, color: C.clay, seg: 9 }); });
}
/** Striped cloth awning falling towards +z from (y, z), w wide, d deep, with scalloped edge and stitches. */
export function awning(k, { x = 0, y, z, w = 4, d = 1.6, drop = 0.65, a = C.felt, b = C.berry, n, posts = true, sag = 0.1, seed = 1, floor = 0 }) {
  n ||= Math.max(4, Math.round(w / 0.45)); const q = w / n, S = 4, prof = (t) => [z + d * t, y - drop * t - sag * Math.sin(t * Math.PI)];
  for (let i = 0; i < n; i++) { const c = i % 2 ? b : a, x0 = x - w / 2 + i * q, P = [], K = []; for (let s = 0; s <= S; s++) { const [zz, yy] = prof(s / S), r = [], cr = []; for (const [f, dy] of [[0, 0], [0.5, 0.035], [1, 0]]) { r.push([x0 + q * f, yy + dy, zz]); cr.push(mix(c, '#8a5a50', s === 0 ? 0.12 : 0)); } P.push(r); K.push(cr); } k.grid(P, K); k.grid(P.map((r) => r.map(([u, v, t]) => [u, v - 0.035, t]).reverse()), K.map((r) => r.map((v) => mix(v, '#6a4a50', 0.22))));
    const e = prof(1); k.plate(O.arch(q, 0.3, 0.55, 5).map(([u, v]) => [u, 0.3 - v]), 0.035, { x: x0 + q / 2, y: e[1] - 0.29, z: e[0] + 0.005, color: c, bevel: 0.01, shade: 0 }); k.box(q * 0.42, 0.022, 0.012, { x: x0 + q / 2, y: e[1] - 0.09, z: e[0] + 0.03, color: i % 2 ? a : b, round: 0 }); }
  k.box(w + 0.08, 0.07, 0.07, { x, y: prof(1)[1] - 0.02, z: prof(1)[0] - 0.02, color: C.woodD }); if (posts) for (const s of [-1, 1]) { k.beam([x + s * (w / 2 - 0.06), floor, prof(1)[0] - 0.05], [x + s * (w / 2 - 0.06), prof(1)[1], prof(1)[0] - 0.05], 0.12, { color: C.woodL }); k.box(0.24, 0.1, 0.24, { x: x + s * (w / 2 - 0.06), y: floor, z: prof(1)[0] - 0.05, color: C.stoneM }); }
}
/** Painted name board facing +z, with a carved edge. */
export function sign(k, id, { x = 0, y, z, w = 4, rz = 0, ry = 0, rx = 0, back = false, edge = C.woodD, h }) {
  h ||= w * (124 / 508); k.at({ x, y, z, rz, ry, rx }, () => { k.plate(O.soft(w + 0.22, h + 0.22, 0.13, 2), 0.13, { y: -0.11, color: edge }); k.pic(id, w, h, { z: 0.072 }); if (back) k.pic(id, w, h, { z: -0.072, ry: Math.PI }); });
}
/** Lamp post. Returns the light's height. */
export function lamp(k, x, z, { y = 0, h = 2.5, color = '#4d5a52', arm = 0, ry = 0 } = {}) {
  k.at({ x, y, z, ry }, () => { k.cyl(0.13, 0.19, 0.3, { seg: 8, color: deep(color, 0.2) }); k.cyl(0.05, 0.08, h - 0.2, { y: 0.2, seg: 7, color, rz: 0.012 }); const a = arm ? 0.45 : 0; if (arm) { k.tube([[0, h - 0.15, 0], [0.12, h + 0.12, 0], [0.42, h + 0.12, 0], [a, h - 0.03, 0]], 0.035, { color, rad: 5, seg: 9 }); lantern(k, { x: a, y: h - 0.45, z: 0 }); } else { lantern(k, { y: h - 0.02 }); } }); return h;
}
/** Small glowing lantern, base at y. */
export function lantern(k, { x = 0, y = 0, z = 0, s = 1, color = '#4d5a52', glow = 1, glass = '#ffe2a0' } = {}) {
  k.at({ x, y, z, s }, () => { k.cyl(0.1, 0.12, 0.05, { seg: 6, color }); k.cyl(0.15, 0.1, 0.27, { y: 0.05, seg: 6, color: glass, glow, shade: 0 }); k.cone(0.22, 0.17, { y: 0.31, seg: 6, color }); k.puff(0.045, { y: 0.5, color }); for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.52; k.beam([Math.cos(a) * 0.115, 0.04, Math.sin(a) * 0.115], [Math.cos(a) * 0.165, 0.33, Math.sin(a) * 0.165], 0.022, { color, round: 0 }); } });
}
/** Fence along a line of points [[x,z]…], posts and two wavy rails. gaps are simply missing segments. */
export function fence(k, pts, { h = 0.95, color = C.woodL, pick = false, step = 1.9, y = () => 0, seed = 1, cap = null } = {}) {
  for (let s = 0; s < pts.length - 1; s++) { const [ax, az] = pts[s], [bx, bz] = pts[s + 1], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / step)), at = (t) => [ax + (bx - ax) * t, az + (bz - az) * t];
    for (let i = 0; i <= n; i++) { if (s && i === 0) continue; const [x, z] = at(i / n), r = h1(i, s, seed); k.box(0.17, h * (1.02 + r * 0.12), 0.17, { x, y: y(x, z), z, ry: r * 0.5, rz: (r - 0.5) * 0.08, color: mix(color, C.woodD, 0.25 + r * 0.25), round: 0.05 }); if (cap) k.puff(0.11, { x, y: y(x, z) + h * 1.14, z, color: cap }); }
    for (let i = 0; i < n; i++) { const [x0, z0] = at(i / n), [x1, z1] = at((i + 1) / n), r = h1(i, seed, s); for (const q of [0.36, 0.76]) k.beam([x0, y(x0, z0) + h * (q + (r - 0.5) * 0.05), z0], [x1, y(x1, z1) + h * (q - (h1(s, i, q) - 0.5) * 0.07), z1], 0.075, { deep: 0.055, color, jit: 0.08 });
      if (pick) { const m = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.27)); for (let j = 0; j < m; j++) { const t = (j + 0.5) / m, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; k.plate([[-0.08, 0], [0.08, 0], [0.08, h * 0.86], [0, h * (0.98 + 0.05 * h1(j, i))], [-0.08, h * 0.86]], 0.035, { x, y: y(x, z) + 0.06, z, ry: -Math.atan2(z1 - z0, x1 - x0), color, jit: 0.06, bevel: 0.008 }); } } } }
}
export function bench(k, { x = 0, y = 0, z = 0, ry = 0, w = 1.7, color = C.woodL, legs = C.woodD, heart = true } = {}) {
  k.at({ x, y, z, ry }, () => { for (const s of [-1, 1]) { k.box(0.13, 0.44, 0.46, { x: s * (w / 2 - 0.16), color: legs, round: 0.04 }); k.box(0.11, 0.95, 0.11, { x: s * (w / 2 - 0.16), z: -0.25, rx: -0.12, color: legs }); k.box(0.12, 0.08, 0.5, { x: s * (w / 2 - 0.1), y: 0.66, z: 0.02, color: legs }); k.box(0.1, 0.26, 0.1, { x: s * (w / 2 - 0.1), y: 0.42, z: 0.2, color: legs }); }
    for (let i = 0; i < 3; i++) k.box(w, 0.07, 0.155, { y: 0.42, z: -0.14 + i * 0.17, color, jit: 0.06, round: 0.025 }); k.box(w, 0.15, 0.06, { y: 0.6, z: -0.29, rx: -0.12, color, round: 0.025 }); k.plate([[-w / 2, 0], [w / 2, 0], [w / 2, 0.14], [w * 0.2, 0.24], [0, 0.27], [-w * 0.2, 0.24], [-w / 2, 0.14]], 0.06, { y: 0.8, z: -0.325, rx: -0.12, color }); if (heart) k.plate(O.heart(0.17, 10), 0.02, { y: 0.83, z: -0.285, rx: -0.12, color: C.berry, bevel: 0 }); });
}
/** String of little flags between two points, sagging. */
export function bunting(k, a, b, { sag = 0.5, n, cols = [C.berry, '#ffd24a', '#5fa55a', '#6f9be8', C.felt], size = 0.3, lights = false } = {}) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]); n ||= Math.max(3, Math.round(L / 0.48)); const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], ry = -Math.atan2(b[2] - a[2], b[0] - a[0]);
  const P = []; for (let i = 0; i <= 8; i++) P.push(at(i / 8)); k.tube(P, 0.018, { rad: 3, seg: 12, color: C.felt }); for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n), c = cols[i % cols.length]; if (lights) k.puff(0.09, { x: p[0], y: p[1] - 0.09, z: p[2], color: c, glow: -1, s: [1, 1.25, 1] }); else k.plate([[-size * 0.5, 0], [0, -size * 1.1], [size * 0.5, 0]], 0.012, { x: p[0], y: p[1], z: p[2], ry, rz: (h1(i, 3) - 0.5) * 0.16, color: c, bevel: 0, shade: 0.08 }); }
}
export function barrel(k, x, z, { y = 0, r = 0.32, h = 0.8, color = C.wood, lid = C.woodL, water } = {}) { k.lathe([[0.001, 0], [r * 0.8, 0], [r, h * 0.5], [r * 0.82, h], [r * 0.7, h], [r * 0.7, h * 0.92], [0.001, h * 0.92]], { x, y, z, color: water ? color : color, seg: 11 }); k.cyl(r * 0.72, r * 0.72, 0.04, { x, y: y + h * 0.9, z, seg: 11, color: water || lid }); for (const q of [0.2, 0.74]) k.cyl(r * 0.985, r * 0.975, 0.07, { x, y: y + h * q, z, seg: 11, open: true, color: C.iron }); }
export function crate(k, x, z, { y = 0, w = 0.7, h = 0.5, d = 0.55, ry = 0, color = C.woodL, fill = null, seed = 1 } = {}) { k.at({ x, y, z, ry }, () => { k.box(w * 0.94, h * 0.9, d * 0.94, { color: C.woodD, round: 0 }); for (const s of [-1, 1]) { for (let i = 0; i < 2; i++) { k.box(w, h * 0.42, 0.05, { y: i * h * 0.5, z: s * d / 2, color, jit: 0.07, round: 0.015 }); k.box(0.05, h * 0.42, d, { x: s * w / 2, y: i * h * 0.5, color, jit: 0.07, round: 0.015 }); } for (const t of [-1, 1]) k.box(0.08, h * 1.04, 0.08, { x: s * w / 2, z: t * d / 2, color: C.wood, round: 0.015 }); } if (fill) for (let i = 0; i < 9; i++) k.puff(w * 0.16, { x: ((i % 3) - 1) * w * 0.28, y: h * 0.95 + 0.05 * h1(i, seed), z: (Math.floor(i / 3) - 1) * d * 0.28, color: Array.isArray(fill) ? fill[i % fill.length] : fill, d: 0 }); }); }
export function sack(k, x, z, { y = 0, s = 1, color = '#e2cfa4', ry = 0, fill } = {}) { k.at({ x, y, z, s, ry }, () => { k.lathe([[0.001, 0], [0.24, 0.02], [0.3, 0.2], [0.25, 0.46], [0.12, 0.56], [0.17, 0.66], fill ? [0.02, 0.6] : [0.001, 0.6]], { color, seg: 9 }); k.torus(0.125, 0.028, { y: 0.56, rx: HP, color: C.berry, seg: 9, rad: 4 }); if (fill) k.puff(0.14, { y: 0.63, color: fill, s: [1, 0.5, 1] }); }); }
export function parcel(k, x, z, { y = 0, w = 0.5, h = 0.36, d = 0.4, ry = 0, color = '#dcb27a', band = C.berry } = {}) { k.at({ x, y, z, ry }, () => { k.box(w, h, d, { color, round: 0.03 }); k.box(w * 1.015, h * 1.015, 0.07, { color: band, round: 0 }); k.box(0.07, h * 1.016, d * 1.015, { color: band, round: 0 }); for (const s of [-1, 1]) k.puff(0.07, { x: s * 0.08, y: h + 0.04, s: [1.4, 0.7, 0.8], rz: s * 0.4, color: band }); }); }
export function rock(k, x, z, r, { y = 0, color = C.stoneM, seed = 1, s = [1, 0.75, 1] } = {}) { k.puff(r, { x, y: y + r * 0.45, z, d: 1, s, ry: seed * 1.7, color, top: lite(color, 0.35), noise: 0.06, shade: 0.3 }); }
/** Ring of stones, for wells and pools. */
export function stoneRing(k, { x = 0, y = 0, z = 0, r = 1, h = 0.7, n, t = 0.3, rows = 2, color = C.stone }) { n ||= Math.round((r * Math.PI * 2) / 0.45); for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = ((i + (j % 2) * 0.5) / n) * Math.PI * 2, q = h1(i, j, 3); k.box(((r * Math.PI * 2) / n) * 1.02, (h / rows) * 1.05, t, { x: x + Math.sin(a) * r, y: y + (j * h) / rows, z: z + Math.cos(a) * r, ry: a, color: mix(color, C.stoneD, q * 0.45), round: 0.06, shade: 0.12 }); } }
export { O, mix, lite, deep, h1, rgb, PETAL, HP };
