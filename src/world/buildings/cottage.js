// The cottage from outside. Local origin is the middle of the first room (COTTAGE.x, COTTAGE.z); front looks +z.
// Every wing is a finished solid with its own roof, and roofs simply grow into each other, so any build order looks right.
import { C, HP, barrel, body, boards, bricks, chimney, deep, door, flowerbox, flowers, footing, gableBeams, h1, lantern, lite, mix, O, pot, sign, thatch, tiles, tileCone, timber, win } from './parts.js';
import { STONEC } from '../../gfx/kit.js';

const opts = (l) => l.map(([id, name, col]) => ({ id, name, col }));
export const WALLS = opts([['cream', 'Cream', '#fbeed3'], ['rose', 'Rose', '#f6cfc6'], ['butter', 'Butter', '#fbe09a'], ['mint', 'Mint', '#cfe6cc'], ['sky', 'Sky', '#c4def0'], ['lilac', 'Lilac', '#dccdec'], ['clay', 'Warm clay', '#e6a980'], ['white', 'Snow white', '#fffaf2']]);
export const ROOFS = opts([['thatch', 'Golden thatch', '#e3bd6c'], ['clay', 'Clay tiles', '#d9774f'], ['berry', 'Berry tiles', '#c4506a'], ['moss', 'Moss tiles', '#7f9e5a'], ['sky', 'Blue tiles', '#6b93bd'], ['plum', 'Plum tiles', '#87629c'], ['slate', 'Slate tiles', '#77808f'], ['sunny', 'Sunny tiles', '#eab04a']]);
export const DOORS = opts([['teal', 'Teal', '#4b9a94'], ['berry', 'Berry', '#d9486e'], ['leaf', 'Leaf', '#5fa55a'], ['sky', 'Sky', '#5f8fd0'], ['sunny', 'Sunny', '#f0b53c'], ['plum', 'Plum', '#87629c'], ['cocoa', 'Cocoa', '#7a4d38'], ['cream', 'Cream', '#f6e3bf']]);
const pick = (list, v) => { const e = list.find((q) => q.id === v); return e ? e.col : v || list[0].col; };

// Ground wings as [x0, x1, z0, z1] in local metres. All inside COTTAGE.reach.
export const WING = {
  core: [-3.5, 3.5, -3, 3], kitchen: [-7.05, -3.4, -1.6, 1.75], sunroom: [-7.05, -3.4, 1.75, 4.3], bedroom: [-7.05, -2.05, -4.85, -1.5], bathroom: [-1.95, 0.3, -4.85, -2.8],
  side: [3.2, 5.7, -4.75, -1.0], living: [2.2, 5.7, -1.1, 4.0], cellar: [-2.95, -1.45, 3, 4.15], tower: [0.4, 3.4, -4.85, -1.75],
};
/** Rectangles for the walk grid: {x,z,w,d} in world metres. */
export function footprint(has, cx, cz) {
  const out = []; for (const [id, [a, b, c, d]] of Object.entries(WING)) if (id === 'core' || has(id)) out.push({ x: cx + (a + b) / 2, z: cz + (c + d) / 2, w: b - a - 0.1, d: d - c - 0.1 }); return out;
}
/** has(slot) → bool. style {wall, roof, door}. glass: second Shape for see-through panes. */
export function cottage(k, glass, has, style = {}) {
  const wall = pick(WALLS, style.wall), roofCol = pick(ROOFS, style.roof), doorCol = pick(DOORS, style.door), straw = !style.roof || style.roof === 'thatch';
  const wing = straw ? C.clay : mix(roofCol, '#fff0d8', 0.06), beam = '#8d5f40', trim = '#d8ab74';
  const main = (o) => (straw ? thatch(k, o) : tiles(k, { ...o, color: roofCol })), small = (o) => tiles(k, { color: wing, ...o });
  const up = has('stairs'), W = up && has('west'), E = up && has('east'), A = up && has('attic'), T = up && has('tower');
  const eave = 2.45, rise = 2.45;
  // ---- the first room
  body(k, { x0: -3.5, x1: 3.5, z0: -3, z1: 3, h: eave, rise: W && E ? 0 : rise, color: wall }); footing(k, { x0: -3.5, x1: 3.5, z0: -3, z1: 3, skip: [[-0.85, 0.85]] });
  timber(k, { x0: -3.5, x1: 3.5, z: 3.02, h: eave, y: 0.1, posts: [-1.05, 1.05], braces: has('cellar') ? [] : [[-3.3, -2.95]], color: beam }); k.at({ ry: Math.PI }, () => timber(k, { x0: -3.5, x1: 3.5, z: 3.02, h: eave, y: 0.1, posts: [0], braces: [[-3.3, -2.5], [3.3, 2.5]], color: beam }));
  for (const s of [-1, 1]) { const covered = s < 0 ? has('kitchen') : has('living') || has('side'), high = s < 0 ? W : E; k.at({ ry: s * HP }, () => { if (!high) { gableBeams(k, { z: 3.52, w: 6, y: eave, rise: rise - 0.1, color: beam }); win(k, { x: 0.02, y: 3.15, z: 3.54, w: 0.62, h: 0.62, shape: 'round', frame: trim, sill: false, curtain: null }); } else k.box(6.1, 0.2, 0.15, { y: eave - 0.2, z: 3.5, color: beam }); if (!covered) win(k, { x: 0, y: 1.02, z: 3.5, w: 1.05, h: 1.1, frame: trim, shutters: doorCol, seed: 4 }); }); }
  win(k, { x: -2.25, y: 1.08, z: 3, w: 1.05, h: 1.08, frame: trim, box: true, seed: 2 }); if (!has('living')) { win(k, { x: 2.25, y: 1.08, z: 3, w: 1.05, h: 1.08, frame: trim, box: true, seed: 5 }); flowers(k, [[1.5, 3.4, 1], [2.1, 3.5, 1.2], [2.75, 3.4, 1.05], [3.25, 3.5, 0.9]], 3); }
  k.at({ ry: Math.PI }, () => { if (!has('bedroom')) win(k, { x: 2.4, y: 1.05, z: 3, w: 0.95, h: 1.05, frame: trim, seed: 7 }); if (!T) win(k, { x: -1.9, y: 1.05, z: 3, w: 0.95, h: 1.05, frame: trim, box: true, seed: 8 }); if (!has('bathroom')) barrel(k, 0.9, 3.4, { water: '#7cc4e0' }); });
  bricks(k, 2.95, 0.62, 3.0, 5, 0, 2); bricks(k, -1.45, 1.75, 3.0, 4, 0, 5); if (!has('kitchen')) bricks(k, -3.5, 0.6, -1.9, 6, -HP, 3); if (!has('side')) bricks(k, 3.5, 0.7, -2, 5, HP, 6);
  if (!has('cellar')) flowers(k, [[-1.55, 3.42, 1], [-2.15, 3.5, 1.15], [-2.8, 3.42, 1.05], [-3.3, 3.5, 0.9]], 6);
  if (!(W && E)) main({ x0: W ? 0 : -3.5, x1: E ? 0 : 3.5, z0: -3, z1: 3, eave, rise, g0: W ? 0 : 0.42, g1: E ? 0 : 0.42, seed: 2 });
  // ---- front door, step, porch and lamp
  door(k, { z: 3.02, w: 1.2, h: 2.05, color: doorCol, frame: beam, step: false }); k.box(2.1, 0.1, 1.05, { z: 3.62, color: C.stone, round: 0.05 }); k.box(1.5, 0.05, 0.62, { z: 3.6, y: 0.09, color: '#c98a5a', round: 0.02 }); for (let i = 0; i < 5; i++) k.box(0.05, 0.012, 0.6, { x: -0.6 + i * 0.3, z: 3.6, y: 0.14, color: C.felt, round: 0 });
  for (const s of [-1, 1]) { k.beam([s * 0.98, 0.05, 4.02], [s * 0.98, 2.2, 4.02], 0.14, { color: beam }); k.beam([s * 0.98, 1.75, 4.02], [s * 0.6, 2.2, 4.02], 0.09, { color: beam }); k.beam([s * 0.98, 2.2, 3], [s * 0.98, 2.2, 4.15], 0.12, { color: beam }); }
  k.at({ z: 3.6, ry: -HP }, () => tiles(k, { x0: -0.6, x1: 0.5, z0: -0.95, z1: 0.95, eave: 2.18, rise: 0.72, over: 0.22, gover: 0.12, g0: 0, color: wing, w: 0.42, pitch: 0.34, sag: 0.03, th: 0.055, seed: 5 }));
  k.plate([[-0.85, 0], [0.85, 0], [0, 0.62]], 0.06, { y: 2.24, z: 4.06, color: wall }); k.plate(O.heart(0.34), 0.05, { y: 2.3, z: 4.11, color: C.berry }); lantern(k, { x: -0.98, y: 1.5, z: 4.18, s: 1.05 }); k.beam([-0.98, 2.03, 4.05], [-0.98, 2.03, 4.24], 0.05, { color: C.iron });
  pot(k, 1.42, 3.95, { r: 0.24, seed: 3 }); if (!has('cellar')) pot(k, -1.42, 3.95, { r: 0.24, seed: 5, plant: 'cone' }); roses(k, 1.02, 4.0);
  // ---- chimney: always on the west side, longer when the roof goes up
  chimney(k, { x: -2.35, y: W ? 5.9 : 3.6, z: -0.75, h: W ? 2.35 : 2.2, w: 0.72, seed: 3, pots: 2, lean: 0.045 });
  // ---- upstairs
  if (up) {
    const y = 2.4, e2 = 4.85, r2 = 2.0;
    for (const [on, s] of [[W, -1], [E, 1]]) if (on) {
      const x0 = s < 0 ? -3.65 : 0, x1 = s < 0 ? 0 : 3.65; body(k, { x0, x1, z0: -3.15, z1: 3.15, y, h: e2 - y, rise: r2, color: lite(wall, 0.3), shade: 0.06 }); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) k.box(0.16, 0.16, 0.26, { x: s * (0.45 + i * 0.75), y: y - 0.06, z: q * 3.16, color: beam });
      timber(k, { x0: s < 0 ? -3.65 : 1.5, x1: s < 0 ? -1.5 : 3.65, z: 3.17, h: e2 - y, y, braces: s < 0 ? [[-3.45, -2.95]] : [[3.45, 2.95]], color: beam }); k.at({ ry: Math.PI }, () => timber(k, { x0: s > 0 ? -3.65 : 0, x1: s > 0 ? 0 : 3.65, z: 3.17, h: e2 - y, y, braces: [[s * -3.4, s * -2.7]], color: beam }));
      win(k, { x: s * 2.28, y: 3.32, z: 3.15, w: 0.92, h: 1.02, frame: trim, box: s < 0 || !has('living'), shutters: s < 0 ? doorCol : null, seed: 11 + s, curtain: s < 0 ? '#f7c9d4' : '#cfe6f2' }); k.at({ ry: Math.PI }, () => { if (s < 0 || !T) win(k, { x: s * -1.9, y: 3.35, z: 3.15, w: 0.9, h: 1, frame: trim, seed: 14 + s }); });
      k.at({ ry: s * HP }, () => { gableBeams(k, { z: 3.67, w: 6.3, y: e2, rise: r2 - 0.1, color: beam }); win(k, { y: 3.3, z: 3.65, w: 0.95, h: 1.05, frame: trim, shutters: doorCol, seed: 17 }); });
      if (A) dormer(k, { x: s * 2.5, y: 5.62, z: 2.35, w: 0.95, wall: lite(wall, 0.3), trim, roof: wing });
    }
    if (W || E) main({ x0: W ? -3.65 : 0, x1: E ? 3.65 : 0, z0: -3.15, z1: 3.15, eave: e2, rise: r2, g0: W ? 0.42 : 0, g1: E ? 0.42 : 0, seed: 7 });
    // the landing: a tall gabled bay in the middle, taller again with an attic
    const h = A ? 5.75 : 4.95, r = A ? 2.95 : 2.35, w = 1.65, zf = 3.32, light = lite(wall, 0.45);
    k.at({ ry: -HP }, () => { body(k, { x0: -zf, x1: zf, z0: -w, z1: w, y: 2.3, h: h - 2.3, rise: r, color: light, shade: 0.05 }); main({ x0: -zf, x1: zf, z0: -w, z1: w, eave: h, rise: r, over: 0.36, gover: 0.36, th: 0.36, seed: 9, w: 0.5, pitch: 0.42 }); });
    for (const f of [0, Math.PI]) k.at({ ry: f }, () => {
      const z = zf + 0.02; timber(k, { x0: -w, x1: w, z, y: 2.3, h: h - 2.3, color: beam }); gableBeams(k, { z, w: w * 2, y: h, rise: r, color: beam, king: false }); for (let i = 0; i < 4; i++) k.box(0.16, 0.16, 0.24, { x: -1.2 + i * 0.8, y: 2.2, z: 3.3, color: beam }); if (f && (T || has('bathroom'))) return;
      win(k, { y: 3.25, z: zf, w: 1.15, h: 1.2, frame: trim, box: !f, bars: 2, seed: 21, curtain: '#fbe3a8' }); if (!A) { win(k, { y: 5.05, z: zf, w: 0.6, h: 0.6, shape: 'round', frame: trim, sill: false, curtain: null }); return; }
      k.box(w * 2, 0.17, 0.14, { y: 4.85, z, color: beam }); win(k, { y: 5.55, z: zf, w: 0.98, h: 0.98, shape: 'round', frame: trim, sill: false, curtain: null }); if (!f) { k.beam([0, 7.35, zf - 0.1], [0, 7.42, zf + 0.75], 0.13, { color: beam }); k.torus(0.1, 0.03, { y: 7.2, z: zf + 0.62, color: C.iron, seg: 9, rad: 4 }); }
    });
  }
  // ---- wings
  if (has('kitchen')) {
    const [x0, x1, z0, z1] = WING.kitchen, zc = (z0 + z1) / 2; body(k, { x0, x1: x1 + 0.4, z0, z1, h: 2.1, rise: 1.55, color: mix(wall, '#f3b98f', 0.35) }); footing(k, { x0, x1, z0, z1, h: 0.62, sides: 'flb', color: '#d99a7c' });
    small({ x0, x1: x1 + 0.3, z0, z1, eave: 2.1, rise: 1.55, over: 0.32, gover: 0.3, g1: 0, seed: 12 }); if (!has('sunroom')) { win(k, { x: -5.9, y: 1.0, z: z1, w: 1.2, h: 0.95, shape: 'soft', frame: trim, bars: 2, box: true, seed: 31, curtain: '#f6b4a4' }); door(k, { x: -4.3, z: z1, w: 0.85, h: 1.78, color: lite(doorCol, 0.2), frame: beam, glass: 'round' }); }
    k.at({ x: x0, z: zc, ry: -HP }, () => { gableBeams(k, { z: 0.02, w: z1 - z0, y: 2.1, rise: 1.5, color: beam, king: false }); win(k, { x: 0.95, y: 1.05, z: 0, w: 0.75, h: 0.85, frame: trim, seed: 33 }); });
    k.box(0.5, 2.3, 1.05, { x: x0 - 0.1, z: zc - 0.35, color: C.brick, round: 0.08 }); k.box(0.42, 1.2, 0.8, { x: x0 - 0.08, y: 2.2, z: zc - 0.35, color: mix(C.brick, '#a65a48', 0.3), round: 0.08 }); chimney(k, { x: x0 - 0.06, y: 3.3, z: zc - 0.35, h: 1.35, w: 0.6, seed: 8, lean: -0.05 }); k.box(0.05, 0.8, 0.5, { x: x0 - 0.37, y: 0.35, z: zc - 0.35, color: C.iron, round: 0.02 });
  }
  if (has('bedroom')) {
    const [x0, x1, z0, z1] = WING.bedroom, zc = (z0 + z1) / 2, xm = (x0 + x1) / 2, col = mix(wall, '#c7a9d8', 0.28); body(k, { x0, x1, z0, z1, h: 2.2, rise: 1.7, color: col }); footing(k, { x0, x1, z0, z1, sides: 'lb' }); small({ x0, x1, z0, z1, eave: 2.2, rise: 1.7, over: 0.3, gover: 0.32, g1: 0.1, seed: 14, color: straw ? '#c9694a' : wing });
    k.at({ x: x0, z: zc, ry: -HP }, () => { gableBeams(k, { z: 0.02, w: z1 - z0, y: 2.2, rise: 1.6, color: beam }); win(k, { y: 1, z: 0, w: 1.1, h: 1.1, frame: trim, shutters: doorCol, box: true, seed: 35, curtain: '#f7c9d4' }); });
    k.at({ x: xm, z: z0, ry: Math.PI }, () => { timber(k, { x0: x0 - xm, x1: x1 - xm, z: 0.02, y: 0.1, h: 2.1, posts: [0], color: beam }); for (const s of [-1, 1]) win(k, { x: s * 1.25, y: 1, z: 0, w: 0.95, h: 1, frame: trim, seed: 37 + s, curtain: '#f7c9d4' }); }); if (!has('kitchen')) win(k, { x: -5.3, y: 1, z: z1, w: 1, h: 1, frame: trim, box: true, seed: 39, curtain: '#f7c9d4' });
  }
  if (has('bathroom')) {
    const [x0, x1, z0, z1] = WING.bathroom, xc = (x0 + x1) / 2, w = x1 - x0; k.at({ x: xc, ry: -HP }, () => { body(k, { x0: z0, x1: z1 + 0.4, z0: -w / 2, z1: w / 2, h: 2.0, rise: 1.0, color: '#a9d3dc' }); small({ x0: z0, x1: z1, z0: -w / 2, z1: w / 2, eave: 2.0, rise: 1.0, over: 0.24, gover: 0.26, g1: 0, seed: 16, w: 0.5, pitch: 0.42, color: straw ? '#5f93a8' : wing }); });
    footing(k, { x0, x1, z0, z1, sides: 'lrb' }); k.at({ x: xc, z: z0, ry: Math.PI }, () => { win(k, { y: 1.0, z: 0, w: 0.95, h: 0.95, shape: 'round', frame: '#fff6e6', curtain: null, bars: 1, sill: false }); gableBeams(k, { z: 0.02, w, y: 2.0, rise: 0.95, color: '#fff6e6', king: false }); });
    k.cyl(0.09, 0.09, 1.7, { x: xc - 0.55, y: 2.1, z: z0 + 0.7, seg: 7, color: '#c98046' }); k.cone(0.2, 0.16, { x: xc - 0.55, y: 3.84, z: z0 + 0.7, seg: 8, color: '#c98046' });
  }
  if (has('side')) {
    const [x0, x1, z0, z1] = WING.side, zc = (z0 + z1) / 2; body(k, { x0: x0 - 0.6, x1, z0, z1, h: 2.25, rise: 1.7, color: '#d5cabb' }); for (let i = 0; i < 16; i++) { const u = h1(i, 4), v = 0.45 + h1(i, 8) * 1.6; if (i % 2) k.box(0.42 + u * 0.2, 0.24, 0.07, { x: x0 + 0.5 + u * (x1 - x0 - 0.9), y: v, z: z0 - 0.01, color: C.stoneM, jit: 0.1, round: 0.03 }); else k.box(0.07, 0.24, 0.42 + u * 0.2, { x: x1 + 0.01, y: v, z: z0 + 0.4 + u * (z1 - z0 - 0.8), color: C.stoneM, jit: 0.1, round: 0.03 }); }
    footing(k, { x0, x1, z0, z1, h: 0.5, sides: 'frb', color: STONEC.mid }); small({ x0: x0 - 0.6, x1, z0, z1, eave: 2.25, rise: 1.7, over: 0.3, gover: 0.28, g0: 0, seed: 18, color: straw ? '#7f8f6a' : wing });
    k.at({ x: x1, z: zc, ry: HP }, () => { win(k, { y: 0.85, z: 0, w: 1.35, h: 1.6, frame: trim, bars: 2, seed: 41, curtain: '#cfe0b8' }); gableBeams(k, { z: 0.02, w: z1 - z0, y: 2.25, rise: 1.6, color: beam, king: false }); }); k.at({ x: (x0 + x1) / 2 + 0.3, z: z0, ry: Math.PI }, () => win(k, { y: 1, z: 0, w: 0.95, h: 1, frame: trim, seed: 43 }));
  }
  if (has('living')) {
    const [x0, x1, z0, z1] = WING.living, xc = (x0 + x1) / 2, w = x1 - x0; k.at({ x: xc, ry: -HP }, () => { body(k, { x0: z0, x1: z1, z0: -w / 2, z1: w / 2, h: 2.3, rise: 1.85, color: lite(wall, 0.2) }); main({ x0: z0, x1: z1, z0: -w / 2, z1: w / 2, eave: 2.3, rise: 1.85, over: 0.34, gover: 0.32, th: 0.36, seed: 19, w: 0.52, pitch: 0.44 }); });
    footing(k, { x0, x1, z0, z1, sides: 'flr' }); timber(k, { x0, x1, z: z1 + 0.02, y: 0.1, h: 2.2, color: beam }); gableBeams(k, { x: xc, z: z1 + 0.02, w, y: 2.3, rise: 1.8, color: beam }); bay(k, { x: xc, z: z1, trim, roof: wing, wall: lite(wall, 0.2) });
    k.at({ x: x1, z: (z0 + z1) / 2, ry: HP }, () => { for (const s of [-1, 1]) win(k, { x: s * 1.2, y: 1, z: 0, w: 0.95, h: 1.05, frame: trim, box: true, seed: 45 + s, curtain: '#fbe3a8' }); }); if (!has('side')) k.at({ x: 4.6, z: z0, ry: Math.PI }, () => win(k, { y: 1, z: 0, w: 0.95, h: 1, frame: trim, seed: 47 }));
  }
  if (has('sunroom')) sunroom(k, glass, trim);
  if (has('cellar')) {
    const [x0, x1, z0, z1] = WING.cellar, xc = (x0 + x1) / 2, w = x1 - x0; for (const s of [-1, 1]) k.at({ x: xc + s * (w / 2 - 0.08), z: z0, ry: HP }, () => k.plate([[0, 0], [-(z1 - z0), 0], [-(z1 - z0), 0.22], [0, 0.82]], 0.2, { color: C.stone, bevel: 0.03 })); k.box(w, 0.22, 0.14, { x: xc, z: z1, color: C.stone });
    const a = Math.atan2(0.6, z1 - z0), L = Math.hypot(0.6, z1 - z0); k.at({ x: xc, y: 0.8, z: z0 + 0.03, rx: a }, () => { for (const s of [-1, 1]) { k.box(w * 0.42, 0.08, L * 0.94, { x: s * w * 0.215, z: L / 2, color: deep(doorCol, 0.12), round: 0.03 }); for (const q of [0.25, 0.72]) k.box(w * 0.34, 0.03, 0.09, { x: s * w * 0.24, y: 0.08, z: L * q, color: C.iron, round: 0.01 }); k.torus(0.08, 0.02, { x: s * 0.13, y: 0.1, z: L * 0.55, rx: HP, color: C.brass, seg: 9, rad: 4 }); } });
    lantern(k, { x: x0 - 0.18, z: z1 - 0.05, s: 0.9 });
  }
  if (T) tower(k, { trim, beam, wall, roof: straw ? '#c9694a' : roofCol });
  k.wobble(0.045, 1.3); glass.wobble(0.045, 1.3);
}
/** Climbing roses up a porch post. */
function roses(k, x, z) { for (let i = 0; i < 13; i++) { const t = i / 12, a = h1(i, 2), y = 0.12 + t * 2.1; k.puff(0.15 + a * 0.05, { x: x + 0.06 + (a - 0.5) * 0.18, y, z: z + (h1(i, 5) - 0.5) * 0.16, color: mix(C.leaf, C.leafD, a) }); if (i % 2) k.puff(0.075, { x: x + 0.1 + (a - 0.5) * 0.3, y: y + 0.05, z: z + 0.17, color: i % 4 === 1 ? '#f79ac0' : '#ff7d92' }); } }
function dormer(k, { x, y, z, w, wall, trim, roof }) { k.at({ x, z: z - 0.75, ry: -HP }, () => { body(k, { x0: -0.7, x1: 0.72, z0: -w / 2 - 0.12, z1: w / 2 + 0.12, y: y - 0.75, h: 1.2, rise: 0.55, color: wall, shade: 0 }); tiles(k, { x0: -0.9, x1: 0.72, z0: -w / 2 - 0.12, z1: w / 2 + 0.12, eave: y + 0.45, rise: 0.55, over: 0.18, gover: 0.16, g0: 0, color: roof, w: 0.38, pitch: 0.32, sag: 0.02, th: 0.05 }); }); win(k, { x, y: y - 0.35, z: z - 0.02, w: w * 0.72, h: 0.78, frame: trim, seed: 51 }); }
function bay(k, { x, z, trim, roof, wall }) {
  const w = 1.9, d = 0.42, pts = [[-w / 2, 0], [-w / 2 + 0.3, d], [w / 2 - 0.3, d], [w / 2, 0]]; k.at({ x, z: z - 0.01 }, () => {
    k.at({ rx: HP }, () => { k.plate(pts, 0.75, { z: -0.375, color: wall, bevel: 0.02, sharp: true, shade: 0 }); for (const [zz, t] of [[-0.78, 0.1], [-2.0, 0.12]]) k.plate(pts.map(([a, b]) => [a * 1.05, b * 1.12]), t, { z: zz, color: trim }); });
    for (let i = 0; i < 3; i++) { const [a, b] = pts[i], [c, e] = pts[i + 1], L = Math.hypot(c - a, e - b); k.at({ x: (a + c) / 2, z: (b + e) / 2, ry: -Math.atan2(e - b, c - a) }, () => { const n = i === 1 ? 3 : 1; k.box(L, 1.16, 0.04, { y: 0.82, z: -0.05, color: C.paneD, top: '#cdeaf4', glow: 1, round: 0, shade: 0 }); for (let j = 0; j <= n; j++) k.box(0.08, 1.16, 0.09, { x: -L / 2 + (L * j) / n, y: 0.82, color: trim, round: 0 }); k.box(L, 0.06, 0.07, { y: 1.48, color: trim, round: 0 }); if (i === 1) for (const s of [-1, 1]) k.plate([[s * 0.62, 0.04], [s * 0.42, 0.04], [s * 0.3, 0.6], [s * 0.05, 1.1], [s * 0.62, 1.12]], 0.02, { y: 0.84, z: -0.02, color: '#f6b4a4', glow: 0.6, bevel: 0 }); }); }
    k.at({ y: 2.05 }, () => { const P = [], K = []; for (let r = 0; r <= 3; r++) { const t = r / 3; P.push([[-w / 2 - 0.1, 0], [-w / 2 + 0.26, d + 0.14], [w / 2 - 0.26, d + 0.14], [w / 2 + 0.1, 0]].map(([a, b]) => [a * (1 - t * 0.35), t * 0.42, b * (1 - t * 0.95)])); K.push([0, 1, 2, 3].map(() => mix(roof, r % 2 ? '#6a3428' : '#fff0d0', 0.12))); } k.grid(P, K); });
    flowerbox(k, { y: 0.5, z: d + 0.17, w: 1.35, seed: 9 });
  });
}
function sunroom(k, g, trim) {
  const [x0, x1, z0, z1] = WING.sunroom, w = x1 - x0, d = z1 - z0, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, white = '#fff3dc', hb = 2.62, hf = 1.98; footing(k, { x0: x0 + 0.05, x1: x1 - 0.05, z0, z1: z1 - 0.05, h: 0.5, sides: 'flr', color: '#d99a7c' }); k.box(w - 0.1, 0.1, d, { x: xc, z: zc, color: '#e7d3ae' });
  k.box(w, hb + 0.05, 0.12, { x: xc, z: z0 + 0.03, color: lite(trim, 0.4), round: 0.02 }); boards(k, { x0, x1, y0: 0.4, y1: hb, z: z0 + 0.1, color: lite(trim, 0.45), w: 0.4, th: 0.03 });
  const n = 5; for (let i = 0; i <= n; i++) { const x = x0 + 0.06 + ((w - 0.12) * i) / n; k.box(0.1, hf - 0.4, 0.1, { x, y: 0.42, z: z1 - 0.06, color: white, round: 0.02 }); k.beam([x, hf, z1 - 0.02], [x, hb, z0 + 0.1], 0.08, { color: white, round: 0 }); }
  k.box(w + 0.14, 0.13, 0.16, { x: xc, y: hf - 0.03, z: z1 - 0.04, color: white }); k.box(w, 0.06, 0.07, { x: xc, y: 1.3, z: z1 - 0.06, color: white, round: 0 }); k.box(w + 0.1, 0.14, 0.14, { x: xc, y: hb, z: z0 + 0.1, color: white }); k.beam([x0, 2.32, zc], [x1, 2.32, zc], 0.05, { color: white, round: 0 });
  for (const s of [-1, 1]) { const x = s < 0 ? x0 + 0.05 : x1 - 0.05; for (let i = 1; i < 3; i++) { const z = z0 + (d * i) / 3; k.box(0.08, hb - (hb - hf) * (i / 3) - 0.42, 0.08, { x, y: 0.42, z, color: white, round: 0.015 }); } k.box(0.07, 0.06, d, { x, y: 1.3, z: zc, color: white, round: 0 }); g.plate([[-d / 2, 0], [d / 2, 0], [d / 2, hf - 0.45], [-d / 2, hb - 0.45]].map(([a, b]) => [s < 0 ? a : -a, b]), 0.02, { x, y: 0.45, z: zc, ry: s < 0 ? -HP : HP, color: '#cfeefa', bevel: 0 }); }
  g.box(w - 0.1, hf - 0.42, 0.02, { x: xc, y: 0.45, z: z1 - 0.06, color: '#cfeefa', round: 0 }); g.beam([xc, hf + 0.02, z1], [xc, hb + 0.03, z0 + 0.1], w - 0.05, { deep: 0.015, color: '#dff4fb', round: 0 });
  // inside: plants and a wicker chair, warm at night
  k.box(w - 0.4, 0.5, 0.4, { x: xc, y: 0.1, z: z0 + 0.36, color: C.wood }); for (let i = 0; i < 5; i++) pot(k, x0 + 0.5 + i * 0.68, z0 + 0.36, { y: 0.6, r: 0.13, seed: i + 2, plant: ['flowers', 'bush', 'sprout', 'flowers', 'cone'][i] }); pot(k, x0 + 0.5, z1 - 0.55, { y: 0.1, r: 0.24, plant: 'bush' }); pot(k, x1 - 0.5, z1 - 0.5, { y: 0.1, r: 0.2, plant: 'cone' });
  k.lathe([[0.42, 0.1], [0.4, 0.45], [0.46, 0.5], [0.3, 0.52], [0.001, 0.48]], { x: xc, z: z1 - 0.95, color: '#d9ab74', seg: 10 }); k.puff(0.33, { x: xc, y: 0.58, z: z1 - 0.95, s: [1, 0.35, 1], color: '#f79ac0' }); k.puff(0.16, { x: xc, y: 1.75, z: zc, d: 1, color: '#ffe2a0', glow: 1 }); k.beam([xc, 1.85, zc], [xc, 2.32, zc], 0.03, { color: C.iron, round: 0 });
}
function tower(k, { trim, beam, wall, roof }) {
  const [x0, x1, z0, z1] = WING.tower, x = (x0 + x1) / 2, z = (z0 + z1) / 2, r = 1.55, on = (a, rad, fn) => k.at({ x: x + Math.sin(a) * rad, z: z + Math.cos(a) * rad, ry: a }, fn);
  k.lathe([[r * 1.08, 0], [r * 1.02, 0.6], [r * 0.97, 3.5], [r * 0.95, 7.2], [r * 1.14, 7.75], [r * 1.14, 9.45], [0.001, 9.45]], { x, z, seg: 18, color: mix(wall, C.stone, 0.45), top: lite(wall, 0.25) }); for (let i = 0; i < 34; i++) { const a = h1(i, 1) * 6.28, y = 0.2 + Math.pow(h1(i, 2), 0.8) * 6.6; on(a, r * 0.985 - y * 0.008, () => k.box(0.38 + h1(i, 3) * 0.2, 0.24, 0.08, { y, color: C.stoneM, jit: 0.12, round: 0.035 })); }
  for (const [y, R] of [[7.15, r * 1.02], [7.72, r * 1.19], [9.3, r * 1.2]]) k.cyl(R, R, 0.16, { x, y, z, seg: 18, color: beam }); for (let i = 0; i < 12; i++) on((i / 12) * 6.28, r * 1.08, () => k.box(0.15, 0.5, 0.26, { y: 7.25, color: beam, round: 0.04 }));
  for (let i = 0; i < 6; i++) on((i / 6) * 6.2832 + 0.26, r * 1.12, () => win(k, { y: 8.05, z: 0, w: 0.82, h: 1.05, frame: trim, seed: i, curtain: i % 2 ? '#cfe6f2' : null, sill: false })); for (const [a, y] of [[0.5, 5.6], [2.2, 4.4], [3.6, 3.1], [5.2, 5.0], [1.4, 2.4]]) on(a, r * 0.95, () => win(k, { y, z: 0, w: 0.5, h: 0.85, frame: trim, curtain: null, bars: 1 }));
  on(0.78, r * 1.12, () => { k.beam([0, 8.5, -0.1], [0, 9.0, 1.05], 0.13, { cyl: 1, color: C.brass }); k.beam([0, 8.95, 0.92], [0, 9.09, 1.24], 0.17, { cyl: 1, color: '#c98a35' }); });
  k.at({ x, y: 9.4, z }, () => tileCone(k, { prof: (t) => [2.25 * Math.pow(1 - t, 1.12) + 0.02, t * 3.1 - 0.2 * Math.sin(t * 3.1)], color: roof, w: 0.5, pitch: 0.42, seed: 5 })); k.beam([x, 12.35, z], [x + 0.04, 13.6, z], 0.06, { color: C.iron }); k.puff(0.13, { x, y: 12.55, z, d: 1, color: C.brass }); k.plate([[0, 0], [0.85, 0.2], [0, 0.42]], 0.025, { x: x + 0.05, y: 13.1, z, color: C.berry });
}

// ---------- building works
const JOB = { kitchen: [-6.9, -3.6, -1.4, 1.9, 2.3], sunroom: [-6.9, -3.6, 2, 4.2, 2.2], bedroom: [-6.9, -2.6, -4.7, -2.2, 2.3], bathroom: [-1.8, 0.4, -4.8, -3.2, 2.1], side: [3.7, 5.7, -4.6, -1.2, 2.3], living: [2.4, 5.7, 1.2, 4.0, 2.4], cellar: [-3.0, -1.4, 3.1, 4.2, 1.1], tower: [0.4, 3.5, -4.85, -3.1, 4.4], stairs: [-1.7, 1.7, 3.3, 4.25, 4.6], west: [-3.6, -1.5, 3.3, 4.25, 4.4], east: [1.5, 3.7, 3.3, 4.25, 4.4], attic: [-1.7, 1.7, 3.3, 4.25, 5.6] };
/** Scaffolding, planks and a sign where a slot is being built. Returns shapes for the walk grid (local). */
export function works(k, slot, has) {
  let [x0, x1, z0, z1, h] = JOB[slot]; if (slot === 'east' && has('living')) { z0 = 4.1; z1 = 4.4; } scaffold(k, x0, x1, z0, z1, h); const X = x0 > 1 || slot === 'tower' ? 3.6 : x1 < -2 ? -4.6 : 2.2, Z = 5.0;
  siteSign(k, X, Z); planks(k, X + 1.15, Z, 5); const out = [{ x: X, z: Z, r: 0.2 }, { x: X + 1.15, z: Z, w: 1.3, d: 0.6 }]; if (['stairs', 'west', 'east', 'attic'].includes(slot)) for (const x of [x0, x1]) out.push({ x, z: z1, r: 0.15 }); else out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 }); return out;
}
export function scaffold(k, x0, x1, z0, z1, h) {
  const pole = '#e0b878', w = x1 - x0; for (const x of [x0, x1]) for (const z of [z0, z1]) { k.beam([x, 0, z], [x + 0.03, h + 0.75, z], 0.055, { color: pole, cyl: 1, rt: 0.045, seg: 6 }); k.puff(0.1, { x: x + 0.03, y: h + 0.78, z, color: C.berry }); }
  const lv = []; for (let y = Math.min(h, 1.9); y <= h + 0.01; y += 1.85) lv.push(y); if (lv[lv.length - 1] < h - 0.7) lv.push(h); for (const y of lv) { for (const z of [z0, z1]) k.beam([x0 - 0.15, y - 0.08, z], [x1 + 0.15, y - 0.08, z], 0.08, { color: pole }); const n = Math.max(2, Math.round((z1 - z0 + 0.3) / 0.36)); for (let i = 0; i < Math.min(n, 6); i++) k.box(w + 0.4, 0.05, 0.31, { x: (x0 + x1) / 2 + (h1(i, y) - 0.5) * 0.15, y, z: z0 - 0.12 + (i + 0.5) * ((z1 - z0 + 0.24) / n), color: C.woodL, jit: 0.1, round: 0.015 }); }
  k.beam([x0, 0.15, z1], [x1, Math.min(h, 1.8), z1], 0.06, { color: pole }); k.beam([x0, 0.15, z0], [x0, Math.min(h, 1.8), z1], 0.06, { color: pole }); const lx = x1 - 0.35, lh = lv[lv.length - 1] + 0.5; for (const s of [-1, 1]) k.beam([lx + s * 0.2, 0, z1 + 0.42], [lx + s * 0.2, lh, z1 + 0.1], 0.06, { color: C.woodD }); for (let y = 0.3; y < lh; y += 0.32) k.beam([lx - 0.2, y, z1 + 0.42 - (0.32 * y) / lh], [lx + 0.2, y, z1 + 0.42 - (0.32 * y) / lh], 0.045, { color: C.woodL, round: 0 });
  k.lathe([[0.001, 0], [0.13, 0], [0.17, 0.28], [0.15, 0.28], [0.001, 0.22]], { x: x0 + 0.4, y: lv[0] + 0.05, z: z1 - 0.1, color: '#6f9be8', seg: 9 }); k.plate(O.rect(w * 0.6, 0.75), 0.02, { x: (x0 + x1) / 2 - 0.1, y: lv[0] - 0.85, z: z1 + 0.06, color: '#f6d9a0', bevel: 0 });
}
export function siteSign(k, x, z, ry = 0) { k.at({ x, z, ry }, () => { k.beam([0, 0, 0], [0.02, 1.2, 0], 0.1, { color: C.woodD }); sign(k, 'soon', { y: 0.78, z: 0.09, w: 1.25, h: 0.35, rz: -0.05 }); k.at({ x: 0.02, y: 1.2, rz: 0.5 }, () => { k.beam([0, 0, 0], [0, 0.55, 0], 0.07, { color: C.woodL }); k.box(0.36, 0.17, 0.17, { y: 0.48, color: '#8d8a94', round: 0.04 }); }); }); }
export function planks(k, x, z, n = 6, ry = 0) { k.at({ x, z, ry }, () => { for (let i = 0; i < n; i++) k.box(1.3, 0.09, 0.24, { x: (h1(i, 2) - 0.5) * 0.18, y: Math.floor(i / 2) * 0.1, z: ((i % 2) - 0.5) * 0.27, color: C.woodL, jit: 0.1, ry: (h1(i, 5) - 0.5) * 0.08, round: 0.02 }); }); }
