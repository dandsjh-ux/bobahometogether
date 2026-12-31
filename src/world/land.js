// The valley out of doors: ground, water, sky and light, weather, trees and flowers, Whispering Wood and Shell Cove.
import * as THREE from 'three';
import { U } from '../gfx/kit.js';
import { clamp, lerp, smooth, hash01, rng } from '../core/util.js';
import { HOME, zoneAt } from './layout.js';
import { pondDist, brookDist, height, WATER } from './ground.js';
import { L, makeDabs, makeStones, makeLeaves, makeSprites } from './land/shared.js';
import { planTrees, planHedges, planPlants, pathDist, sandAt } from './land/plan.js';
import { bakeMaps, makeGround, setSeason, Grass } from './land/terrain.js';
import { Flock } from './land/flock.js';
import { leafMat, makeTree, makeHedge, makeBush, small, LEAFCOL } from './land/flora.js';
import { Water, ICE_HOLE, BROOK_HOLE } from './land/water.js';
import { Sky } from './land/sky.js';
import { Weather } from './land/weather.js';
import { Life } from './land/life.js';
import { Places, STONES } from './land/places.js';

const TREES = ['oak', 'maple', 'birch', 'blossom', 'willow', 'pine'], c1 = new THREE.Color(), c2 = new THREE.Color();
/** Flower colours by season. A null means nothing grows then. */
const BLOOM = { daisy: [['#fff6f2', '#ffd3e0', '#ffe98a'], ['#ff9a6b', '#fff3d6', '#8fb4ff'], ['#e8a13c', '#b26fc0', '#f3d98a'], null], cup: [['#ff8fa9', '#ffd65c', '#f7b7c8'], ['#ff7a4f', '#ff5f5a', '#ffb93c'], ['#d9653a', '#c98a2e', '#b5482f'], null], bell: [['#7d8cf0', '#9a86ee', '#6f9cf2'], ['#c58fe8', '#8fa6f5', '#f2a3cf'], ['#a87fc0', '#c49ad0', '#8d86c9'], ['#ffffff', '#eef4ff', '#f7fbff']] };

/** On the brook, from bank to bank? */
const onBrook = (x, z, w = 1.55) => x < -40 && z > -0.5 && z < 64.5 && brookDist(x, z) < w, onStones = (x, z) => Math.abs(z - STONES.z) < 0.8;

export default {
  id: 'land',
  init(G) {
    G.land = this; this.G = G; const out = G.world.out;
    const sky = (this.sky = new Sky(G)); G.light = { sun: sky.sun, hemi: sky.hemi, setIndoor: (on) => { this._indoor = !!on; this._loc = G.world.loc; } };
    L.tDab.value = makeDabs(); L.tStone.value = makeStones(); const leaf = (this.leaf = makeLeaves()), spr = makeSprites();
    const trees = (this.trees = planTrees()), hedges = planHedges(), plants = planPlants(trees); this.hedges = hedges.list;
    bakeMaps(trees, hedges.list, G.quality.name === 'light'); this.ground = makeGround(); out.add(this.ground); this.grass = new Grass();
    // --- everything that grows, in as few draw calls as possible
    const flock = (this.flock = new Flock(out)), bark = leafMat('tree', leaf, { keepTrunk: 1 }), birch = leafMat('birch', leaf, { keepTrunk: 1, birch: 1 }), wil = leafMat('willow', leaf, { keepTrunk: 1, strand: 1 }), hed = leafMat('hedge', leaf, { peek: 1, sway: 'float bend=h*h*.004;' }), low = leafMat('low', leaf, { part: 1, peek: 1, sway: 'float bend=h*h*.14+h*.012;' }), still = leafMat('still', leaf, { sway: 'float bend=0.;', snowLo: '.35', snowHi: '.7' });
    for (const id of TREES) { const t = makeTree(id), m = id === 'birch' ? birch : id === 'willow' ? wil : bark; flock.kind(id, { geo: t.geo, far: t.far, mat: m.mat, depth: m.depth, items: trees.filter((q) => q.id === id), near: 29, r: t.r, h: t.h, cast: true, fade: true, max: 150 }); }
    const of = (...ids) => plants.filter((p) => ids.includes(p.id)); const mesh = (id, geo, items, m, o) => flock.kind(id, { geo, mat: m.mat, depth: m.depth, items, ...o });
    flock.kind('hedge', { geo: makeHedge(true), far: makeHedge(false), mat: hed.mat, depth: hed.depth, items: hedges.list, near: 24, r: 1.35, h: 0.6, cast: true, max: 110 });
    flock.kind('bush', { geo: makeBush(true), far: makeBush(false), mat: hed.mat, depth: hed.depth, items: of('bush'), near: 22, r: 1, h: 0.4, cast: true, max: 90 });
    const fl = of('flower'), r = rng('petals'); for (const p of fl) { const wood = p.c === 'wood'; p.kind = wood ? (r() < 0.82 ? 'bell' : 'daisy') : p.c === 'clearing' ? (r() < 0.5 ? 'bell' : 'daisy') : r() < 0.6 ? 'daisy' : r() < 0.85 ? 'cup' : 'bell'; p.hue = Math.floor(r() * 3); }
    for (const id of ['daisy', 'cup', 'bell']) mesh(id, small[id](), fl.filter((p) => p.kind === id).map((p) => ({ ...p, s: p.s * 1.45 })), low, { r: 0.55, h: 0.2, max: 36 });
    mesh('fern', small.fern(), of('fern'), low, { r: 0.7, h: 0.2, max: 38 }); mesh('reed', small.reed(), of('reed'), low, { r: 1, h: 0.6, max: 46 }); mesh('marram', small.marram(), of('marram'), low, { r: 0.8, h: 0.3, max: 48 });
    mesh('shroom', small.shroom(), of('shroom'), still, { r: 0.3, h: 0.1, max: 34 }); mesh('rock', small.rock(), of('rock'), still, { r: 0.7, h: 0.2, cast: true, max: 80 }); mesh('pebbles', small.pebbles(), of('pebbles'), still, { r: 0.7, h: 0, max: 34 });
    // --- the walk grid
    const g = G.world.grid, inside = (p) => zoneAt(p.x, p.z); g.block('land:trees', trees.filter((t) => t.trunk).map((t) => ({ x: t.x, z: t.z, r: t.trunk }))); g.block('land:hedges', hedges.solid);
    g.block('land:bushes', plants.filter((p) => inside(p) && (p.solid || (p.id === 'rock' && p.s > 0.55 && p.z < 99))).map((p) => ({ x: p.x, z: p.z, r: p.solid || 0.4 * p.s })));
    this.water = new Water(G, leaf); this.weather = new Weather(G, spr); this.life = new Life(G, spr); this.places = new Places(G); out.add(this.water.group, this.weather.group, this.life.group, this.places.group);
    this.iceHole = ICE_HOLE; this.brookHole = BROOK_HOLE; this.frozen = false; this.river = false; this._ice = [];
    G.world.addFloor((x, z) => (this.frozen && pondDist(x, z) < 1 ? WATER.pond + 0.01 : this.river && onBrook(x, z) && !onStones(x, z) ? WATER.brook + 0.01 : null));
    G.bus.on('quality', () => this._quality()); G.bus.on('built', () => this.dress(true)); G.bus.on('day', () => this.dress(true)); this._quality(); this.dress(true);
  },
  start(G) { G.farm?.reserve?.('land:willows', { x: 33, z: 18, w: 2, d: 2 }); G.farm?.reserve?.('land:willow2', { x: 46, z: 18, w: 2, d: 2 }); this.places.sync(true); },
  morning() { this.dress(true); },
  minute() { this.places.sync(false); },
  _quality() { const q = this.G.quality.now; this.sky.shadowSize(q.shadow); if (this._g !== q.grass) { this._g = q.grass; this.grass.build(q.grass); this.G.world.out.add(this.grass.mesh); this.weather.k = q.grass; } this.detail = q.grass >= 0.9 ? 1 : q.grass > 0.4 ? 0.8 : 0.5; this.flock.cast(q.shadow > 512); },
  // ---------------------------------------------------------------- the look of the day
  /** Snow lying on the ground 0..1. It builds up over three snowy days and thins in sun. Worked out from the calendar, so saves need nothing. */
  snowOn(day) { const T = this.G.time, s = Math.floor((day - 1) / 14) % 4, d = ((day - 1) % 14) + 1; if (s === 0 && day > 14) return d === 1 ? 0.24 : 0; if (s !== 3) return 0; let k = 1; for (let i = 2; i <= d; i++) k = T.weatherOn(day - d + i) === 'snow' ? Math.min(3, k + 1) : Math.max(1, k - 0.3); return [0, 0.6, 0.82, 1][Math.floor(k)] + (k % 1) * 0.2; },
  /** Everything that changes overnight: season colours, blossom, snow, ice, water. */
  dress(now) {
    const G = this.G, T = G.time, s = T.season, d = T.dayOfSeason, first = T.day <= 14 && s === 0; const pre = d > 11 ? (d - 11) * 0.07 : 0, post = d < 3 && !first ? (3 - d) * 0.07 : 0; // a hint of the season coming or going
    setSeason([[s, 1 - pre - post], [(s + 1) % 4, pre], [(s + 3) % 4, post]], d, s); U.uSeason.value = s; U.uSnow.value = this.snowOn(T.day); const bare = s === 3; const next = (s + 1) % 4;
    for (const id of TREES) this.flock.tint(id, (t, i) => { const q = hash01(i, id, 'tint'), col = LEAFCOL[id]; const turn = pre > 0 && q < pre * 2.2 && next !== 3 ? next : s; c1.set(col[turn]).offsetHSL((q - 0.5) * 0.035, (hash01(i, 's') - 0.5) * 0.1, (hash01(i, 'l') - 0.5) * 0.07); if (s === 2 && id !== 'pine' && q > 0.72) c1.lerp(c2.set(LEAFCOL.maple[2]), 0.45); if (id === 'blossom' && s === 0 && q > 0.6) c1.lerp(c2.set('#fff4f6'), 0.55); return { c: c1, leaf: bare && id !== 'pine' ? 0 : 1, twig: bare && id !== 'pine' ? 1 : 0 }; });
    for (const id of ['hedge', 'bush', 'fern']) this.flock.tint(id, (t, i) => { const q = hash01(i, id); c1.set(LEAFCOL[id][s]).offsetHSL((q - 0.5) * 0.03, 0, (q - 0.5) * 0.06); if (s === 2 && id === 'bush' && q > 0.6) c1.lerp(c2.set('#c4502f'), 0.5); return { c: c1, show: id !== 'fern' || !bare || q < 0.4 }; });
    for (const id of ['daisy', 'cup', 'bell']) this.flock.tint(id, (t, i) => { const set = BLOOM[id][s], q = hash01(i, id, s); return set && q < [0.95, 1, 0.55, 0.3][s] ? { c: c1.set(t.c === 'wood' && id === 'bell' && s === 0 ? ['#6f86ee', '#7f7df0', '#8f97f6'][t.hue] : set[t.hue]) } : { show: false }; });
    const caps = ['#c94f42', '#d9973f', '#a985c9', '#d98a6a']; this.flock.tint('shroom', (t, i) => ({ c: c1.set(caps[i % 4]), show: hash01(i, 'sh') < [0.4, 0.5, 1, 0.12][s] }));
    this.flock.tint('rock', (t, i) => ({ c: c1.set(t.c === 'sea' ? '#b9aca4' : '#b6ada2').offsetHSL(0, 0, (hash01(i, 'r') - 0.5) * 0.1) })); this.flock.tint('pebbles', () => ({ c: c1.set('#d5c6b6') })); const full = !!G.builder?.has('sluice'); this.flock.tint('reed', (t) => ({ c: c1.set('#ffffff'), show: t.c !== 'mud' || !full })); this.flock.tint('marram', () => ({ c: c1.set('#ffffff') }));
    this._freeze(s === 3 && full); this._freezeRiver(s === 3); this.water.set({ full, ice: s === 3 ? 1 : 0, season: s }); this.places.sync(now); this._seasonDay = T.day; this._rainPlan(); this.weather.dress(s, T.weather); this._snap = true;
  },
  /** In winter the full pond can be walked on, except at the fishing hole. */
  _freeze(on) {
    if (on === this.frozen) return; this.frozen = on; const g = this.G.world.grid, P = HOME.pond;
    if (on) { this._ice = []; for (let j = g.iz(P.z - P.rz); j <= g.iz(P.z + P.rz); j++) for (let i = g.ix(P.x - P.rx); i <= g.ix(P.x + P.rx); i++) { const k = j * g.nx + i; if (pondDist(g.x0 + (i + 0.5) * g.cell, g.z0 + (j + 0.5) * g.cell) < 1 && g.n[k]) { g.n[k]--; this._ice.push(k); } } g.block('land:icehole', { ...ICE_HOLE, r: ICE_HOLE.r + 0.2 }); }
    else { g.unblock('land:icehole'); for (const k of this._ice) g.n[k]++; this._ice = []; }
  },
  /** The brook freezes every winter, sluice or no sluice, from one end of the wood to the other. */
  _freezeRiver(on) {
    if (on === this.river) return; this.river = on; const g = this.G.world.grid;
    for (let j = g.iz(0); j < g.iz(64); j++) for (let i = g.ix(-62); i < g.ix(-49); i++) { const x = g.x0 + (i + 0.5) * g.cell, z = g.z0 + (j + 0.5) * g.cell; if (onBrook(x, z, 1.4) && !onStones(x, z)) g.n[j * g.nx + i] += on ? -1 : 1; }
    if (on) g.block('land:brookhole', { ...BROOK_HOLE, r: BROOK_HOLE.r + 0.12 }); else g.unblock('land:brookhole');
    for (const a of [this.G.player, this.G.partner]) if (!on && a?.loc === 'out' && !g.isFree(a.pos.x, a.pos.z)) { const f = g.nearestFree(a.pos.x, a.pos.z, 6); if (f) a.place(f.x, f.z, a.heading, 'out'); }
  },
  /** Rainy days breathe: some have a dry hour in the afternoon. */
  _rainPlan() { const s = this.G.state.seed, d = this.G.time.day; this.dry = hash01(s, 'dry', d) < 0.4 ? 14.5 + hash01(s, 'dryat', d) * 2 : 99; },
  rainNow() { const T = this.G.time; if (!T.wet) return 0; const h = T.min / 60, k = 1 - smooth((0.9 - Math.abs(h - this.dry - 0.6)) / 0.35); return k * (0.72 + 0.28 * Math.sin(h * 2.1)); },
  // ---------------------------------------------------------------- frames
  update(G, dt) {
    this._fly?.(dt);     if (this._seasonDay !== G.time.day) this.dress(true); const loc = G.world.loc; if (loc !== this._loc) { this._loc = loc; this._indoor = null; }
    // festival grounds and arenas bring their own light: leave everything alone there
    if (loc === 'festival' || (loc !== 'out' && G.world.locs[loc]?.ownLight)) return;
    const sky = this.sky, T = G.time, W = T.weather, rain = this.rainNow(); sky.indoor = this._indoor ?? loc !== 'out'; sky.weather(W, rain, dt, this._snap); if (this._snap) { this._snap = false; const was = T.day > 1 && ['rain', 'storm'].includes(T.weatherOn(T.day - 1)); U.uWet.value = T.wet ? 1 : was ? 0.5 : 0; }
    U.uWet.value += clamp((T.wet && rain > 0.2 ? 1 : 0) - U.uWet.value, -dt * 0.006, dt * 0.1); if (W === 'snow') U.uSnow.value = this.snowOn(T.day) * lerp(0.86, 1, clamp((T.min - 360) / 480)); U.uWind.value = sky.wx.wind * (0.8 + 0.25 * Math.sin(U.uTime.value * 0.21) + 0.15 * Math.sin(U.uTime.value * 0.53));
    const c = G.cam, t = c.taken || { x: c.pos.x, y: c.pos.y, z: c.pos.z, yaw: c.yaw, dist: c.dist }, ahead = Math.min(6, t.dist * 0.45); L.uFocus.value.set(t.x - Math.sin(t.yaw) * ahead, G.world.out.visible ? Math.max(0, t.y - 0.8) : 0, t.z - Math.cos(t.yaw) * ahead);
    sky.update(dt); if (!G.world.out.visible) return; const P = G.player; L.uLine.value.set(P.pos.x, P.pos.y + 0.7, P.pos.z, c.taken || P.loc !== 'out' ? 0 : 1);
    this.weather.update(dt, sky); this.life.update(dt, sky); this.water.update(t); this.places.shafts.visible = t.x < -8; this.flock.update(G.camera, L.uFocus.value, dt, this.detail * (1 - 0.3 * sky.place));
  },
  // ---------------------------------------------------------------- for everybody else
  /** Rings on any water. */
  ripple(x, z, amp = 1) { this.water.ripple(x, z, amp); },
  /** What is underfoot: 'path' | 'sand' | 'snow' | 'wood' | 'grass' | 'ice' */
  surface(x, z) { if ((this.frozen && pondDist(x, z) < 1) || (this.river && onBrook(x, z))) return 'ice'; if (sandAt(x, z) > 0) return 'sand'; if (pathDist(x, z) < 0) return 'path'; if (U.uSnow.value > 0.3) return 'snow'; return x < -8 ? 'wood' : 'grass'; },
  /** A slow flight over the valley for the first morning of a season. Tap to skip. */
  glide() {
    if (this._gliding) return this._gliding; const G = this.G; if (G.state.settings.calm || G.world.loc !== 'out') return Promise.resolve();
    return (this._gliding = (async () => {
      const P = G.player.pos, K = [[108, 6, 34, 1.0, 0.24, 34], [70, 5, 30, 0.62, 0.27, 32], [40, 3, 26, 0.2, 0.36, 26], [P.x, P.y + 0.85, P.z, G.cam.want.yaw, G.cam.want.pitch, G.cam.want.dist]]; let skip = false; const stop = () => { skip = true; return true; }, free = G.input.capture({ down: stop, tap: stop, action: stop, key: stop }), was = [G.input.frozen, G.input.noStick]; G.input.frozen = G.input.noStick = true; G.time.hold('glide'); G.ui.cutscene(true);
      const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t), at = (u) => { const n = K.length - 1, i = Math.min(n - 1, Math.floor(u * n)), t = u * n - i, q = K.map((k) => k), A = q[Math.max(0, i - 1)], B = q[i], C = q[i + 1], D = q[Math.min(n, i + 2)], v = B.map((_, j) => cr(A[j], B[j], C[j], D[j], t)); G.cam.taken = { x: v[0], y: v[1], z: v[2], yaw: v[3], pitch: v[4], dist: v[5] }; };
      try { at(0); await new Promise((res) => { let u = 0; this._fly = (dt) => { u = Math.min(1, u + dt / (skip ? 0.9 : 7.2)); at(smooth(u) * 0.6 + u * 0.4); if (u >= 1) { this._fly = null; res(); } }; }); } finally { free(); [G.input.frozen, G.input.noStick] = was; G.cam.release(); G.time.release('glide'); G.ui.cutscene(false); this._gliding = null; }
    })());
  },
};
