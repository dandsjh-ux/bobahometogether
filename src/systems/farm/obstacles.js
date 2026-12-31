// What the valley has grown over the homestead: long grass, brambles, stones, wood, boulders, old walls and giant roots.
import { PK, FarPK, polar } from './shapes.js';
import { FM } from './mats.js';
import { withLeaves } from './earth.js';
import { rng } from '../../core/util.js';

/**
 * w,d footprint in tiles (turned for `turn` kinds) · tool · need = tool level · hits with a tool of that level · block = stops bears ·
 * seconds a swing · verb on the button · looks = how many models.
 */
export const OBS = {
  grass: { ch: 'g', name: 'Long grass', w: 1, d: 1, tool: 'sickle', need: 0, hits: 1, dur: 0.4, verb: 'Cut', looks: 3, sound: 'sickle', chip: ['#8fc75a', '#d9cf7a'], leafy: true },
  bramble: { ch: 'b', name: 'Brambles', w: 1, d: 1, tool: 'sickle', need: 0, hits: 2, dur: 0.44, block: true, verb: 'Cut', looks: 3, sound: 'sickle', chip: ['#5f8f45', '#a8566e'], leafy: true },
  thicket: { ch: 'B', name: 'A bramble thicket', w: 2, d: 2, tool: 'sickle', need: 0, hits: 5, dur: 0.44, block: true, verb: 'Cut', looks: 2, sound: 'sickle', chip: ['#5f8f45', '#6d3f7a'], leafy: true },
  stone: { ch: 's', name: 'A stone', w: 1, d: 1, tool: 'hammer', need: 0, hits: 2, dur: 0.5, block: true, verb: 'Break', looks: 3, sound: 'hammer', end: 'rockbreak', chip: ['#c4bbae', '#968c82'] },
  branch: { ch: 'r', name: 'A branch', w: 1, d: 1, tool: 'axe', need: 0, hits: 2, dur: 0.48, verb: 'Chop', looks: 3, sound: 'axe', chip: ['#d9ab74', '#8a5c3a'] },
  log: { ch: 'l', turned: 'L', name: 'A log', w: 2, d: 1, tool: 'axe', need: 0, hits: 4, dur: 0.5, block: true, verb: 'Chop', looks: 2, sound: 'axe', chip: ['#e2b880', '#8a5c3a'] },
  stump: { ch: 'p', name: 'A stump', w: 1, d: 1, tool: 'axe', need: 1, hits: 5, dur: 0.52, block: true, verb: 'Chop', looks: 2, sound: 'axe', end: 'treefall', chip: ['#e2b880', '#7a4f33'] },
  tree: { ch: 't', turned: 'T', name: 'A fallen tree', w: 3, d: 1, tool: 'axe', need: 1, hits: 7, dur: 0.52, block: true, verb: 'Chop', looks: 2, sound: 'axe', end: 'treefall', chip: ['#e2b880', '#7a4f33'] },
  boulder: { ch: 'o', name: 'A boulder', w: 2, d: 2, tool: 'hammer', need: 1, hits: 6, dur: 0.55, block: true, verb: 'Break', looks: 2, sound: 'hammer', end: 'rockbreak', chip: ['#c4bbae', '#8a817a'], push: true },
  wall: { ch: 'w', turned: 'W', name: 'A tumbledown wall', w: 3, d: 1, tool: 'hammer', need: 2, hits: 8, dur: 0.55, block: true, verb: 'Break', looks: 2, sound: 'hammer', end: 'rockbreak', chip: ['#c97a5a', '#d8c3a8'] },
  root: { ch: 'k', name: 'A giant root', w: 2, d: 2, tool: 'axe', need: 2, hits: 9, dur: 0.55, block: true, verb: 'Chop', looks: 2, sound: 'axe', end: 'treefall', chip: ['#b98350', '#6b4530'] },
};
export const OB_CH = {}; for (const [id, o] of Object.entries(OBS)) { OB_CH[o.ch] = { kind: id, turn: 0 }; if (o.turned) OB_CH[o.turned] = { kind: id, turn: 1 }; }
/** What has grown back since, one letter for each stage: a small tuft, long grass, brambles, a thicket. These never count as part of clearing a plot. */
export const WEED = ['', 'h', 'i', 'c', 'C']; ['', 'grass', 'grass', 'bramble', 'thicket'].forEach((kind, n) => { if (n) OB_CH[WEED[n]] = { kind, turn: 0, weed: n }; });

/** How much of what grows on each plot. Tuned so that clearing takes the minutes the design asks for. */
export const MIX = {
  first: { grass: 74, bramble: 30, thicket: 1, stone: 16, branch: 14, log: 5 },
  garden: { grass: 68, bramble: 52, thicket: 6, stone: 18, branch: 16, log: 8 },
  workshop: { grass: 54, bramble: 28, thicket: 2, stone: 24, branch: 40, log: 18 },
  pond: { grass: 46, bramble: 26, thicket: 2, stone: 22, branch: 16, log: 6 },
  coop: { grass: 78, bramble: 34, thicket: 3, stone: 34, branch: 20, log: 9 },
  orchard: { grass: 58, bramble: 26, thicket: 2, stone: 12, branch: 26, log: 7, stump: 14, tree: 9, boulder: 4 },
  bees: { grass: 92, bramble: 24, thicket: 2, stone: 14, branch: 12, log: 3, stump: 10, tree: 5, boulder: 10 },
  long: { grass: 70, bramble: 20, thicket: 1, stone: 26, branch: 12, log: 6, stump: 12, tree: 6, boulder: 11 },
  bramble: { grass: 30, bramble: 66, thicket: 14, stone: 10, branch: 8, log: 2, stump: 9, tree: 3, boulder: 6 },
  barn: { grass: 60, bramble: 18, thicket: 1, stone: 26, branch: 12, log: 12, stump: 9, tree: 5, boulder: 12 },
  stable: { grass: 60, bramble: 14, thicket: 1, stone: 16, branch: 8, log: 8, stump: 9, tree: 5, boulder: 8, wall: 10, root: 4 },
  stony: { grass: 28, bramble: 10, stone: 50, boulder: 18, wall: 11, stump: 5, tree: 1, root: 2 },
  glass: { grass: 48, bramble: 18, thicket: 1, stone: 22, branch: 6, stump: 7, tree: 3, boulder: 7, wall: 12, root: 5 },
  sunny: { grass: 58, bramble: 14, thicket: 1, stone: 12, branch: 8, stump: 11, tree: 8, boulder: 7, wall: 5, root: 8 },
  well: { grass: 46, bramble: 20, thicket: 2, stone: 14, branch: 14, stump: 11, tree: 6, boulder: 6, wall: 6, root: 9 },
};

const GREEN = '#6fae4a', GREEN2 = '#a9d667', BARK = '#8a5c3a', BARK2 = '#a97a50', WOOD = '#e2b880', ROCK = '#aaa197', ROCK2 = '#d3cabd', MOSS = '#7fae55';
const moss = (k, r, o) => k.blob(r, { detail: 1, bump: 0.25, color: MOSS, top: '#a3cb6c', s: [1, 0.35, 1], shade: 0.1, ...o });
const rings = (k, r, y, o = {}) => k.cyl(r * 0.94, r * 0.94, 0.012, { y, color: WOOD, seg: 12, shade: 0, ...o }).cyl(r * 0.6, r * 0.6, 0.016, { y, color: '#cf9f66', seg: 12, shade: 0, ...o }).cyl(r * 0.26, r * 0.26, 0.02, { y, color: WOOD, seg: 10, shade: 0, ...o });
const berry = (k, pts, col, r = 0.045) => k.dots(pts, r, col, { top: '#ffffff', shade: 0.5, seg: 6, s: 1 });

/** The lumps a bush is made of: [x, y, z, radius, squash]. Uneven on purpose, so no two sides look the same. */
const BUSH = {
  bramble: (v) => [[[0, 0.3, 0, 0.37, 0.88], [0.22, 0.22, 0.12, 0.25, 0.9], [-0.2, 0.2, 0.16, 0.24, 0.85]], [[-0.06, 0.26, 0.02, 0.36, 0.8], [0.22, 0.32, -0.08, 0.25, 1], [-0.05, 0.18, 0.26, 0.22, 0.85]], [[0.05, 0.34, -0.04, 0.33, 1], [-0.24, 0.2, 0.02, 0.27, 0.85], [0.18, 0.18, 0.22, 0.24, 0.8]]][v],
  thicket: (v) => (v ? [[-0.34, 0.5, -0.26, 0.56, 0.95], [0.4, 0.42, -0.3, 0.5, 0.9], [0.28, 0.4, 0.42, 0.5, 0.85], [-0.42, 0.34, 0.42, 0.44, 0.85], [0.04, 0.78, 0, 0.42, 0.85]] : [[0.32, 0.54, -0.24, 0.58, 0.95], [-0.42, 0.42, -0.34, 0.48, 0.9], [-0.3, 0.42, 0.38, 0.52, 0.85], [0.44, 0.32, 0.44, 0.42, 0.85], [-0.02, 0.74, 0.04, 0.44, 0.9]]),
};
const CARDS = { bramble: [22, 0.36, 0.7], thicket: [44, 0.5, 1.15] };
/** The solid part of a bush, a little smaller than its leaves. */
const body = (puffs, seed, big = 0.94) => { const k = new PK(); for (const q of puffs) k.blob(q[3] * big, { x: q[0], y: Math.max(-0.06, q[1] - q[3] * big * q[4]), z: q[2], s: [1, q[4], 1], detail: 1, bump: 0.34, seed: seed + q[0] * 9, color: '#4c8a3c', top: '#a4d868', shade: 0.5 }); return k.geo(); };
/** Blackberries, some still red, tucked between the leaves. */
const fruit = (k, R, puffs, n, v) => { for (let i = 0; i < n; i++) { const q = puffs[i % puffs.length], a = R() * 6.28, u = R.range(0.05, 0.75), s = Math.sqrt(1 - u * u) * 1.12, x = q[0] + Math.cos(a) * q[3] * s, y = q[1] + u * q[3] * q[4] * 1.1, z = q[2] + Math.sin(a) * q[3] * s; [[0, 0, 0], [0.045, -0.03, 0.02]].forEach(([p, w, e], j) => k.ball(0.034, { x: x + p, y: y + w, z: z + e, center: true, seg: 5, color: (i + j + v) % 3 ? '#3c2350' : '#b32f45', top: (i + j + v) % 3 ? '#7a5596' : '#e8697a', shade: 0.3 })); } };

const MODEL = {
  grass(k, v) {
    const R = rng(11 + v); const tall = [0.62, 0.72, 0.58][v];
    for (let i = 0; i < 30; i++) { const a = R() * 6.28, r = Math.sqrt(R()) * 0.44; k.at({ x: Math.sin(a) * r, z: Math.cos(a) * r, ry: R() * 6.28 }, (q) => q.leaf(0.07, tall * R.range(0.62, 1.2), { lean: 0.08, bend: R.range(0.3, 0.95), wide: 0.3, seg: 3, color: R() < 0.3 ? '#8cc152' : GREEN, top: GREEN2, up: 0.75 })); }
    if (v === 0) for (let i = 0; i < 5; i++) { const a = R() * 6.28, r = R() * 0.34, h = R.range(0.62, 0.84); k.cyl(0.008, 0.012, h, { x: Math.sin(a) * r, z: Math.cos(a) * r, seg: 4, color: '#c9c06a' }).ball(0.05, { x: Math.sin(a) * r, y: h - 0.03, z: Math.cos(a) * r, s: [0.6, 1.9, 0.6], seg: 5, color: '#e6d58a' }); }
    if (v === 1) for (let i = 0; i < 6; i++) { const a = R() * 6.28, r = R() * 0.36, h = R.range(0.5, 0.78), c = R.pick(['#fff3d6', '#f7b7c8', '#ffd65c', '#b7a0e6']); k.cyl(0.008, 0.01, h, { x: Math.sin(a) * r, z: Math.cos(a) * r, seg: 4, color: GREEN }); k.at({ x: Math.sin(a) * r, y: h, z: Math.cos(a) * r, rx: 0.4 }, (q) => { for (let p = 0; p < 5; p++) q.ball(0.035, { x: Math.sin(p * 1.257) * 0.045, z: Math.cos(p * 1.257) * 0.045, s: [1, 0.5, 1], seg: 5, color: c, shade: 0 }); q.ball(0.026, { y: 0.008, seg: 5, color: '#f4b740' }); }); }
    if (v === 2) k.rosette(6, 0.17, 0.34, { r: 0.06, lean: 0.9, bend: 0.5, fold: 0.3, color: '#6aa84f', top: '#9ccf66', seed: v });
  },
  bramble(k, v, far) {
    const R = rng(31 + v); 
    if (!far) for (let i = 0; i < 2; i++) { const a = i * 2.7 + R() * 1.2, h = R.range(0.62, 0.74), b = a + R.range(0.5, 1.1); k.tube([polar(a, 0.12, 0.3), polar(a, 0.24, h), polar(b, 0.38, h * 0.82), polar(b + 0.15, 0.48, h * 0.45)], 0.012, { seg: 6, rad: 3, color: '#7a4a4a', top: '#a8656c', shade: 0.2 }); }
    fruit(k, R, BUSH.bramble(v), far ? 1 : 3, v);
  },
  thicket(k, v, far) {
    const R = rng(71 + v); 
    if (!far) for (let i = 0; i < 4; i++) { const a = i * 1.6 + R() * 0.9, h = R.range(1.1, 1.28), b = a + R.range(0.4, 0.9); k.tube([polar(a, 0.3, 0.6), polar(a, 0.5, h), polar(b, 0.78, h * 0.82), polar(b + 0.12, 0.94, h * 0.42)], 0.019, { seg: 7, rad: 3, color: '#74464a', top: '#a8656c', shade: 0.2 }); }
    fruit(k, R, BUSH.thicket(v), far ? 3 : 7, v ? 1 : 0);
  },
  stone(k, v) {
    k.blob(0.31, { detail: 1, bump: 0.32, seed: v * 3 + 1, s: [1.12, 0.92, 0.95], color: ROCK, top: ROCK2, shade: 0.32, noise: 0.05 }).blob(0.18, { x: 0.28, z: 0.16, detail: 1, bump: 0.3, seed: v + 5, color: '#9b9289', top: '#c6bdb1' });
    if (v !== 1) k.blob(0.13, { x: -0.27, z: 0.22, detail: 0, bump: 0.2, seed: v, color: ROCK, top: ROCK2 }); moss(k, 0.17, { x: -0.06, y: 0.42, z: -0.05, seed: v }); k.rosette(4, 0.07, 0.22, { x: -0.3, z: -0.1, lean: 0.3, bend: 0.7, seg: 2, color: GREEN, top: GREEN2 });
  },
  branch(k, v) {
    const s = [1, -1, 1][v]; k.tube([[-0.44, 0.06, 0.1 * s], [-0.15, 0.09, -0.04], [0.15, 0.08, 0.05 * s], [0.45, 0.11, -0.12 * s]], 0.055, { rad: 6, seg: 10, color: BARK, top: BARK2 }).tube([[0.02, 0.08, 0.02], [0.14, 0.2, 0.18 * s], [0.2, 0.25, 0.36 * s]], 0.032, { rad: 5, seg: 6, color: BARK, top: BARK2 }).tube([[-0.18, 0.09, -0.03], [-0.26, 0.2, -0.2 * s], [-0.24, 0.24, -0.34 * s]], 0.028, { rad: 5, seg: 5, color: BARK, top: BARK2 });
    k.ball(0.052, { x: -0.45, y: 0.06, z: 0.1 * s, center: true, seg: 7, s: [0.4, 1, 1], color: WOOD, shade: 0 }); for (const [x, y, z, r] of [[0.2, 0.26, 0.36 * s, 0.4], [0.2, 0.24, 0.32 * s, 2.6], [-0.24, 0.24, -0.34 * s, 3.4], [0.44, 0.12, -0.12 * s, 1.4], [0.42, 0.12, -0.1 * s, 2.6]]) k.at({ x, y, z, ry: r }, (q) => q.leaf(0.13, 0.2, { lean: 0.9, bend: 0.5, fold: 0.25, seg: 2, color: '#6aa84f', top: '#a3cf66' }));
    if (v === 2) k.tube([[0.28, 0.05, 0.28], [0.05, 0.07, 0.34], [-0.3, 0.05, 0.3]], 0.035, { rad: 5, seg: 6, color: '#9a6b45', top: BARK2 });
  },
  log(k, v) {
    k.at({ y: 0.27, rz: Math.PI / 2, x: 0.88 }, (q) => { q.cyl(0.27, 0.25, 1.76, { seg: 11, color: BARK, top: BARK2, shade: 0, noise: 0.07 }); rings(q, 0.25, -0.012); rings(q, 0.27, 1.752); });
    k.cyl(0.075, 0.09, 0.2, { x: -0.3, y: 0.44, z: 0.06, rz: 0.35, color: BARK2, seg: 7 }).cyl(0.07, 0.07, 0.012, { x: -0.37, y: 0.63, z: 0.06, rz: 0.35, color: WOOD, seg: 7 }); moss(k, 0.3, { x: 0.35, y: 0.42, seed: v, s: [1.3, 0.32, 0.75] }); moss(k, 0.16, { x: -0.62, y: 0.46, z: 0.02, seed: 4 });
    const m = (x, z, s) => k.at({ x, y: 0.02, z, s }, (q) => q.cyl(0.035, 0.045, 0.16, { color: '#fff3df', seg: 7 }).ball(0.1, { y: 0.12, s: [1, 0.7, 1], color: v ? '#e07a4c' : '#e2574c', seg: 9 }).dots([[0.03, 0.245, 0.03], [-0.05, 0.225, 0.02], [0.01, 0.23, -0.05]], 0.016, '#fff8ea', { seg: 5 })); m(0.1, 0.36, 1); m(0.26, 0.38, 0.7);
    k.rosette(5, 0.07, 0.26, { x: -0.55, z: 0.32, lean: 0.25, bend: 0.8, seg: 2, color: GREEN, top: GREEN2 });
  },
  stump(k, v) {
    k.cyl(0.33, 0.41, 0.42, { seg: 11, color: '#7a4f33', top: '#a4744a', noise: 0.08 }); rings(k, 0.33, 0.42); for (let i = 0; i < 5; i++) { const a = i * 1.257 + v * 0.5; k.tube([polar(a, 0.28, 0.22), polar(a + 0.08, 0.42, 0.1), polar(a + 0.16, 0.56, 0.01)], 0.085, { rad: 5, seg: 4, color: '#7a4f33', top: '#94663f' }); }
    moss(k, 0.18, { x: -0.2, y: 0.36, z: 0.14, seed: v + 1 }); k.rosette(5, 0.1, 0.22, { x: 0.12, y: 0.42, z: -0.08, lean: 0.2, bend: 0.6, fold: 0.3, seg: 2, color: '#6aa84f', top: '#b3dc74' }); if (v) k.ball(0.09, { x: 0.36, y: 0.2, z: 0.16, s: [1, 0.45, 1], seg: 8, color: '#e9b36a', top: '#fbe0ac' }).ball(0.07, { x: 0.38, y: 0.1, z: 0.08, s: [1, 0.45, 1], seg: 8, color: '#e9b36a', top: '#fbe0ac' });
  },
  tree(k, v) {
    k.at({ y: 0.36, rz: Math.PI / 2 - 0.03, x: 1.25 }, (q) => { q.cyl(0.24, 0.36, 2.6, { seg: 11, color: '#7a4f33', top: '#94663f', shade: 0, noise: 0.08 }); rings(q, 0.36, -0.012); });
    for (let i = 0; i < 5; i++) { const a = i * 1.25 + 0.4; k.tube([[1.18, 0.36 + Math.sin(a) * 0.16, Math.cos(a) * 0.16], [1.36, 0.36 + Math.sin(a) * 0.32, Math.cos(a) * 0.32], [1.42, 0.36 + Math.sin(a) * 0.46, Math.cos(a) * 0.44]].map(([x, y, z]) => [x, Math.max(0.03, y), z]), 0.065, { rad: 5, seg: 5, color: '#6b4530', top: BARK }); }
    k.tube([[-0.5, 0.45, 0.05], [-0.7, 0.85, 0.12], [-1.0, 1.15, 0.05]], 0.085, { rad: 6, seg: 6, color: '#7a4f33', top: '#94663f' }).tube([[0.1, 0.5, -0.05], [0.18, 0.85, -0.18], [0.05, 1.05, -0.3]], 0.065, { rad: 6, seg: 5, color: '#7a4f33', top: '#94663f' }).tube([[-1.2, 0.35, 0], [-1.42, 0.5, 0.2], [-1.5, 0.62, 0.32]], 0.07, { rad: 5, seg: 5, color: '#7a4f33', top: '#94663f' });
    const tuft = (x, y, z, s) => k.at({ x, y, z, s }, (q) => q.rosette(7, 0.2, 0.36, { lean: 0.7, bend: 0.7, fold: 0.25, seg: 2, color: '#5f9c48', top: '#a3cf66', seed: x * 9 })); tuft(-1.0, 1.1, 0.05, 1); tuft(0.05, 1.0, -0.3, 0.8); tuft(-1.48, 0.56, 0.3, 0.9);
    moss(k, 0.34, { x: 0.45, y: 0.6, seed: v, s: [1.4, 0.3, 0.8] }); moss(k, 0.24, { x: -0.4, y: 0.56, seed: 3, s: [1.2, 0.3, 0.8] });
    if (v) k.ball(0.13, { x: 0.75, y: 0.32, z: 0.3, s: [1, 0.4, 0.8], seg: 8, color: '#e9b36a', top: '#fbe0ac' }).ball(0.1, { x: 0.58, y: 0.24, z: 0.32, s: [1, 0.4, 0.8], seg: 8, color: '#e9b36a', top: '#fbe0ac' });
  },
  boulder(k, v) {
    k.blob(0.78, { detail: 2, bump: 0.26, seed: v * 4 + 2, s: [1.08, 0.94, 1], color: '#9d948b', top: ROCK2, shade: 0.4, noise: 0.05 }).blob(0.34, { x: 0.68, z: 0.52, detail: 1, bump: 0.3, seed: 3, color: '#8f867d', top: '#c6bdb1' }).blob(0.24, { x: -0.72, z: 0.56, detail: 1, bump: 0.3, seed: 6, color: ROCK, top: ROCK2 });
    moss(k, 0.42, { x: -0.12, y: 1.12, z: -0.08, seed: v, s: [1.2, 0.34, 1.05] }); moss(k, 0.18, { x: 0.66, y: 0.5, z: 0.5, seed: 2 });
    for (const [a, y, r] of [[0.3, 0.55, 0.77], [0.75, 0.38, 0.8], [-0.25, 0.34, 0.8], [2.2, 0.6, 0.76]]) { const p = polar(a, r, y); k.at({ x: p[0], y: p[1], z: p[2], ry: a, rx: 1.35 }, (q) => (v ? q.cone(0.06, 0.18, { seg: 5, color: '#8fb7f0', top: '#e8f2ff', shade: 0 }) : q.ball(0.07, { center: true, s: [1.2, 0.5, 1], seg: 6, color: '#d98a4e', top: '#f0b37a', shade: 0 }))); }
    k.rosette(6, 0.08, 0.34, { x: 0.1, z: 0.84, lean: 0.25, bend: 0.8, seg: 2, color: GREEN, top: GREEN2 }).rosette(5, 0.08, 0.3, { x: -0.84, z: -0.2, lean: 0.25, bend: 0.8, seg: 2, color: GREEN, top: GREEN2 });
  },
  wall(k, v) {
    const R = rng(91 + v), col = ['#c97a5a', '#d18a66', '#b96a4e', '#d8a27c']; const rows = v ? [7, 5, 4, 1] : [7, 6, 3, 2];
    rows.forEach((n, j) => { const x0 = j < 1 ? -1.32 : v ? -1.3 + j * 0.16 : -1.2; for (let i = 0; i < n; i++) k.brick(0.4, 0.23, 0.42, { x: x0 + i * 0.42 + (j % 2) * 0.12, y: j * 0.235, z: R.range(-0.03, 0.03), ry: R.range(-0.07, 0.07), rz: j > 1 ? R.range(-0.06, 0.06) : 0, color: R.pick(col), shade: 0.12, noise: 0.05 }); });
    for (const [x, z, a, b] of [[0.95, 0.38, 0.7, 0.2], [1.25, 0.2, 1.9, 0], [0.4, 0.42, 2.5, 0.1], [-0.9, 0.42, 0.3, 0], [0.8, -0.4, 1.1, 0.15]]) k.brick(0.38, 0.2, 0.26, { x, z, ry: a, rz: b, color: R.pick(col), noise: 0.05 });
    for (let i = 0; i < 12; i++) k.at({ x: -1.3 + R() * 1.7, y: R.range(0.3, 0.85), z: 0.22, ry: R.range(-0.5, 0.5) }, (q) => q.leaf(0.17, 0.2, { lean: 1.7, bend: 0.8, fold: 0.3, seg: 2, color: '#548a41', top: '#92c763' })); moss(k, 0.22, { x: -0.7, y: rows[3] ? 0.92 : 0.7, seed: v, s: [1.4, 0.3, 0.9] }); k.rosette(6, 0.08, 0.32, { x: 1.2, z: -0.25, lean: 0.25, bend: 0.8, seg: 2, color: GREEN, top: GREEN2 });
  },
  root(k, v) {
    const R = rng(131 + v); k.blob(0.42, { detail: 1, bump: 0.35, seed: v, s: [1.1, 0.8, 1.1], color: '#6b4530', top: '#94663f' });
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + R() * 0.4, h = R.range(0.5, 0.95), r = R.range(0.85, 1); k.tube([polar(a, 0.12, 0.45), polar(a + 0.15, 0.42, h), polar(a + 0.35, 0.72, h * 0.62), polar(a + 0.3, r, 0.04)], 0.11 + R() * 0.05, { rad: 6, seg: 8, color: '#6b4530', top: '#a4744a', shade: 0.25, noise: 0.07 }); }
    k.tube([polar(0, 0.4, 0.1), polar(0.6, 0.55, 0.95), polar(2.2, 0.3, 1.18), polar(3.1, 0.62, 0.7), polar(3.3, 0.92, 0.05)], 0.12, { rad: 6, seg: 12, color: '#7a4f33', top: '#a97a50', shade: 0.25 }); moss(k, 0.26, { x: 0.12, y: 1.02, z: -0.1, seed: 2 }); moss(k, 0.2, { x: -0.4, y: 0.62, z: 0.25, seed: 5 });
    for (let i = 0; i < 3; i++) { const p = polar(1 + i * 2.1, 0.62, 0); k.at({ x: p[0], z: p[2], s: 0.9 + i * 0.15 }, (q) => q.cyl(0.03, 0.04, 0.18, { color: '#eadcf5', seg: 6 }).cone(0.12, 0.13, { y: 0.13, seg: 9, color: '#9a7fd0', top: '#d6c4f5' })); } k.rosette(6, 0.16, 0.34, { x: -0.7, z: -0.55, lean: 0.4, bend: 0.8, fold: 0.3, seg: 3, color: '#5f9c48', top: '#a3cf66' });
  },
};
/** Register every look with the pool. */
export function defObstacles(pool) {
  for (const [id, o] of Object.entries(OBS)) for (let v = 0; v < o.looks; v++) pool.def(`ob_${id}${v}`, () => {
    const k = new PK(), f = new FarPK(), c = CARDS[id]; MODEL[id](k, v); MODEL[id](f, v, true); let geo = k.geo(), far = f.geo();
    if (c) { const o = { seed: id + v, top: c[2], blossom: [0, 0.09, 0.04][v] }; const b = body(BUSH[id](v), v); geo = withLeaves(geo, b, BUSH[id](v), c[0], c[1], o); far = withLeaves(far, body(BUSH[id](v), v, 1.05), BUSH[id](v), 0, 0, o); }
    return { geo, far, farMat: c && FM.leafyFar, mat: c ? FM.leafy : id === 'grass' ? FM.wild : o.leafy ? FM.stiff : FM.solid, cast: id !== 'grass' };
  });
}
