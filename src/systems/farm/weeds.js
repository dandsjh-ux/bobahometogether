// Weeds creep back over ground that nobody uses: a small tuft, then long grass, then brambles, and in the end a thicket. Never in winter.
// They are kept apart from what first grew wild (see WEED in obstacles.js), so a plot that has been cleared once stays cleared for good.
import { PLOTS } from '../../world/layout.js';
import { idx, tx, tz, isTrack } from './tiles.js';
/** Chance each night: a tuft becomes long grass, grass becomes brambles, two brambles side by side become a thicket. */
export const PACE = { grass: 0.2, bramble: 0.1, thicket: 0.1 };
/** Never more than this share of the unused ground of a plot. */
export const MOST = 0.4;
const near8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]], SQUARE = [[0, 0], [1, 0], [0, 1], [1, 1]];

/** One night of growing. F: the farm, R: a seeded chance, the same for both players. → {fresh: new tufts, thick: ids of plots where a thicket closed up} */
export function growWeeds(F, R, wet) {
  const T = F.T, G = F.G, out = { fresh: 0, thick: [] }, weed = (i) => { const o = i < 0 ? null : T.obs[T.ob[i]]; return o?.weed ? o : null; };
  const unused = (i) => i >= 0 && T.site[i] === 0 && !T.soil[i] && !T.crop[i] && !T.giant[i] && !F.things.has(i) && !F.held.has(i);
  const clear = (i) => { const x = tx(i) + 0.5, z = tz(i) + 0.5, g = G.world.grid; return g.isFree(x - 0.25, z - 0.25) && g.isFree(x + 0.25, z - 0.25) && g.isFree(x - 0.25, z + 0.25) && g.isFree(x + 0.25, z + 0.25); };
  const open = (i) => unused(i) && !T.ob[i] && clear(i);
  /** Prickly things keep one step away from crops, trees, buildings and paths, and leave the lanes between the plots free. */
  const prickly = (i) => unused(i) && !isTrack(tx(i), tz(i)) && near8.every(([a, b]) => unused(idx(tx(i) + a, tz(i) + b)));
  for (const p of PLOTS) {
    if (p.id === 'yard' || T.left[p.id] > (F.s.tot[p.id] || 0) / 2) continue; const tiles = []; for (let k = 0; k < 256; k++) tiles.push((p.z + ((k / 16) | 0)) * 64 + p.x + (k % 16));
    const old = tiles.filter((i) => { const o = weed(i); return o && o.x === tx(i) && o.z === tz(i); }), inside = (x, z) => x >= p.x && z >= p.z && x < p.x + 16 && z < p.z + 16, done = new Set();
    for (const i of old) { const o = weed(i); if (o?.weed !== 3 || done.has(o)) continue; if (R() >= PACE.thicket) continue;
      for (const [a, b] of SQUARE) { const x = o.x - a, z = o.z - b, sq = SQUARE.map(([u, v]) => (inside(x + u, z + v) ? idx(x + u, z + v) : -1)); if (sq.some((j) => j < 0 || !prickly(j) || !(open(j) || (weed(j) && weed(j).weed < 4 && !done.has(weed(j))))) || sq.filter((j) => weed(j)?.weed === 3).length < 2) continue; for (const j of sq) if (weed(j)) F._unweed(weed(j)); done.add(F._grow('C', x, z, p.id)); out.thick.push(p.id); break; } }
    for (const i of old) { const o = weed(i); if (!o || done.has(o) || o.weed > 2) continue; const r = R(); if (o.weed === 1 && r < PACE.grass) { F._unweed(o); F._grow('i', tx(i), tz(i), p.id); } else if (o.weed === 2 && r < PACE.bramble && prickly(i)) { F._unweed(o); F._grow('c', tx(i), tz(i), p.id); } }
    const free = tiles.filter(open), has = tiles.filter(weed).length; let n = (R() < 0.7 ? 1 : 0) + (R() < (wet ? 0.7 : 0.2) ? 1 : 0) + (has > 15 && R() < 0.5 ? 1 : 0); n = Math.min(n, Math.floor((free.length + has) * MOST) - has);
    for (; n > 0 && free.length; n--) { const by = free.filter((i) => near8.some(([a, b]) => weed(idx(tx(i) + a, tz(i) + b)))), l = by.length && R() < 0.6 ? by : free, i = l[Math.floor(R() * l.length)]; free.splice(free.indexOf(i), 1); F._grow('h', tx(i), tz(i), p.id); out.fresh++; }
  }
  return out;
}
