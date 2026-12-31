// The 64 x 64 tiles of the homestead: what grows wild on them, what has been dug and planted, and how all that is saved in little strings.
import { PLOTS, plotAt, onPath, HOME, COTTAGE, PUMP, HEART } from '../../world/layout.js';
import { pondDist } from '../../world/ground.js';
import { CROPS } from '../../data/items.js';
import { rng, hashStr, hash01 } from '../../core/util.js';
import { OBS, OB_CH, WEED, MIX } from './obstacles.js';
import { KEEP_AT, HERB_AT, HEAP_AT, TABLE_AT } from '../../data/keepsakes.js';
export const N = 64, SIZE = N * N;
export const idx = (x, z) => (x < 0 || z < 0 || x >= N || z >= N ? -1 : Math.floor(z) * N + Math.floor(x));
export const tx = (i) => i % N, tz = (i) => (i / N) | 0;
/** Order never changes: it is what the save file means by a letter. New crops go at the end. */
export const CROP_LIST = ['springonion', 'radish', 'peas', 'potato', 'strawberry', 'rhubarb', 'cucumber', 'tomato', 'blueberry', 'sunflower', 'sweetcorn', 'watermelon', 'carrot', 'wheat', 'sweetpotato', 'mushroomlog', 'cranberry', 'pumpkin', 'leek', 'winterberry', 'snowcabbage', 'pineapple', 'chilli', 'vanilla'];
/** One of them, in words. */
export const oneOf = (id) => ({ sunflower: 'sunflower', snowcabbage: 'snow cabbage' }[id] || CROPS[id].name).toLowerCase();
/** The larger crops. Now and then one of them grows this many times its usual size, and then only two bears together can pull it up. */
export const WHOPPERS = { radish: 2.5, rhubarb: 1.9, sunflower: 1.75, watermelon: 1.8, carrot: 2.4, pumpkin: 1.8, leek: 2.1, snowcabbage: 1.9 };
for (const id in CROPS) if (!CROP_LIST.includes(id)) CROP_LIST.push(id);
const inR = (x, z, r) => x + 0.5 > r.x && x + 0.5 < r.x + r.w && z + 0.5 > r.z && z + 0.5 < r.z + r.d;
const mid = (b, m = 0.2, front = 0) => { const turn = Math.abs(Math.sin(b.face || 0)) > 0.5, w = turn ? b.d : b.w, d = turn ? b.w : b.d, f = b.face || 0; return { x: b.x - w / 2 - m + Math.min(0, Math.sin(f) * front), z: b.z - d / 2 - m + Math.min(0, Math.cos(f) * front), w: w + m * 2 + Math.abs(Math.sin(f)) * front, d: d + m * 2 + Math.abs(Math.cos(f)) * front }; };
/** Never dug: buildings to come, and things that already stand somewhere. */
export const SITES = [
  { ...mid(HOME.coop, 0.4, 1), text: '[happy] This is where the hen coop will go one day.' }, { ...mid(HOME.hutch, 0.4, 1), text: '[think] This spot would be just right for a rabbit hutch.' }, { ...mid(HOME.barn, 0.4, 1.2), text: '[happy] One day, a big barn will stand right here.' }, { ...mid(HOME.stable, 0.4, 1), text: '[happy] This is where the stable will go one day.' },
  { ...mid(HOME.glasshouse, 0.4, 1), text: '[excited] One day we’ll build a glasshouse on this very spot!', glass: true }, { ...mid(HOME.craftBench, 0.3, 1), text: '[think] This is where the craft bench ought to go.' }, { x: HOME.hives.x - 3, z: HOME.hives.z - 1, w: 6, d: 2, text: '[wink] We’d best leave this bit for the bees.' }, { x: HOME.well.x - 1.5, z: HOME.well.z - 1.5, w: 3, d: 3, text: '[happy] The old well stands here, so there’s no planting.' },
  { ...COTTAGE.reach, text: '[think] The house might want to grow this way one day.' }, { x: HOME.dock.x - 1.4, z: 26, w: 2.8, d: 5, text: '[happy] That’s the path to the dock. Best keep it clear.' }, { x: HOME.bench2.x - 1, z: HOME.bench2.z - 1, w: 2, d: 2, text: '[love] That’s our reading bench. No planting there!' }, { x: HOME.gardenGate.x - 1.2, z: 14, w: 2.4, d: 2, text: '[think] We should keep the gateway nice and clear.' },
  { x: HERB_AT.x - 1.5, z: HERB_AT.z - 1.5, w: 3, d: 3, text: '[happy] This is where the herb spiral lives.', bare: true }, { x: HEAP_AT.x - 1, z: HEAP_AT.z - 1, w: 2, d: 2, text: '[laugh] That’s the compost heap. Phew, what a smell!', bare: true }, { ...TABLE_AT, text: '[think] Old Tansy told me to leave this strip bare, but she didn’t say why.' },
  { x: Math.floor(PUMP.x) - 1, z: Math.floor(PUMP.z) - 1, w: 3, d: 2, text: '[happy] The garden pump stands here, so there’s no planting.' }, { x: Math.floor(HEART.x) - 1, z: Math.floor(HEART.z) - 1, w: 2, d: 4, text: '[love] That’s our Heart Tree’s own little patch of ground.' },
  ...Object.values(KEEP_AT).map((k) => ({ x: k.x - k.w / 2, z: k.z - k.d / 2, w: k.w, d: k.d, text: '[think] It’s best if we leave this spot clear.' })),
];
const BED = { x0: 4, x1: 12, z: [[52, 55], [57, 60]] };
/** Tiles inside the glasshouse that are planting beds, and where potted trees stand. */
export const isBed = (x, z) => x >= BED.x0 && x < BED.x1 && BED.z.some(([a, b]) => z >= a && z < b);
export const inGlass = (x, z) => Math.abs(x + 0.5 - HOME.glasshouse.x) < HOME.glasshouse.w / 2 && Math.abs(z + 0.5 - HOME.glasshouse.z) < HOME.glasshouse.d / 2;
export const POTS = [[5, 51], [8, 51], [11, 51], [5, 60], [8, 60], [11, 60]].map(([x, z]) => ({ x: x + 0.5, z: z + 0.5 }));

const barePlace = (x, z) => { // where nothing wild ever grew
  if (onPath(x + 0.5, z + 0.5) || (z === 30 && hash01('v', x) < 0.5)) return true;
  const p = plotAt(x + 0.5, z + 0.5); if (!p || p.id === 'yard') return true; if (inR(x, z, HOME.firstTiles)) return true; if (pondDist(x + 0.5, z + 0.5) < 1.2) return true;
  if (SITES.some((s) => s.bare && inR(x, z, s))) return true; if (Math.abs(x + 0.5 - HOME.dock.x) < 1.2 && z > 25 && z < 31) return true; if (Math.hypot(x + 0.5 - HOME.bench2.x, z + 0.5 - HOME.bench2.z) < 1.5) return true; return Math.abs(x + 0.5 - HOME.gardenGate.x) < 1.2 && z >= 14 && z < 16;
};
/** Tiles where only things you can wade through may stand, so there is always a way round. */
export const isTrack = (x, z) => { const a = x % 16, b = z % 16; if (a === 0 || b === 0 || a === 15 && hash01('tr', x, z) < 0.5) return true; const f = HOME.firstTiles; return x >= f.x - 1 && x <= f.x + f.w && z >= f.z - 1 && z <= f.z + f.d; };

/** Grow one plot wild, always the same for the same save. → 256 letters */
export function growWild(plot, seed) {
  const R = rng(hashStr(`${seed}|wild|${plot.id}`)), cell = Array(256).fill('.'), mix = MIX[plot.id]; if (!mix) return cell.join('');
  const free = (x, z, block) => x >= 0 && z >= 0 && x < 16 && z < 16 && cell[z * 16 + x] === '.' && !barePlace(plot.x + x, plot.z + z) && !(block && isTrack(plot.x + x, plot.z + z));
  const spots = R.shuffle([...Array(256).keys()]);
  for (const kind of ['boulder', 'root', 'thicket', 'wall', 'tree', 'log', 'stump', 'stone', 'bramble', 'branch', 'grass']) {
    let left = mix[kind] || 0; const o = OBS[kind];
    for (const s of spots) {
      if (!left) break; const x = s % 16, z = (s / 16) | 0, turn = o.turned && R() < 0.45 ? 1 : 0, w = turn ? o.d : o.w, d = turn ? o.w : o.d; let ok = true;
      for (let j = 0; j < d && ok; j++) for (let i = 0; i < w && ok; i++) ok = free(x + i, z + j, o.block); if (!ok) continue;
      for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) cell[(z + j) * 16 + x + i] = '+'; cell[s] = turn ? o.turned : o.ch; left--;
    }
  }
  return cell.join('');
}
const B36 = '0123456789abcdefghijklmnopqrstuvwxyz', CH = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
export class Tiles {
  /** s: the farm's part of the save. */
  constructor(s, seed) {
    this.s = s; this.ob = new Int16Array(SIZE); this.obs = [null]; this.soil = new Uint8Array(SIZE); this.wet = new Uint8Array(SIZE); this.feed = new Uint8Array(SIZE); this.crop = new Uint8Array(SIZE); this.age = new Uint8Array(SIZE); this.wild = new Uint8Array(SIZE); this.giant = new Int16Array(SIZE); this.held = new Map(); this.site = new Int8Array(SIZE);
    this.left = {}; /* and what has grown back on each plot */ this.weeds = {}; for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) { const i = z * N + x; if (onPath(x + 0.5, z + 0.5)) this.site[i] = -1; else if (pondDist(x + 0.5, z + 0.5) < 1.12) this.site[i] = -2; else { const k = SITES.findIndex((q) => inR(x, z, q)); if (k >= 0) this.site[i] = k + 1; } }
    s.ob ??= {}; s.tot ??= {}; s.so ??= {};
    for (const p of PLOTS) {
      let t = s.ob[p.id]; if (typeof t !== 'string' || (t.length !== 256 && t !== '')) { t = s.ob[p.id] = growWild(p, seed); s.tot[p.id] = [...t].filter((c) => OB_CH[c]).length; }
      this.left[p.id] = this.weeds[p.id] = 0; for (let k = 0; k < t.length; k++) { const o = OB_CH[t[k]]; if (o) this._add(o.kind, p.x + (k % 16), p.z + ((k / 16) | 0), o.turn, p.id, o.weed); } s.tot[p.id] ??= this.left[p.id];
      // Always four full strings, even for bare ground: then two bears digging at once only ever change single letters.
      const q = (s.so[p.id] ??= {}); q.g ??= '.'.repeat(256); q.c ??= '.'.repeat(256); q.a ??= '0'.repeat(256); q.w ??= '0'.repeat(256); if (typeof q.g === 'string') for (let k = 0; k < 256; k++) { const g = q.g[k]; if (!g || g === '.') continue; const i = (p.z + ((k / 16) | 0)) * N + p.x + (k % 16); this.soil[i] = 1; this.wet[i] = 'wW'.includes(g) ? 1 : 0; this.feed[i] = 'TW'.includes(g) ? 1 : 0; const c = q.c?.[k]; if (c && c !== '.') { const n = CH.indexOf(c); if (n >= 0 && CROP_LIST[n]) { this.crop[i] = n + 1; this.age[i] = Math.max(0, B36.indexOf(q.a?.[k] ?? '0')); this.wild[i] = q.w?.[k] === '1' ? 1 : 0; } } }
    }
  }
  _add(kind, x, z, turn, plot, weed = 0) { const o = OBS[kind], w = turn ? o.d : o.w, d = turn ? o.w : o.d, id = this.obs.length, q = { id, kind, x, z, w, d, turn, plot, weed, hit: 0, cx: x + w / 2, cz: z + d / 2, look: Math.floor(hash01('look', x, z) * o.looks) }; this.obs.push(q); for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) this.ob[(z + j) * N + x + i] = id; (weed ? this.weeds : this.left)[plot]++; return q; }
  /** The letter it is saved as. */
  ch(o) { return o.weed ? WEED[o.weed] : o.turn ? OBS[o.kind].turned : OBS[o.kind].ch; }
  obAt(x, z) { const i = idx(x, z); return i < 0 ? null : this.obs[this.ob[i]] || null; }
  /** Take an obstacle away for good. */
  remove(o) { if (o.gone) return; o.gone = true; for (let j = 0; j < o.d; j++) for (let i = 0; i < o.w; i++) this.ob[(o.z + j) * N + o.x + i] = 0; (o.weed ? this.weeds : this.left)[o.plot]--; }
  /** The strings of plot p were changed by the other player. Take them in → {tiles: numbers that look different now, gone: obstacles that were cleared, grown: [letter, x, z] of what has grown} */
  take(p) {
    const tiles = [], gone = [], grown = [], t = this.s.ob[p.id] ?? '', q = this.s.so[p.id] || {};
    for (let k = 0; k < 256; k++) {
      const x = p.x + (k % 16), z = p.z + ((k / 16) | 0), i = z * N + x, o = this.obs[this.ob[i]], here = o && o.x === x && o.z === z, now = OB_CH[t[k]] ? t[k] : ''; if (here && this.ch(o) !== now) gone.push(o); if (now && !(here && this.ch(o) === now)) grown.push([now, x, z]);
      const g = q.g?.[k] || '.', on = g !== '.' ? 1 : 0, wet = 'wW'.includes(g) ? 1 : 0, feed = 'TW'.includes(g) ? 1 : 0, n = q.c?.[k] && q.c[k] !== '.' ? CH.indexOf(q.c[k]) + 1 : 0, age = n ? Math.max(0, B36.indexOf(q.a?.[k] ?? '0')) : 0, wild = q.w?.[k] === '1' ? 1 : 0;
      if (this.soil[i] !== on || this.wet[i] !== wet || this.feed[i] !== feed || this.crop[i] !== n || (n && this.age[i] !== age) || this.wild[i] !== wild) { this.soil[i] = on; this.wet[i] = wet; this.feed[i] = feed; this.crop[i] = n; this.age[i] = age; this.wild[i] = wild; tiles.push(i); }
    } return { tiles, gone, grown };
  }
  /** Write the strings back into the save. */
  store() {
    for (const p of PLOTS) {
      if (!this.left[p.id] && !this.weeds[p.id]) this.s.ob[p.id] = ''; else { const c = Array(256).fill('.'); for (let k = 0; k < 256; k++) { const x = p.x + (k % 16), z = p.z + ((k / 16) | 0), o = this.obs[this.ob[z * N + x]]; if (o) c[k] = o.x === x && o.z === z ? this.ch(o) : '+'; } this.s.ob[p.id] = c.join(''); }
      let g = '', c = '', a = '', w = ''; for (let k = 0; k < 256; k++) { const i = (p.z + ((k / 16) | 0)) * N + p.x + (k % 16); if (this.soil[i]) { g += this.wet[i] ? (this.feed[i] ? 'W' : 'w') : this.feed[i] ? 'T' : 't'; } else g += '.'; c += this.crop[i] ? CH[this.crop[i] - 1] : '.'; a += B36[Math.min(35, this.age[i])]; w += this.wild[i] ? '1' : '0'; }
      Object.assign(this.s.so[p.id], { g, c, a, w });
    }
  }
}
