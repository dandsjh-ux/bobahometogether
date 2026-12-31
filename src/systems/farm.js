// The homestead: clearing, digging, planting, watering, picking, trees, flowers, herbs, sprinklers, keepsakes, the crate and the backpack.
import * as THREE from 'three';
import { el, addCSS, plural, rand, rng, hash01, clamp, listText } from '../core/util.js';
import { ico, icon } from '../ui/ui.js';
import { CROPS, TREES, FLOWERS, FLOWER_COLOURS, HERBS, item, itemName, sellPrice, qualityOf, baseId, hasTag } from '../data/items.js';
import { PLOTS, plotAt, plot, HOME } from '../world/layout.js';
import { KEEPSAKES, HERB_AT, HEAP_AT } from '../data/keepsakes.js';
import { Tiles, idx, tx, tz, CROP_LIST, SITES, isBed, POTS, SIZE, WHOPPERS, oneOf } from './farm/tiles.js';
import { OBS, OB_CH, defObstacles } from './farm/obstacles.js';
import { growWeeds } from './farm/weeds.js';
import { defCrops, defFlowers, defHerbs, cropType } from './farm/cropmodels.js';
import { defTrees, keepsakeModel, herbSpiral, HERB_SPOT, heapModel } from './farm/keepmodels.js';
import { Pool } from './farm/pool.js';
import { FM, markMat } from './farm/mats.js';
import { soilGeo, soilTint } from './farm/earth.js';
const TOOLS = { hoe: 'Hoe', can: 'Water', sickle: 'Sickle', axe: 'Axe', hammer: 'Hammer' }, LEVEL = ['Old', 'Copper', 'Silver', 'Starlight'];
const MARK = { hoe: '#c98a5a', seed: '#8fd05a', can: '#6fb8ea', sickle: '#e9d25a', axe: '#e0a05a', hammer: '#b9b4c4', compost: '#a9764a', cut: '#e0785a', sprinkler: '#7fd0d8' };
const MIXCOL = { 'red,white': 'pink', 'white,yellow': 'blue', 'red,yellow': 'pink', 'blue,red': 'purple', 'blue,pink': 'purple', 'blue,yellow': 'purple' };
const SIDES = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const around8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
export default {
  id: 'farm',
  defaults: () => ({ ob: {}, tot: {}, so: {}, tools: { hoe: 0, can: 0, sickle: 0, axe: 0, hammer: 0 }, seed: 'radish_seed', trees: [], flowers: {}, herbs: {}, spr: [], giants: [], big: {}, bigday: 0, keep: {}, done: {}, crate: {}, used: {}, weedy: 0 }),
  init(G) {
    G.farm = this; this.G = G; this.tool = 'paw'; this.q = []; this.things = new Map(); this.giantKeys = new Set(); this.held = new Map(); this.keepObj = {}; this.T = new Tiles(this.s, G.state.seed || 1);
    this.group = new THREE.Group(); this.group.name = 'farm'; G.world.out.add(this.group); this.pool = new Pool(G, this.group);
    defObstacles(this.pool); defCrops(this.pool); defFlowers(this.pool); defHerbs(this.pool); defTrees(this.pool);
    this.pool.def('soil', () => ({ geo: soilGeo(10), far: soilGeo(4), mat: FM.soil, tint: true, cast: false }));
  },
  get s() { return this.G.state.farm; },
  start(G) {
    addCSS('.bagon{display:flex;flex-wrap:wrap;gap:8px 10px;align-items:center;margin:10px 0 0;font-size:19px;font-weight:700}.bagon .ico{width:36px;height:36px}.bagd{display:flex;gap:16px;align-items:center;min-height:86px}.bagd .pic{width:76px;height:76px;flex:none}.bagd b{font-size:24px;display:block}.bagd p{margin:2px 0 0}.bagh{margin:14px 0 8px}.crates{display:grid;grid-template-columns:1fr 1fr;gap:18px}@media(max-width:820px){.crates{grid-template-columns:1fr}}');
    const T = this.T, h = (x, z) => G.world.height(x, z);
    for (const o of T.obs) if (o && !o.gone) this._showOb(o);
    for (const o of this.s.trees) this._addTree(o); for (const k in this.s.flowers) this.things.set(+k, { k: 'fl' }); for (const p of this.s.spr) this.things.set(p.i, { k: 'sp', p }); for (const g of this.s.giants) this._showGiant(g);
    this.refreshAll();
    // marks for painting jobs
    this.marks = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.98, 0.98).rotateX(-Math.PI / 2), markMat, 240); this.marks.count = 0; this.marks.frustumCulled = false; this.marks.renderOrder = 3; this.marks.setColorAt(0, new THREE.Color()); this.group.add(this.marks);
    // flying bits
    this.chips = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.06), FM.chip, 90); this.chips.frustumCulled = false; this.chips.count = 0; this.chipList = []; this.chips.setColorAt(0, new THREE.Color()); this.chips.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(this.chips.geometry.attributes.position.count * 3).fill(1), 3)); this.group.add(this.chips);
    // water from the sprinklers
    this.spray = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 6, 4), new THREE.MeshBasicMaterial({ color: '#d3f0ff', transparent: true, opacity: 0.85, depthWrite: false }), 560); this.spray.count = 0; this.spray.visible = false; this.spray.frustumCulled = false; this.spray.renderOrder = 4; this.group.add(this.spray);
    // herb spiral and heap
    const sp = herbSpiral(); sp.position.set(HERB_AT.x, h(HERB_AT.x, HERB_AT.z), HERB_AT.z); const heap = heapModel(); heap.position.set(HEAP_AT.x, h(HEAP_AT.x, HEAP_AT.z), HEAP_AT.z); this.group.add(sp, heap);
    G.world.grid.block('herbs', { x: HERB_AT.x, z: HERB_AT.z, r: 1.15 }); G.world.grid.block('heap', { x: HEAP_AT.x, z: HEAP_AT.z, w: 1.6, d: 1.5 }); this._herbs();
    G.world.addSpot({ id: 'herbs', x: HERB_AT.x, z: HERB_AT.z, r: 2.1, h: 0.6, icon: () => (this.herbsReady().length ? this.herbsReady()[0] : 'mint_plant'), label: () => (this.herbsReady().length ? 'Pick herbs' : 'Plant a herb'), when: () => this.herbsReady().length > 0 || HERBS.some((q) => !this.s.herbs[q] && G.count(q + '_plant')), act: () => this._herbAct() });
    G.world.addSpot({ id: 'heap', x: HEAP_AT.x, z: HEAP_AT.z, r: 1.9, h: 0.6, icon: 'compost', label: 'Make compost', act: () => this._heap() });
    G.world.addSpot({ id: 'crate', x: HOME.crate.x, z: HOME.crate.z, r: 1.7, h: 0.6, icon: 'crate', label: () => (Object.keys(this.s.crate).length ? 'Open the crate' : 'Sell in the crate'), act: () => this.openCrate() });
    G.world.addSpot({ id: 'gardengate', x: HOME.gardenGate.x, z: HOME.gardenGate.z, r: 2, h: 1, priority: 2, icon: () => (G.state.flags.brasskey ? 'brasskey' : 'lock'), label: () => (G.state.flags.brasskey ? 'Unlock the gate' : 'A locked gate'), when: () => !G.state.flags.gardenopen, act: async () => { if (!G.state.flags.brasskey) { G.audio.sfx('knock'); return G.player.say(rand.pick(['[think] It’s locked. The key must be hiding somewhere nearby.', '[sad] This gate needs a small brass key to open it.'])); } G.state.flags.gardenopen = true; G.audio.sfx('gate'); G.player.play('point', { dur: 0.7 }); await G.buildings?.gardenGate?.(true); G.world.grid.unblock('gardengate'); G.save(true); } });
    this.spot = { x: 0, z: 0 }; G.world.addSpot({ id: 'farm', x: -99, z: -99, r: 1.75, h: 0.5, priority: -1, icon: () => this.here?.icon || 'paw', label: () => this.here?.label || '', when: () => !!this.here, act: () => this._actHere() }); this.spot = G.world.spots.get('farm');
    for (const id in this.s.keep) this._keepsake(id);
    G.input.capture({ overStick: (p) => this._beside(p), down: (p) => this._down(p), move: (p) => this._move(p), up: (p, c) => this._up(p, c), key: (e) => this._key(e), tap: (p) => { const i = !G.locked && p.g && G.world.loc === 'out' && G.world.zone === 'home' && ['paw', 'sprinkler'].includes(this.tool) ? this._tileAt(p) : -1; if (i < 0 || this.things.get(i)?.k !== 'sp' || Math.hypot(p.g.x - G.player.pos.x, p.g.z - G.player.pos.z) > 7) return false; this.moveSprinkler(i); return true; } });
    G.ui.addTab('bag', 'backpack', 'Backpack', () => this.openBag()); G.bus.on('key', (e) => { if (e.code === 'KeyB' || e.code === 'KeyI') this.openBag(); });
    G.bus.on('zone', () => this._ring()); G.bus.on('loc', () => { this.cancel(); this._ring(); }); G.bus.on('gain', () => this._ring()); G.bus.on('inv', () => this._ring()); G.bus.on('swap', () => this.cancel()); this._ring();
  },
  beforeSave() { if (this.dirty) { this.T.store(); this.dirty = false; } },
  // ------------------------------------------------------------ what others ask
  plotCleared(id) { return !this.T.left[id]; }, clearedCount() { return PLOTS.filter((p) => p.level >= 0 && !this.T.left[p.id]).length; },
  plotProgress(id) { return { left: this.T.left[id] || 0, total: this.s.tot[id] || 1, cleared: !this.T.left[id] }; }, keepsakeName: (id) => KEEPSAKES[id]?.name || '',
  toolLevel(id) { return this.s.tools[id] || 0; }, upgrade(id) { this.s.tools[id] = Math.min(3, this.toolLevel(id) + 1); this.G.bus.emit('tool', id, this.s.tools[id]); this.G.save(); this._ring(); return this.s.tools[id]; },
  isClear(x, z) { const i = idx(x, z); return i < 0 ? false : !this.T.ob[i] && !this.T.crop[i] && !this.T.soil[i] && !this.things.has(i) && !this.held.has(i) && this.T.site[i] >= 0; },
  reserve(id, { x, z, w, d }) { const list = []; for (let j = Math.floor(z - d / 2); j < z + d / 2; j++) for (let i = Math.floor(x - w / 2); i < x + w / 2; i++) { const k = idx(i, j); if (k < 0) continue; const h = this.held.get(k); if ((h && h !== id) || (this.T.ob[k] && !this.T.obs[this.T.ob[k]]?.weed) || this.T.crop[k] || this.things.has(k)) return false; list.push(k); } this.release(id); for (const k of list) { this.held.set(k, id); const o = this.T.obs[this.T.ob[k]]; if (o) this._unweed(o); if (this.T.soil[k]) { this.T.soil[k] = 0; this._show(k); this.dirty = true; } } return true; },
  release(id) { for (const [k, v] of this.held) if (v === id) this.held.delete(k); },
  counts() { let tilled = 0, planted = 0, watered = 0; const T = this.T; for (let i = 0; i < SIZE; i++) if (T.soil[i]) { tilled++; if (T.crop[i]) { planted++; if (T.wet[i]) watered++; } } return { tilled, planted, watered }; },
  ripe(i) { const c = this.T.crop[i]; return !!c && this.T.age[i] >= CROPS[CROP_LIST[c - 1]].days; },
  /** Has this one grown so large that it takes two bears to pull it up? (see together/heave.js) */
  isBig(i) { return !!this.s.big[i] && this.ripe(i); },
  cropsReady() { let n = this.s.giants.length; for (let i = 0; i < SIZE; i++) if (this.ripe(i)) n++; return n; },
  /** A flower in bloom, near which butterflies like to be. */
  flowerSpot(colour) { const l = Object.entries(this.s.flowers).filter(([, f]) => this._bloom(f) && (!colour || f.c === colour)); if (!l.length) return null; const i = +l[Math.floor(l.length / 2)][0]; return { x: tx(i) + 0.5, z: tz(i) + 0.5 }; },
  flowers() { let total = 0, white = 0; for (const f of Object.values(this.s.flowers)) if (this._bloom(f)) { total++; if (f.c === 'white') white++; } return { total, white }; },
  fruiting() { return this.s.trees.some((t) => this._fruit(t)); },
  waterAll() { const T = this.T; for (let i = 0; i < SIZE; i++) if (T.soil[i] && !T.wet[i]) { T.wet[i] = 1; this._show(i); } this.dirty = true; },
  tile(x, z) { const i = idx(x, z); return i < 0 ? null : { ground: this.T.soil[i] || this.T.site[i] < 0 || this.things.has(i) ? 1 : 0, crop: this.T.crop[i] ? CROP_LIST[this.T.crop[i] - 1] : null }; },
  nearest(kind, pos) { let b = null, bd = 1e9; for (const o of this.T.obs) if (o && !o.gone && (o.kind === kind || (kind === 'bramble' && o.kind === 'grass'))) { const d = Math.hypot(o.cx - pos.x, o.cz - pos.z); if (d < bd) { bd = d; b = o; } } return b && { x: b.cx, z: b.cz, y: 0.8 }; },
  ensureSeeds() { const G = this.G, have = G.count('radish_seed') + this.counts().planted; if (have < 6) G.add('radish_seed', 6 - have, { quiet: true }); this.s.seed = 'radish_seed'; this._ring(); },
  setTool(id) { this.tool = id; this.cancel(); this._ring(); },
  // ------------------------------------------------------------ showing things
  _y(x, z) { return this.G.world.height(x, z); },
  _showOb(o) { const oneD = o.w === 1 && o.d === 1, id = 'ob' + o.id, r = hash01('r', o.x, o.z); this.pool.put(id, `ob_${o.kind}${o.look}`, { x: o.cx, z: o.cz, y: this._y(o.cx, o.cz), ry: oneD ? r * 6.28 : o.turn ? Math.PI / 2 : (OBS[o.kind].turned ? 0 : Math.floor(r * 4) * Math.PI / 2), s: (0.92 + r * 0.16) * (o.weed === 1 ? 0.62 : 1) }); if (OBS[o.kind].block) this.G.world.grid.block(id, { x: o.cx, z: o.cz, w: o.w * 0.82, d: o.d * 0.82 }); },
  /** Something has grown here: one of the letters of the save. */
  _grow(c, x, z, plot) { const q = OB_CH[c], o = this.T._add(q.kind, x, z, q.turn, plot, q.weed); this._showOb(o); this.dirty = true; return o; },
  _unweed(o) { const id = 'ob' + o.id; this.T.remove(o); this.G.world.grid.unblock(id); this.pool.drop(id); this.dirty = true; },
  _show(i) {
    this.dirty = true; const T = this.T, x = tx(i) + 0.5, z = tz(i) + 0.5, y = this._y(x, z); const was = this.pool.has('so' + i); if (T.soil[i]) this._earth(i); else this.pool.drop('so' + i); if (was !== !!T.soil[i]) for (const [a, b] of SIDES) { const j = idx(tx(i) + a, tz(i) + b); if (j >= 0 && this.pool.has('so' + j)) this._earth(j); }
    const c = T.crop[i]; if (c) { const id = CROP_LIST[c - 1], C = CROPS[id], k = T.age[i] / C.days, type = T.wild[i] && k < 1 ? 'cr_mystery' : T.age[i] === 0 ? 'cr_seed' : cropType(id, k >= 1 ? 3 : k < 0.45 ? 1 : 2); this.pool.put('cr' + i, type, { x, z, y: y + 0.06, ry: hash01('c', i) * 6.28, s: (0.94 + hash01('d', i) * 0.12) * (this.isBig(i) ? WHOPPERS[id] : 1) }); } else this.pool.drop('cr' + i);
    const f = this.s.flowers[i]; if (f) { const col = FLOWER_COLOURS.find((q) => q[0] === f.c)?.[2] || '#fff'; this.pool.put('fl' + i, f.a < 1 ? 'fl_sprout' : !this._bloom(f) ? (this.G.time.season === 3 && f.f !== 'snowdrop' ? 'fl_rest' : `fl_${f.f}1`) : `fl_${f.f}2`, { x, z, y, ry: hash01('f', i) * 6.28, s: 1.15, tint: col }); } else this.pool.drop('fl' + i);
    const p = this.things.get(i); if (p?.k === 'sp') this.pool.put('sp' + i, 'sp_' + p.p.k, { x, z, y: y + (T.soil[i] ? 0.06 : 0) }); else this.pool.drop('sp' + i);
  },
  /** One tile of dug earth. It joins up with the soil beside it and frays into the grass on its open sides. */
  _earth(i) { const T = this.T, x = tx(i), z = tz(i); let m = 0; SIDES.forEach(([a, b], k) => { const j = idx(x + a, z + b); if (j >= 0 && T.soil[j]) m |= 1 << k; }); this.pool.put('so' + i, 'soil', { x: x + 0.5, z: z + 0.5, y: this._y(x + 0.5, z + 0.5), tint: soilTint(T.wet[i], T.feed[i], m) }); },
  refreshAll() { for (let i = 0; i < SIZE; i++) if (this.T.soil[i] || this.s.flowers[i] || this.things.get(i)?.k === 'sp') this._show(i); for (const t of this.s.trees) this._showTree(t); },
  _bloom(f) { const s = this.G.time.season; return f.a >= 3 && (f.f === 'snowdrop' ? s === 3 || s === 0 : s !== 3); },
  _showGiant(g) { const x = g.x + 1.5, z = g.z + 1.5; this.giantKeys.add('gi' + g.x + '_' + g.z); this.pool.put('gi' + g.x + '_' + g.z, 'gi_' + g.c, { x, z, y: this._y(x, z) }); this.G.world.grid.block('gi' + g.x + '_' + g.z, { x, z, r: 1.05 }); },
  _grown(t) { return this.G.time.day - t.d >= 14; }, _fruit(t) { const C = TREES[t.id]; return this._grown(t) && (C.glass || C.season === this.G.time.season) && this.G.time.day - (t.f ?? t.d + 11) >= 3; },
  _addTree(t) { const i = idx(t.x, t.z), G = this.G, k = `tr${i}`; this.things.set(i, { k: 'tr', t }); G.world.grid.block(k, { x: t.x, z: t.z, r: t.pot ? 0.45 : 0.28 }); G.world.addSpot({ id: k, x: t.x, z: t.z, r: 1.7, h: 1.5, priority: 1, icon: t.id, label: 'Pick ' + (t.id === 'cherry' ? 'cherries' : TREES[t.id].name.toLowerCase() + 's'), when: () => this._fruit(t), act: () => this._pickTree(t) }); G.cam.occluders.push({ x: t.x, z: t.z, r: 1.2, h: 2.9, set: (v) => this.pool.tint(k + 't', v, 0, 0) }); },
  _showTree(t) { const k = `tr${idx(t.x, t.z)}`, y = this._y(t.x, t.z) + (t.pot ? 0.5 : 0), o = { x: t.x, z: t.z, y, ry: hash01('t', t.x, t.z) * 6.28, s: t.pot ? 0.72 : 1 }; if (t.pot) this.pool.put(k + 'p', 'tr_pot', { ...o, y: y - 0.5, s: 1 }); if (!this._grown(t)) { this.pool.put(k, 'tr_sapling', { ...o, s: 0.8 + (this.G.time.day - t.d) * 0.06 }); this.pool.drop(k + 't'); this.pool.drop(k + 'f'); return; } const s = this.G.time.season, bare = s === 3 && !t.pot; this.pool.put(k, t.id === 'coconut' ? 'tr_palm' : 'tr_trunk', o); if (bare) this.pool.put(k + 't', 'tr_bare', o); else this.pool.put(k + 't', `tr_${t.id}${t.pot ? 1 : s}`, { ...o, tint: '#ffffff' }); if (this._fruit(t)) this.pool.put(k + 'f', 'tf_' + t.id, o); else this.pool.drop(k + 'f'); },
  async _pickTree(t) { const G = this.G, P = G.player; await P.faceTo(t); G.audio.sfx('harvest'); await P.play('harvest', { dur: 0.6 }); if (!this._fruit(t)) return; t.f = G.time.day; const n = 3; for (let i = 0; i < n; i++) G.add(this._quality(t.id, 0.25, 0.08), 1); G.stat('picked', n); G.bus.emit('harvest', t.id, t.id, n); this._showTree(t); this._burst(t.x, 1.6, t.z, ['#7dbb55', '#ffffff'], 8); G.save(); },
  _quality(id, a, b) { const r = rand(); return r < b ? id + ':2' : r < a + b ? id + ':1' : id; },
  // ------------------------------------------------------------ what can be done with a tool on a tile. true, or a reason, or false
  check(tool, i) {
    const G = this.G, T = this.T, x = tx(i), z = tz(i), o = T.obs[T.ob[i]], th = this.things.get(i), site = T.site[i], bed = isBed(x, z) && G.builder.has('glasshouse');
    if (o) { const O = OBS[o.kind]; if (tool !== O.tool) return false; const y = G.story?.may?.(tool); if (typeof y === 'string') return y; if (this.toolLevel(tool) >= O.need || (O.push && G.companion.helps(o.cx, o.cz))) return true; return o.kind === 'boulder' ? `[worried] This is too heavy for just one bear. Perhaps ${G.partner.name} could help me push.` : `[think] ${O.name} needs a ${LEVEL[O.need].toLowerCase()} ${TOOLS[tool].toLowerCase()}. Oswin can make one for us.`; }
    const y = G.story?.may?.(tool); if (typeof y === 'string') return y;
    switch (tool) {
      case 'hoe': if (T.soil[i] || th || T.giant[i]) return false; if (site < 0) return false; if (site > 0 && !bed) return SITES[site - 1]?.text || false; if (this.held.has(i)) return false; return true;
      case 'can': return !!T.soil[i] && !T.wet[i];
      case 'sickle': return this.isBig(i) ? `[surprised] Goodness, it’s enormous! I’ll need ${G.partner.name}’s help to pull this one up.` : this.ripe(i);
      case 'cut': return !!T.crop[i] && !this.ripe(i); // the sickle again, on a plant that is still growing. Always asked about first.
      case 'hammer': if (!T.soil[i]) return false; if (T.crop[i]) return '[think] Something is planted here. The sickle can cut it down first, and then I can flatten the earth.'; if (th) return '[think] The sprinkler is in the way. We could pick it up first.'; return true;
      case 'compost': return !!T.soil[i] && !T.feed[i] && G.count('compost') > 0;
      case 'sprinkler': return !T.crop[i] && !th && site >= 0 && !this.held.has(i) && G.count(this._spr()) > 0;
      case 'seed': {
        const k = this.s.seed; if (!k || !G.count(k)) return '[sad] I have no seeds left. Pim has plenty to sell.';
        if (hasTag(k, 'sapling')) { const id = k.replace('_sapling', ''), C = TREES[id]; if (C.glass) { if (!G.builder.has('glasshouse')) return '[think] This one needs to live in a nice warm glasshouse.'; return POTS.some((p) => idx(p.x, p.z) === i && !th) || '[happy] Little potted trees like to sit on the glasshouse stands.'; } if (site !== 0 || T.soil[i] || this.held.has(i)) return false; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const j = idx(x + a, z + b); if (j < 0) return false; if (this.things.has(j) || T.ob[j] || T.crop[j]) return 'A tree needs one clear step all round.'; } return true; }
        if (hasTag(k, 'flowerseed')) return !T.soil[i] && !th && site === 0 && !this.held.has(i);
        if (hasTag(k, 'herbseed')) return '[happy] Herbs like to grow in the stone spiral, out in the backyard.';
        if (!T.soil[i] || T.crop[i] || th) return false; if (k === 'wildseeds') return true; const C = CROPS[k.replace('_seed', '')]; if (!C) return false; if (bed) return true; if (C.glass) return '[think] That one is a warm-weather plant, so it only grows in the glasshouse.'; return C.season === G.time.season || `[happy] ${C.name} likes to grow in ${['spring', 'summer', 'autumn', 'winter'][C.season]}. These seeds will keep until then.`;
      }
    } return false;
  },
  /** The kind of sprinkler in the bears' paws: the one chosen last, or else the best one. */
  _spr() { return this.sprKind && this.G.count(this.sprKind) ? this.sprKind : this.G.count('sprinkler2') ? 'sprinkler2' : 'sprinkler1'; },
  /** Do the job on one tile, standing beside it already. */
  async _do(A, tool, i) {
    const G = this.G, T = this.T, x = tx(i) + 0.5, z = tz(i) + 0.5, o = T.obs[T.ob[i]], quick = 1; this.dirty = true;
    if (o) return this._hit(A, tool, o);
    const L = this.toolLevel(tool), tiles = () => { const r = [i], add = (a, b) => { const j = idx(x + a, z + b); if (j >= 0 && this.check(tool, j) === true) r.push(j); }; if (L === 1) { const side = Math.abs(Math.sin(A.heading)) > 0.7; for (const s of [-1, 1]) add(side ? 0 : s, side ? s : 0); } else if (L > 1) { const R = L === 2 ? 1 : 2; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (a || b) add(a, b); } return r; };
    if (tool === 'hoe') { G.audio.sfx('hoe'); await A.play('hoe', { dur: 0.36 * quick }); const dug = tiles(); for (const j of dug) { T.soil[j] = 1; T.wet[j] = G.time.wet && !isBed(tx(j), tz(j)) ? 1 : 0; this._show(j); this._pop('so' + j); } this._burst(x, 0.1, z, ['#a06f50', '#8a5f45'], 5); G.stat('dug'); G.bus.emit('dig', dug.length); }
    else if (tool === 'can') { G.audio.sfx('water'); this._drops(x, z); await A.play('water', { dur: 0.32 }); const l = tiles(); for (const j of l) { T.wet[j] = 1; this._show(j); } G.stat('watered', l.length); G.bus.emit('water', l.length); }
    else if (tool === 'hammer') { const p = A.play('hammer', { dur: 0.34 }); await G.sched.wait(0.17); G.audio.sfx('hoe', { rate: 0.75 }); if (this.check('hammer', i) === true) { T.soil[i] = T.wet[i] = T.feed[i] = T.wild[i] = T.age[i] = 0; this._show(i); this._burst(x, 0.1, z, ['#a06f50', '#8fc75a'], 5); G.stat('flattened'); } await p; }
    else if (tool === 'cut') { const p = A.play('sickle', { dur: 0.36 }); await G.sched.wait(0.18); if (this.check('cut', i) === true) { const id = CROP_LIST[T.crop[i] - 1]; G.audio.sfx('sickle'); G.add(T.wild[i] ? 'wildseeds' : id + '_seed', 1, { quiet: true }); T.crop[i] = T.age[i] = T.wild[i] = 0; delete this.s.big[i]; this._show(i); this._burst(x, 0.3, z, ['#8fc75a', '#d9cf7a'], 6); G.stat('cutdown'); } await p; }
    else if (tool === 'compost') { if (!G.take('compost')) return; G.audio.sfx('plant'); await A.play('plant', { dur: 0.28 }); T.feed[i] = 1; this._show(i); this._burst(x, 0.15, z, ['#7a5a40', '#8fae4a'], 5); }
    else if (tool === 'sprinkler') { const k = this._spr(); if (!G.take(k)) return; G.audio.sfx('build'); await A.play('plant', { dur: 0.3 }); const p = { i, k }; this.s.spr.push(p); this.things.set(i, { k: 'sp', p }); this._show(i); this._pop('sp' + i); this._sprinkle(p); }
    else if (tool === 'sickle' || tool === 'pick') { if (this.ripe(i) && !this.isBig(i)) await this._harvest(A, i); }
    else if (tool === 'seed') {
      const k = this.s.seed; if (!G.take(k)) return; G.audio.sfx('plant'); await A.play('plant', { dur: 0.26 });
      if (hasTag(k, 'sapling')) { const id = k.replace('_sapling', ''), t = { id, x, z, d: G.time.day }; if (TREES[id].glass) t.pot = 1; this.s.trees.push(t); this._addTree(t); this._showTree(t); }
      else if (hasTag(k, 'flowerseed')) { const [f, c] = k.split('_'); this.s.flowers[i] = { f, c, a: 0 }; this.things.set(i, { k: 'fl' }); this._show(i); this._pop('fl' + i); }
      else { let id = k.replace('_seed', ''); T.wild[i] = 0; if (k === 'wildseeds') { id = rand.pick(Object.values(CROPS).filter((c) => c.season === G.time.season)).id; T.wild[i] = 1; } T.crop[i] = CROP_LIST.indexOf(id) + 1; T.age[i] = 0; this._show(i); this._pop('cr' + i); }
      G.stat('planted'); G.bus.emit('plant', k);
    }
  },
  async _harvest(A, i) {
    const G = this.G, T = this.T, id = CROP_LIST[T.crop[i] - 1], C = CROPS[id], x = tx(i) + 0.5, z = tz(i) + 0.5; G.audio.sfx('harvest'); await A.play('harvest', { dur: 0.3 }); if (!this.ripe(i) || this.isBig(i)) return;
    const key = T.feed[i] ? this._quality(id, 0.35, 0.14) : this._quality(id, 0.12, 0.03); G.add(key, 1); T.wild[i] = 0; T.feed[i] = 0; if (C.again) T.age[i] = Math.max(0, C.days - C.again); else { T.crop[i] = 0; T.age[i] = 0; } this._show(i); if (C.again) this._pop('cr' + i); this._burst(x, 0.35, z, ['#8fd05a', '#ffe08a'], 5); G.stat('harvested'); G.bus.emit('harvest', id, key, 1);
  },
  async _hit(A, tool, o) {
    const G = this.G, O = OBS[o.kind], L = this.toolLevel(tool), id = 'ob' + o.id, push = O.push && L < O.need; let need = Math.max(1, Math.ceil((O.hits - (push ? 4 : 0)) / (1 + 0.5 * Math.max(0, L - O.need))));
    if (push) { G.companion.helpNear(o.cx, o.cz); await A.play('push', { dur: 1.7 }); need = o.hit + 1; }
    while (!o.gone && o.hit < need) {
      if (A === G.player && this.stopped) return; o.hit++; const p = A.play(push ? 'push' : tool === 'sickle' ? 'sickle' : tool === 'axe' ? 'chop' : 'hammer', { dur: O.dur }); G.sched.after(O.dur * 0.55, () => { G.audio.sfx(o.hit >= need ? O.end || O.sound : O.sound); this._burst(o.cx, 0.35, o.cz, O.chip, o.hit >= need ? 12 : 5); this._wobble(id); }); await p;
    }
    if (o.gone) return; this.T.remove(o); this.dirty = true; G.world.grid.unblock(id); this._vanish(id); this._loot(o); G.stat('cleared'); G.bus.emit('clear', o.kind, o.cx, o.cz); this.dirty = true;
    if (!o.weed && !this.T.left[o.plot]) this._plotDone(o.plot);
  },
  _loot(o) {
    const G = this.G, a = (k, n) => n > 0 && G.add(k, n), r = rand, c = (p) => r() < p;
    switch (o.kind) {
      case 'grass': a('fibre', c(0.55) ? 1 : 0); if (c(0.07)) a('wildseeds', 1); break; case 'bramble': a('fibre', 1); if (c(0.16)) a('blackberry', 1); if (c(0.08)) a('wildseeds', 1); break;
      case 'thicket': a('fibre', 4); a('blackberry', 2); break; case 'stone': a('stone', c(0.5) ? 2 : 1); if (c(0.07)) a('ore', 1); break; case 'branch': a('wood', c(0.5) ? 2 : 1); break; case 'log': a('wood', 4); break;
      case 'stump': a('hardwood', 3); break; case 'tree': a('hardwood', 5); a('wood', 3); break; case 'boulder': a('stone', 5); a('ore', c(0.55) ? 2 : 1); if (c(0.1)) a('crystal', 1); break; case 'wall': a('oldbrick', 3); a('stone', 3); if (c(0.12)) a('crystal', 1); break; case 'root': a('hardwood', 7); if (c(0.15)) a('crystal', 1); break;
    }
  },
  // ------------------------------------------------------------ painting a job
  active() { const G = this.G; return this.tool !== 'paw' && G.world.loc === 'out' && G.world.zone === 'home' && !G.locked; },
  /** A finger on a tile this tool can work, close to the bear: that is a job, even on the walking side of the screen. */
  _beside(p) { if (!this.active() || !p.g) return false; const i = this._tileAt(p), q = this.G.player.pos; return i >= 0 && Math.hypot(p.g.x - q.x, p.g.z - q.z) < 3 && (this.check(this.tool, i) === true || (this.tool === 'sickle' && this.check('cut', i) === true)); },
  _tileAt(p) { return p.g ? idx(p.g.x, p.g.z) : -1; },
  _down(p) { if (!this.active() || p.button === 2) return false; const i = this._tileAt(p); if (i < 0) return false; this.paint = { list: [], cut: [], last: null, start: i, why: null, n: 0 }; this._stroke(p); return true; },
  _move(p) { if (this.paint) this._stroke(p); },
  /** Crops are safe from the sickle, whatever its level: a stroke with a weed anywhere in it cuts weeds only, and a growing plant is only ever cut down one at a time. */
  _stroke(p) {
    const P = this.paint, i = this._tileAt(p); if (i < 0) return; const a = P.last ?? i, x0 = tx(a), z0 = tz(a), x1 = tx(i), z1 = tz(i), n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0), 1); P.last = i;
    for (let k = 0; k <= n; k++) { const j = idx(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(z0 + ((z1 - z0) * k) / n)); if (j < 0 || P.list.includes(j) || this.q.some((q) => q.i === j)) continue; const o = this.T.ob[j]; if (o && P.list.some((q) => this.T.ob[q] === o)) continue; const c = this.check(this.tool, j); if (c === true) { if (this.tool === 'sickle') { if (o && !P.weeds) { P.weeds = true; P.list = P.list.filter((q) => this.T.ob[q]); } else if (!o && P.weeds) continue; } if (this.tool === 'seed' && P.list.length + this.q.length >= this.G.count(this.s.seed)) continue; P.list.push(j); this.G.audio.sfx('tick', { vol: 0.4, rate: 1 + P.list.length * 0.02 }); } else if (typeof c === 'string') P.why = c; else if (this.tool === 'sickle' && !P.cut.length && this.check('cut', j) === true) P.cut.push(j); }
    this._marks();
  },
  _up(p, cancelled) {
    const P = this.paint; this.paint = null; if (!P) return; if (cancelled) return this._marks();
    if (!P.list.length && P.cut.length) { this._marks(); return this._cutDown(P.cut); }
    if (!P.list.length) { this._marks(); if (P.why) { this.G.audio.sfx('nope'); return this.G.player.say(P.why); } if (P.last === P.start) this.G.input.tap(p); return; }
    for (const i of P.list) this.q.push({ i, tool: this.tool }); this._marks(); this.run();
  },
  /** Growing plants are only ever cut down after asking. Their seeds go back into the backpack. */
  async _cutDown(list) {
    const G = this.G, n = list.length; this.asking = list; this._marks(); let ok; try { ok = await G.ui.ask(n === 1 ? 'Cut this plant down?' : `Cut down ${n} plants?`, `${n === 1 ? 'It is' : 'They are'} still growing. You will get the seeds back, and the earth will be free for something else.`, [{ id: true, text: n === 1 ? 'Cut it down' : 'Cut them down' }, { id: false, text: 'Let them grow'.replace('them', n === 1 ? 'it' : 'them'), kind: 'plain' }], { icon: 'sickle' }); } finally { this.asking = null; this._marks(); }
    if (!ok) return; for (const i of list) this.q.push({ i, tool: 'cut' }); this._marks(); return this.run();
  },
  _marks() {
    const m = this.marks, cut = this.asking || (this.paint && !this.paint.list.length ? this.paint.cut : []), all = [...this.q.map((q) => [q.i, q.tool]), ...(this.paint?.list || []).map((i) => [i, this.tool]), ...cut.map((i) => [i, 'cut'])].slice(0, 240), M = (this._mm ??= new THREE.Matrix4()), c = (this._mc ??= new THREE.Color()); let n = 0;
    for (const [i, t] of all) { const o = this.T.obs[this.T.ob[i]], x = o ? o.cx : tx(i) + 0.5, z = o ? o.cz : tz(i) + 0.5; M.makeScale(o ? o.w : 1, 1, o ? o.d : 1).setPosition(x, this._y(x, z) + 0.13, z); m.setMatrixAt(n, M); m.setColorAt(n++, c.set(MARK[t] || '#8fd05a')); }
    m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  },
  cancel() { if (this.q.length) { this.q.length = 0; this._marks?.call(this); } this.stopped = true; },
  _spotBy(A, i) { const o = this.T.obs[this.T.ob[i]], x = o ? o.cx : tx(i) + 0.5, z = o ? o.cz : tz(i) + 0.5, R = o ? Math.max(o.w, o.d) / 2 + 0.55 : 0.75; return { x, z, R }; },
  async _reach(A, i) { const t = this._spotBy(A, i), d = Math.hypot(A.pos.x - t.x, A.pos.z - t.z); if (d > t.R + 0.35) { const k = t.R / Math.max(d, 0.01), wx = t.x + (A.pos.x - t.x) * k, wz = t.z + (A.pos.z - t.z) * k, g = this.G.world.grid, s = g.isFree(wx, wz) ? { x: wx, z: wz } : g.nearestFree(wx, wz, 2.5) || g.nearestFree(t.x, t.z, 3); if (!s) return false; const ok = await A.walkTo(s.x, s.z, { near: 0.16, speed: 5.4 }); if (!ok && A.distTo(t) > t.R + 1) return false; } await A.faceTo(t, 0.07); return true; },
  async run() {
    if (this.running) return; this.running = true; this.stopped = false; const G = this.G, P = G.player; if (G.companion.with && this.q.length >= 4 && G.partner.loc === 'out') this._helper(); let miss = 0;
    while (this.q.length && !this.stopped) { const j = this.q.shift(); this.cur = j; if (this.check(j.tool === 'pick' ? 'sickle' : j.tool, j.i) !== true) { this._marks(); continue; } if (!(await this._reach(P, j.i))) { if (this.stopped || ++miss > 2) break; continue; } if (this.stopped) break; miss = 0; await this._do(P, j.tool, j.i); this._marks(); }
    this.q.length = 0; this._marks(); this.running = false; this.cur = null; this._ring(); G.dirty = true;
  },
  /** The other bear starts at the far end of the job. */
  async _helper() { const G = this.G, p = G.partner; if (this.helping) return; this.helping = true; const was = G.companion.busy; G.companion.busy = true; p.keepAnim = false; let n = 0; while (this.q.length > 1 && !this.stopped) { const j = this.q.pop(); if (this.check(j.tool === 'pick' ? 'sickle' : j.tool, j.i) !== true) continue; if (!(await this._reach(p, j.i))) break; await this._do(p, j.tool, j.i); this._marks(); if (++n === 1 && rand() < 0.4) p.say(rand.pick(['[excited] You take that end, and I’ll start at this one!', '[wink] I’ll race you to the middle!', '[proud] My paws are just right for this job.'])); } G.companion.busy = was; this.helping = false; if (n > 5) p.emote('note'); },
  // ------------------------------------------------------------ the big button: whatever is in front of the bear
  _look() {
    const G = this.G, P = G.player; if (G.world.loc !== 'out' || G.world.zone !== 'home' || this.running || !G.state.started) { this.here = null; return; }
    const T = this.T, fx = P.pos.x + Math.sin(P.heading) * 0.75, fz = P.pos.z + Math.cos(P.heading) * 0.75; let best = null, bs = 0;
    for (const g of this.s.giants) { const d = Math.hypot(g.x + 1.5 - P.pos.x, g.z + 1.5 - P.pos.z); if (d < 2.3) { best = { heave: { k: 'g', x: g.x, z: g.z }, icon: g.c, label: 'Heave-ho!', x: g.x + 1.5, z: g.z + 1.5 }; bs = 99; } }
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const i = idx(fx + a, fz + b); if (i < 0) continue; const o = T.obs[T.ob[i]], x = tx(i) + 0.5, z = tz(i) + 0.5, d = Math.hypot(x - fx, z - fz); if (d > 1.25) continue; let c = null;
      const mine = this.tool !== 'paw' && this.check(this.tool, i) === true;
      if (this.isBig(i)) c = { s: 9.6, heave: { k: 'b', i }, icon: CROP_LIST[T.crop[i] - 1], label: 'Heave-ho!' }; else if (this.ripe(i)) c = { s: 9, tool: 'pick', icon: CROP_LIST[T.crop[i] - 1], label: 'Pick' }; else if (mine) c = { s: 7, tool: this.tool, icon: this._icon(this.tool), label: o ? OBS[o.kind].verb : { hoe: 'Dig', can: 'Water', seed: 'Plant', compost: 'Feed', sprinkler: 'Place', hammer: 'Flatten' }[this.tool] || 'Use' };
      else if (this.things.get(i)?.k === 'sp' && ['paw', 'sprinkler'].includes(this.tool)) c = { s: d < 0.65 ? 6.6 : 3, spr: 1, icon: this.things.get(i).p.k, label: 'Move sprinkler' }; else if (this.tool === 'sickle' && this.check('cut', i) === true) c = { s: 5, tool: 'cut', icon: 'sickle', label: 'Cut down' };
      else if (T.crop[i] && !T.wet[i] && (this.tool === 'paw' || this.tool === 'can')) c = { s: 5, tool: 'can', icon: 'can', label: 'Water' }; else if (o && this.tool === 'paw') { const O = OBS[o.kind]; c = { s: 4, tool: O.tool, icon: O.tool, label: O.verb }; } else if (this.s.flowers[i] && this._bloom(this.s.flowers[i]) && this.tool === 'paw') c = { s: 3, flower: 1, icon: `${this.s.flowers[i].f}_${this.s.flowers[i].c}`, label: 'Pick flower' };
      if (c && (c.s = c.s - d) > bs) { bs = c.s; best = { ...c, i, x: o ? o.cx : x, z: o ? o.cz : z }; }
    }
    this.here = best; if (best) { this.spot.x = best.x; this.spot.z = best.z; this.spot.r = 2.2; }
  },
  async _actHere() {
    const h = this.here, G = this.G; if (!h || this.running) return; if (h.heave) return G.heave.begin(h.heave); if (h.spr) return this.moveSprinkler(h.i); if (h.tool === 'cut') return this._cutDown([h.i]);
    if (h.flower) { const f = this.s.flowers[h.i], P = G.player; await P.faceTo(h); await P.play('harvest', { dur: 0.35 }); if (!f || !this._bloom(f)) return; G.audio.sfx('harvest'); G.add(`${f.f}_${f.c}`, 1); f.a = 1; this._show(h.i); this._pop('fl' + h.i); G.save(); return; }
    const c = this.check(h.tool === 'pick' ? 'sickle' : h.tool, h.i); if (typeof c === 'string') { G.audio.sfx('nope'); return G.player.say(c); } if (c !== true) return;
    let list = [h.i]; if (h.tool === 'pick' || h.tool === 'can') { const ok = (j) => (h.tool === 'pick' ? this.ripe(j) && !this.isBig(j) : this.T.crop[j] && !this.T.wet[j]), seen = new Set(list); for (let k = 0; k < list.length && list.length < 64; k++) for (const [a, b] of around8) { const j = idx(tx(list[k]) + a, tz(list[k]) + b); if (j >= 0 && !seen.has(j) && ok(j)) { seen.add(j); list.push(j); } } const out = [], left = list.slice(); let x = tx(h.i), z = tz(h.i); while (left.length) { let bi = 0, bd = 1e9; left.forEach((j, n) => { const d = Math.hypot(tx(j) - x, tz(j) - z); if (d < bd) { bd = d; bi = n; } }); const j = left.splice(bi, 1)[0]; out.push(j); x = tx(j); z = tz(j); } list = out; }
    for (const i of list) this.q.push({ i, tool: h.tool }); this._marks(); return this.run();
  },
  /** Two bears have pulled it up: into the backpack with it. → {id, n} or null if it was gone already. perfect: not one slip. */
  heaved(t, perfect) {
    const G = this.G, T = this.T; let id, n, got; this.dirty = true;
    if (t.k === 'g') { const g = this.s.giants.find((q) => q.x === t.x && q.z === t.z); if (!g) return null; id = g.c; this.s.giants.splice(this.s.giants.indexOf(g), 1); const k = 'gi' + g.x + '_' + g.z; this.giantKeys.delete(k); G.world.grid.unblock(k); this.pool.drop(k); for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) T.giant[idx(g.x + a, g.z + b)] = 0; got = [[':2', perfect ? 12 : 9], ['', 6]]; G.stat('giants'); }
    else { if (!this.isBig(t.i)) return null; id = CROP_LIST[T.crop[t.i] - 1]; delete this.s.big[t.i]; T.crop[t.i] = 0; T.age[t.i] = 0; T.wild[t.i] = 0; T.feed[t.i] = 0; this._show(t.i); got = [[':2', perfect ? 3 : 1], [':1', 2], ['', 2]]; }
    n = 0; for (const [q, k] of got) { G.add(id + q, k, { quiet: true }); n += k; } G.stat('harvested', n); G.stat('heaves'); G.bus.emit('harvest', id, id + ':2', n); G.save(true); return { id, n };
  },
  // ------------------------------------------------------------ night and morning
  night(G, news) {
    const T = this.T, wetDay = G.time.wet, fresh = []; this.dirty = true; for (const i in this.s.big) if (!this.ripe(+i)) delete this.s.big[i];
    for (let i = 0; i < SIZE; i++) { const c = T.crop[i]; if (!c) continue; const C = CROPS[CROP_LIST[c - 1]]; if ((T.wet[i] || (wetDay && !isBed(tx(i), tz(i)))) && T.age[i] < C.days && ++T.age[i] === C.days && WHOPPERS[C.id] && !T.wild[i]) fresh.push(i); }
    // Now and then one of the larger crops keeps on growing all night. If none has for some days, it is time for one.
    let more = fresh.filter(() => rand() < 0.07).slice(0, 2); if (!more.length && fresh.length && G.time.day - this.s.bigday >= 4) more = [rand.pick(fresh)]; for (const i of more) { const id = CROP_LIST[T.crop[i] - 1]; this.s.big[i] = 1; this.s.bigday = G.time.day; const text = `One ${oneOf(id)} has grown enormous! It will take both of you to pull it up.`, twin = news.find((q) => q.text === text); if (twin) twin.text = 'Two crops have grown enormous! It will take both of you to pull them up.'; else news.push({ icon: id, text }); }
    for (let z = 0; z < 62; z++) for (let x = 0; x < 62; x++) { const c = T.crop[idx(x, z)], C = c && CROPS[CROP_LIST[c - 1]]; if (!C?.giant) continue; let ok = true; for (let b = 0; b < 3 && ok; b++) for (let a = 0; a < 3 && ok; a++) { const j = idx(x + a, z + b); ok = T.crop[j] === c && this.ripe(j); } if (ok && rand() < 0.1) { for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) { const j = idx(x + a, z + b); T.crop[j] = 0; T.age[j] = 0; T.giant[j] = 1; delete this.s.big[j]; this._show(j); } const g = { x, z, c: C.id }; this.s.giants.push(g); this._showGiant(g); news.push({ icon: C.id, text: `Goodness! Something enormous has grown in the night!` }); } }
    const born = []; for (const k in this.s.flowers) { const f = this.s.flowers[k]; f.a = Math.min(9, f.a + 1); if (!this._bloom(f)) continue; for (const [a, b] of around8.slice(0, 2)) { const j = idx(tx(+k) + a, tz(+k) + b), o = this.s.flowers[j]; if (o && o.f === f.f && this._bloom(o) && o.c !== f.c && rand() < 0.14) { const free = around8.map(([u, v]) => idx(tx(+k) + u, tz(+k) + v)).filter((q) => q >= 0 && this.isClear(tx(q), tz(q)) && T.site[q] === 0); if (free.length) born.push([rand.pick(free), f.f, MIXCOL[[f.c, o.c].sort().join()] || rand.pick([f.c, o.c])]); } } }
    for (const [i, f, c] of born) if (!this.s.flowers[i]) { this.s.flowers[i] = { f, c, a: 1 }; this.things.set(i, { k: 'fl' }); } if (born.length) news.push({ icon: `${born[0][1]}_${born[0][2]}`, text: 'A new flower has seeded itself.' }); this._weeds(G, news);
    let sum = 0, n = 0; for (const k in this.s.crate) { sum += sellPrice(k) * this.s.crate[k]; n += this.s.crate[k]; } if (n) { if (G.charms?.owns('luckybutton')) sum = Math.round(sum * 1.1); this.s.crate = {}; G.earn(sum, 'crate'); news.push({ icon: 'crate', text: `Your crate sold ${plural(n, 'thing')} in the night for ${sum} buttons.` }); }
  },
  /** Ground that nobody uses goes wild again, little by little. Winter gives everybody a rest from it. */
  _weeds(G, news) {
    if (G.time.season === 3) return; const { fresh, thick } = growWeeds(this, G.dayRng('weeds'), G.time.wet), s = this.s, day = G.time.day;
    if (thick.length && day - s.weedy >= 5) { s.weedy = day; news.push({ icon: 'sickle', text: `The weeds in ${plot(thick[0]).name} have grown into a thick bush. A sickle will soon clear it.` }); } else if (fresh && !s.weedy) { s.weedy = day; news.push({ icon: 'sickle', text: 'A few weeds have popped up on the ground you aren’t using. Cut them while they’re small, or they will slowly grow into thick bushes.' }); }
  },
  morning(G, news, { newSeason } = {}) {
    const T = this.T; T.wet.fill(0); this.s.used = {};
    if (newSeason) { let n = 0; for (let i = 0; i < SIZE; i++) { const c = T.crop[i]; if (!c) continue; const C = CROPS[CROP_LIST[c - 1]]; if (C.season === G.time.season || C.glass || isBed(tx(i), tz(i))) continue; if (this.ripe(i)) G.add(C.id, this.isBig(i) ? 5 : 1, { quiet: true }); else G.add(C.id + '_seed', 1, { quiet: true }); G.add('compost', 1, { quiet: true }); delete this.s.big[i]; T.crop[i] = 0; T.age[i] = 0; T.wild[i] = 0; n++; } if (n) news.push({ icon: 'compost', text: `${plural(n, 'old plant')} were tidied into your backpack as seeds and compost.` }); }
    if (G.time.wet) for (let i = 0; i < SIZE; i++) if (T.soil[i] && !isBed(tx(i), tz(i))) T.wet[i] = 1; for (const p of this.s.spr) this._sprinkle(p, true);
    const f = this.s.trees.filter((t) => this._fruit(t)).length; if (f) news.push({ icon: 'apple', text: `${plural(f, 'tree has', 'trees have')} ripe fruit ready for picking.` }); this.refreshAll(); this._herbs(); this.dirty = true;
  },
  /** Pick a sprinkler up again, or put the other kind in its place. Always asks first. */
  async moveSprinkler(i) {
    const G = this.G, P = G.player, find = () => this.s.spr.find((q) => q.i === i), p = find(); if (!p || this.running || this.moving) return; this.moving = true;
    try {
      if (!(await this._reach(P, i)) || !find()) return; const k = p.k, other = k === 'sprinkler1' ? 'sprinkler2' : 'sprinkler1', nm = (q) => item(q).name.toLowerCase(), can = G.count(other) > 0;
      const a = await G.ui.ask('Move this sprinkler?', `You can pick up the ${nm(k)} and put it down somewhere else.${can ? ` Or you can swap it for your ${nm(other)}.` : ''} Nothing planted around it will be harmed.`, [{ id: 'up', text: 'Pick it up' }, ...(can ? [{ id: 'swap', text: `Swap for ${nm(other)}`, kind: 'plain' }] : []), { id: null, text: 'Leave it here', kind: 'plain' }], { icon: k }); if (!a) return;
      const q = find(); if (!q || q.k !== k) return P.say('[surprised] Oh! Somebody has moved it already.'); if (a === 'swap' && !G.take(other)) return; await P.play('plant', { dur: 0.35 }); if (!find()) { if (a === 'swap') G.add(other, 1, { quiet: true }); return; }
      this.s.spr.splice(this.s.spr.indexOf(find()), 1); this.things.delete(i); G.audio.sfx('pickup'); this.dirty = true;
      if (a === 'swap') { const n = { i, k: other }; this.s.spr.push(n); this.things.set(i, { k: 'sp', p: n }); this._show(i); this._pop('sp' + i); this._sprinkle(n); G.audio.sfx('build'); }
      else { this._show(i); this.sprKind = k; } G.add(k, 1); if (a === 'up') { this.setTool('sprinkler'); G.ui.toast('Tap the ground where you would like it to go', k); } this._ring(); G.save();
    } finally { this.moving = false; }
  },
  /** How many plants still have some growing to do? */
  growing() { let n = 0; for (let i = 0; i < SIZE; i++) if (this.T.crop[i] && !this.ripe(i)) n++; return n; },
  hungrySoil() { let n = 0; for (let i = 0; i < SIZE; i++) if (this.T.soil[i] && !this.T.feed[i]) n++; return n; },
  /** Moon dust: everything planted is a day older. → how many */
  growAll() { const T = this.T; let n = 0; for (let i = 0; i < SIZE; i++) if (T.crop[i] && !this.ripe(i)) { T.age[i]++; this._show(i); if (n++ < 24) { this._pop('cr' + i); this._burst(tx(i) + 0.5, 0.5, tz(i) + 0.5, ['#fff3a8', '#c9b8ff'], 3); } } this.dirty = true; return n; },
  /** Star compost: feeds up to max patches, the planted ones first. → how many */
  feedAll(max) { const T = this.T; let n = 0; for (const planted of [true, false]) for (let i = 0; i < SIZE && n < max; i++) if (T.soil[i] && !T.feed[i] && !!T.crop[i] === planted) { T.feed[i] = 1; this._show(i); n++; } this.dirty = true; return n; },
  _sprinkle(p, quiet) { if (!quiet) (this.fresh ??= new Map()).set(p.i, 4); const R = p.k === 'sprinkler2' ? 2 : 1, x = tx(p.i), z = tz(p.i); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const j = idx(x + a, z + b); if (j >= 0 && this.T.soil[j]) { this.T.wet[j] = 1; if (!quiet) this._show(j); } } if (!quiet) this._drops(x + 0.5, z + 0.5, 2); },
  // ------------------------------------------------------------ herbs, compost, keepsakes
  herbsReady() { return HERBS.filter((h) => this.s.herbs[h] !== undefined && this.G.time.day - this.s.herbs[h] >= 2); },
  _herbs() { HERBS.forEach((h, n) => { const id = 'hb' + h, d = this.s.herbs[h], p = HERB_SPOT[n]; if (d === undefined) this.pool.drop(id); else { const x = HERB_AT.x + p.x, z = HERB_AT.z + p.z; this.pool.put(id, `hb_${h}${this.G.time.day - d >= 2 ? 1 : 0}`, { x, z, y: this._y(HERB_AT.x, HERB_AT.z) + p.y, s: 1.35 }); } }); },
  async _herbAct() { const G = this.G, P = G.player, r = this.herbsReady(); await P.faceTo(HERB_AT); if (r.length) { G.audio.sfx('harvest'); await P.play('harvest', { dur: 0.5 }); for (const h of r) { G.add(h, 2); this.s.herbs[h] = G.time.day; } } else { const h = HERBS.find((q) => this.s.herbs[q] === undefined && G.count(q + '_plant')); if (!h) return; G.take(h + '_plant'); G.audio.sfx('plant'); await P.play('plant', { dur: 0.5 }); this.s.herbs[h] = G.time.day; G.ui.toast(`${item(h).name} is planted`, h); } this._herbs(); G.save(); },
  async _heap() { const G = this.G; const k = await G.ui.pickItem({ title: 'What would you like to put on the compost heap?', filter: (q) => ['fibre'].includes(q) || (['crop', 'forage', 'fish', 'flower', 'herb'].includes(item(q).cat) && !hasTag(q, 'shell') && !hasTag(q, 'material')), empty: 'Fibre, spare crops and leaves will all turn into lovely compost.' }); if (!k) return; const per = k === 'fibre' ? 3 : 1, n = Math.min(10, Math.floor(G.state.inv[k] / per)); if (!n) return G.player.say('[think] Three bits of fibre will make one heap of compost.'); G.take(k, n * per); G.audio.sfx('plant'); G.player.play('plant', { dur: 0.7 }); G.add('compost', n); },
  async _plotDone(id) {
    const G = this.G, K = KEEPSAKES[id], p = plot(id); this.s.done[id] = G.time.day; G.bus.emit('plotdone', id); G.save(true); if (!K) { G.ui.toast(`Hooray, ${p.name} is all clear!`, 'star'); G.audio.sfx('fanfare'); return; } this.cancel(); await G.sched.wait(0.4); G.lock('keep'); G.time.hold('keep'); G.companion.busy = true; this.s.keep[id] = G.time.day;
    const o = this._keepsake(id), h = o.position.y; o.position.y = h - 1.6; G.audio.sfx('sparkle'); await G.cam.shot({ x: K.x, y: 0.9, z: K.z, yaw: G.cam.yaw, pitch: 0.36, dist: 6.5 }, 1.4); await G.sched.tween(1.1, (k) => { o.position.y = h - 1.6 * (1 - k); }); this._burst(K.x, 0.5, K.z, ['#ffd24a', '#ffffff', '#f79ac0'], 26); G.audio.sfx('fanfare'); G.stamp('keepsakes', id); await G.sched.wait(0.5);
    await G.ui.card({ title: K.name, text: `${p.name} is clear, and look what was sleeping here. ${K.lines.map((l) => l).join(' ')}`, sub: 'Old Tansy', icon: 'keep_' + id, button: 'Lovely!' }); G.cam.release(); G.unlock('keep'); G.time.release('keep'); G.companion.busy = false; G.bus.emit('keepsake', id); G.save(true);
  },
  _keepsake(id) { if (this.keepObj[id]) return this.keepObj[id]; const G = this.G, K = KEEPSAKES[id], o = keepsakeModel(id); o.position.set(K.x, this._y(K.x, K.z), K.z); this.group.add(o); this.keepObj[id] = o; G.world.grid.block('keep' + id, { x: K.x, z: K.z, r: Math.min(K.w, K.d) * 0.36 }); G.world.addSpot({ id: 'keep' + id, x: K.x, z: K.z, r: 2, h: 1, icon: 'keep_' + id, label: K.use, act: () => this._useKeep(id) }); return o; },
  async _useKeep(id) {
    const G = this.G, P = G.player, K = KEEPSAKES[id], o = this.keepObj[id], pt = o.userData.parts, first = !this.s.used[id], spin = (part, ax, amp, dur, f) => part && G.sched.tween(dur, (k) => { part.rotation[ax] = f === 'spin' ? amp * k : Math.sin(k * dur * 3.2) * amp * (1 - k); }, (t) => t); this.s.used[id] = 1; await P.faceTo(K);
    const say = (l) => P.say(rand.pick(l));
    switch (id) {
      case 'orchard': { const y = P.lift; P.pos.x = K.x; P.pos.z = K.z + 0.05; P.heading = 0; P.keepAnim = true; P.play('sit'); G.lock('swing'); G.audio.sfx('whoosh'); await G.sched.tween(5, (k) => { const a = Math.sin(k * 5 * 2.6) * 0.42 * Math.sin(k * Math.PI); pt.swing.rotation.x = a; P.lift = 0.5 + (1 - Math.cos(a)) * 1.9; P.pos.z = K.z + 0.05 - Math.sin(a) * 1.9; }, (t) => t); P.keepAnim = false; P.lift = y || 0; P.pos.z = K.z + 1.1; P.idle(); G.unlock('swing'); P.emote('happy'); G.partner.say('[excited] My turn next! My turn next!'); break; }
      case 'garden': { G.audio.sfx('sparkle'); const n = 14 - G.time.dayOfSeason; say([n ? `[think] The sundial says there are ${plural(n, 'more day')} of this season left.` : '[excited] It’s the last day of the season. Tomorrow something new begins!']); break; }
      case 'bees': G.audio.sfx('sparkle'); spin(pt.crank, 'x', 12, 2, 'spin'); spin(pt.spin, 'y', 18, 9, 'spin'); G.audio.tune?.('musicbox'); P.play('happy', { dur: 4 }); if (P.distTo(G.partner) < 9) G.partner.play('happy', { dur: 4 }); break;
      case 'stable': { G.lock('rock'); P.pos.x = K.x; P.pos.z = K.z; P.heading = 0; P.lift = 0.72; P.keepAnim = true; P.play('ride'); await G.sched.tween(4.5, (k) => { const a = Math.sin(k * 22) * 0.2 * Math.sin(k * Math.PI); pt.rock.rotation.x = a; P.root.rotation.x = a; }, (t) => t); P.root.rotation.x = 0; P.lift = 0; P.keepAnim = false; P.pos.x = K.x + 1.1; P.idle(); G.unlock('rock'); G.audio.sfx('pony'); say(['[excited] Faster, Thunderhoof, faster!', '[laugh] We galloped and galloped, and went nowhere at all. Beautifully!']); break; }
      case 'workshop': if (first) { G.audio.sfx('pickup'); G.add('compost', 2); say(['[happy] Lovely crumbly leaves! They’ll make good compost.', '[surprised] It has filled itself up again! What a kind barrow.']); } else say(['[think] It’s empty for now. I’ll look again tomorrow.']); break;
      case 'pond': G.audio.sfx('frog'); this._burst(K.x, 1.2, K.z, ['#ffd24a', '#a5e2f3'], 10); if (first) { G.add(rand.pick(['cockle', 'wildseeds', 'fibre', 'feather', 'acorn']), 1); } say(['[shy] I wished for a biscuit. Please don’t tell anyone.', '[happy] I wished for the very same thing as yesterday.', '[wink] My wish is a secret. But it rhymes with soup.']); break;
      case 'barn': { spin(pt.spin, 'y', 12.56, 2.4, 'spin'); G.audio.sfx('hen'); await G.sched.wait(1.6); const w = G.time.weatherOn(G.time.day + 1); G.ui.bubble(P, { sun: '[happy] The weather hen says it will be sunny tomorrow.', rain: '[happy] She says rain tomorrow. The plants will cheer!', breeze: 'A breezy one tomorrow.', storm: 'A storm tomorrow! Blankets ready.', haze: '[sleepy] She says it will be warm and hazy tomorrow.', snow: '[excited] She says snow tomorrow! Real snow!', fog: '[think] She says it will be foggy tomorrow, so we’d better bring a lantern.' }[w] || '[think] She’s still having a think about tomorrow.'); break; }
      case 'coop': spin(pt.sails, 'z', 25, 6, 'spin'); G.audio.sfx('whoosh'); break;
      case 'long': spin(pt.spin, 'z', 0.25, 2); G.ui.bubble({ pos: { x: K.x, y: 0, z: K.z }, headTop: (v) => v.set(K.x, 2.4, K.z), id: 'turnip', name: 'Sir Turnip', loc: 'out' }, rand.pick(['[laugh] The crows send their very best wishes, Sir Turnip.', '[happy] I’ve stood next to far worse things than a turnip.', '[happy] It’s lovely weather for a bit of straw, isn’t it?', 'A bow? How kind. I cannot bend.'])); P.play('wave', { dur: 1 }); break;
      case 'stony': G.kitchen?.open?.('oven', [], true); break;
      case 'glass': spin(pt.spin, 'y', 9, 4, 'spin'); G.audio.sfx('splash'); this._drops(K.x, K.z, 3); P.play('happy', { dur: 1.4 }); G.bus.emit('splash'); say(['[surprised] Ooh, that’s cold! Very cold! Do it again!', '[laugh] Splash! Now both my ears are soaking.']); break;
      case 'bramble': { const w = rand() < 0.5; await G.partner.walkTo(K.x + 1.2, K.z + 0.5); P.play('think', { dur: 2.2 }); await G.partner.play('think', { dur: 2.2 }); G.audio.sfx('tick'); (w ? P : G.partner).play('happy', { dur: 1.6 }); G.partner.say(w ? '[happy] You win! Though I was only being polite, you know.' : '[proud] I win! I counted every move on my paws.'); G.stat('chequers'); break; }
      case 'sunny': spin(pt.swing, 'x', 0.6, 3.2); G.audio.sfx('bell'); G.sched.after(1.1, () => G.audio.sfx('bell')); G.partner.emote('happy'); break;
      case 'well': if (!first) { say(['[think] Only one wish a day. That’s the rule of the well.']); break; } if (!G.pay(1, 'wish')) { say(['[sad] I need one button to make a wish.']); break; } G.audio.sfx('plop'); await G.sched.wait(0.9); { const r = rand(); if (r < 0.12) { G.audio.sfx('sparkle'); G.add('crystal', 1); } else if (r < 0.45) G.earn(rand.int ? rand.int(10, 40) : 25, 'wish'); else G.add(rand.pick(['wildseeds', 'ore', 'penny', 'compost']), 1); } say(['[surprised] It’s paying me back!', '[love] Thank you so much, dear old well.']); break;
    } G.save();
  },
  // ------------------------------------------------------------ small movements
  _pop(id) { const G = this.G; G.sched.tween(0.32, (e, k) => this.pool.pose(id, k >= 1 ? null : { s: 0.35 + 0.65 * k + Math.sin(k * Math.PI) * 0.28 }), (t) => t); },
  _wobble(id) { const a = rand() < 0.5 ? 1 : -1; this.G.sched.tween(0.3, (e, k) => this.pool.pose(id, k >= 1 ? null : { rz: Math.sin(k * 16) * 0.12 * (1 - k) * a, sy: 1 - Math.sin(k * Math.PI) * 0.08 }), (t) => t); },
  _vanish(id) { this.G.sched.tween(0.26, (e, k) => { if (k >= 1) this.pool.drop(id); else this.pool.pose(id, { s: 1 - k * 0.85, ry: k * 1.4, dy: k * 0.18 }); }, (t) => t); },
  _burst(x, y, z, cols, n = 6) { const h = this._y(x, z); for (let i = 0; i < n && this.chipList.length < 88; i++) { const a = rand() * 6.283, v = 0.7 + rand() * 1.5; this.chipList.push({ x, y: h + y, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 1.8 + rand() * 2.2, t: 0, life: 0.5 + rand() * 0.4, r: rand() * 6, c: rand.pick(cols), s: 0.7 + rand() * 0.9 }); } },
  _drops(x, z, k = 1) { const h = this._y(x, z); for (let i = 0; i < 9 * k && this.chipList.length < 88; i++) { const a = rand() * 6.283, v = rand() * 0.9 * k; this.chipList.push({ x, y: h + 0.75, z, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 0.6 + rand() * 0.6, t: -rand() * 0.18, life: 0.5, r: 0, c: '#8fd0f2', s: 0.55 }); } },
  /** Turning arcs of water: from six until nine on a dry morning, and for a moment when a sprinkler has just been put down. */
  _spray(G, dt) {
    const S = this.spray, at = G.player.pos, morning = G.time.min < 540 && !G.time.wet, now = this.fresh; if (now) for (const [i, t] of now) if (t <= dt) now.delete(i); else now.set(i, t - dt); let n = 0; this.sprT = (this.sprT || 0) + dt;
    if (morning || now?.size) {
      const M = (this._sm ??= new THREE.Matrix4()), t = this.sprT, near = this.s.spr.filter((p) => (morning || now.has(p.i)) && Math.hypot(tx(p.i) - at.x, tz(p.i) - at.z) < 26).slice(0, 10);
      for (const p of near) { const big = p.k === 'sprinkler2', arms = big ? 4 : 2, R = big ? 2.5 : 1.5, per = G.state.settings.calm ? 6 : 14, x = tx(p.i) + 0.5, z = tz(p.i) + 0.5, y = this._y(x, z) + 0.42, top = big ? 0.75 : 0.5; for (let a = 0; a < arms; a++) for (let j = 0; j < per; j++) { const f = (t * 0.9 + j / per) % 1, ang = (t - f * 1.1) * 1.7 + (a / arms) * 6.283 + p.i, r = R * f, s = 0.6 + 0.7 * f; M.makeScale(s, s, s).setPosition(x + Math.cos(ang) * r, y + top * 4 * f * (1 - f) - 0.36 * f * f, z + Math.sin(ang) * r); S.setMatrixAt(n++, M); } }
      if (near.length && (this.sprS = (this.sprS || 0) - dt) <= 0) { const d = Math.min(...near.map((p) => Math.hypot(tx(p.i) - at.x, tz(p.i) - at.z))); this.sprS = 2.2; if (d < 9) G.audio.sfx('water', { vol: 0.16 * (1 - d / 10), rate: 1.3 }); }
    } S.count = n; S.visible = n > 0; if (n) S.instanceMatrix.needsUpdate = true;
  },
  update(G, dt) {
    if (G.world.loc !== 'out') return; const P = G.player; if (this.running && !this.stopped && G.input.move.mag > 0) this.cancel();
    this.lt = (this.lt || 0) - dt; if (this.lt <= 0) { this.lt = 0.12; this._look(); } this._spray(G, dt); if (this.marks.visible) markMat.uniforms.t.value += dt; if (P.loc === 'out' || G.world.loc === 'out') this.pool.update(G.camera);
    if (this.chipList.length || this.chips.count) { const M = (this._cm ??= new THREE.Matrix4()), Q = (this._cq ??= new THREE.Quaternion()), E = (this._ce ??= new THREE.Euler()), V = (this._cv ??= new THREE.Vector3()), S = (this._cs ??= new THREE.Vector3()), C = (this._cc ??= new THREE.Color()); let n = 0; this.chipList = this.chipList.filter((c) => (c.t += dt) < c.life); for (const c of this.chipList) { if (c.t > 0) { c.vy -= 9 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; } const s = c.s * (1 - clamp(c.t / c.life) ** 2); M.compose(V.set(c.x, c.y, c.z), Q.setFromEuler(E.set(c.r + c.t * 9, c.t * 7, 0)), S.set(s, s, s)); this.chips.setMatrixAt(n, M); this.chips.setColorAt(n++, C.set(c.c)); } this.chips.count = n; this.chips.instanceMatrix.needsUpdate = true; this.chips.instanceColor.needsUpdate = true; }
  },
  // ------------------------------------------------------------ tool ring
  _icon(t) { return t === 'seed' ? (this.G.count(this.s.seed) ? this.s.seed : 'seedbag') : t === 'sprinkler' ? this._spr() : t; },
  _ring() {
    const G = this.G; if (!G.ui) return; if (G.world.loc !== 'out' || (G.world.zone && G.world.zone !== 'home') || !G.state.started) { G.ui.setRing([], null, () => {}); if (this.tool !== 'paw') { this.tool = 'paw'; } return; } const S = this.s; if (!G.count(S.seed)) { const k = Object.keys(G.state.inv).find((q) => hasTag(q, 'seed') || hasTag(q, 'sapling')); if (k) S.seed = k; }
    const list = [{ id: 'paw', icon: 'paw', name: 'Walk' }, { id: 'hoe', icon: 'hoe', name: 'Hoe' }, { id: 'seed', icon: this._icon('seed'), name: 'Seeds', n: G.count(S.seed) || undefined }, { id: 'can', icon: 'can', name: 'Water' }, { id: 'sickle', icon: 'sickle', name: 'Sickle' }, { id: 'axe', icon: 'axe', name: 'Axe' }, { id: 'hammer', icon: 'hammer', name: 'Hammer' }]; if (G.count('compost')) list.push({ id: 'compost', icon: 'compost', name: 'Compost', n: G.count('compost') }); const sp = G.count('sprinkler1') + G.count('sprinkler2'); if (sp) list.push({ id: 'sprinkler', icon: this._spr(), name: 'Sprinkler', n: sp }); if (!list.some((t) => t.id === this.tool)) this.tool = 'paw'; this.list = list; G.ui.setRing(list, this.tool, (id) => this.pick(id));
  },
  async pick(id) { const G = this.G; if (id === 'seed') { const kinds = Object.keys(G.state.inv).filter((k) => hasTag(k, 'seed') || hasTag(k, 'sapling')); if (!kinds.length) { G.audio.sfx('nope'); return G.player.say('[sad] We have no seeds left just now. Pim sells plenty in the village.'); } if (kinds.length > 1 && (this.tool === 'seed' || !G.count(this.s.seed))) { const k = await G.ui.pickItem({ title: 'What would you like to plant?', filter: (q) => kinds.includes(q) }); if (k) this.s.seed = k; } } if (id === 'sprinkler' && this.tool !== id && G.count('sprinkler1') && G.count('sprinkler2')) { const k = await G.ui.pickItem({ title: 'Which sprinkler would you like to put down?', filter: (q) => hasTag(q, 'sprinkler') }); if (!k) return; this.sprKind = k; } this.setTool(this.tool === id && id !== 'seed' ? 'paw' : id); if (id !== 'paw' && this.tool === id) G.player.play({ hoe: 'hoe', can: 'water', sickle: 'sickle', axe: 'chop', hammer: 'hammer' }[id] || 'plant', { dur: 0.4 }); },
  _key(e) { const m = /^Digit([1-9])$/.exec(e.code); if (m && !this.G.locked && this.list && this.G.world.zone === 'home' && this.G.world.loc === 'out') { const t = this.list[+m[1] - 1]; if (t) { this.pick(t.id); return true; } } return false; },
  // ------------------------------------------------------------ crate and backpack
  openCrate() {
    const G = this.G, can = (k) => item(k).sell > 0 && !['key', 'story'].includes(item(k).cat); const w = G.ui.window({ title: 'The selling crate', icon: 'crate', width: 1000, full: true, body: (b) => {
      const C = this.s.crate, sum = () => Object.entries(C).reduce((a, [k, n]) => a + sellPrice(k) * n, 0), mv = (k, n, out) => { const have = out ? C[k] || 0 : G.state.inv[k] || 0; n = Math.min(n, have); if (n < 1) return; if (out) { C[k] -= n; if (!C[k]) delete C[k]; G.add(k, n, { quiet: true }); } else { G.take(k, n); C[k] = (C[k] || 0) + n; } G.audio.sfx('pop'); draw(); G.save(); };
      const side = (src, out) => { const keys = Object.keys(src).filter((k) => src[k] > 0 && can(k)); if (!keys.length) return el('div.empty', { text: out ? 'Tap the things on the left to pop them into the crate.' : 'You have nothing to sell just now.' }); return el('div.grid', { style: { '--tile': '104px' } }, keys.sort((a, p) => (item(a).cat < item(p).cat ? -1 : 1)).map((k) => { const t = G.ui.tile(k, { n: src[k], price: sellPrice(k), onclick: () => mv(k, all ? 999 : 1, out) }); return t; })); };
      let all = this._all ?? false; const sw = el('button.btn.small.plain', { onclick: () => { all = this._all = !all; draw(); } }); const draw = () => { sw.textContent = all ? 'Moving: all at once' : 'Moving: one at a time'; const t = b.scrollTop; b.replaceChildren(el('p', { text: 'Everything in the crate is sold while you sleep, and your buttons arrive in the morning.', style: { margin: '0 0 10px' } }), el('div.crates', {}, el('div', {}, el('h3', { text: 'Backpack' }), side(G.state.inv, false)), el('div', {}, el('h3', { text: `In the crate: ${sum()} buttons` }), side(C, true)))); b.scrollTop = t; }; draw(); G.sched.after(0, () => w.setFoot?.([sw]));
    } });
  },
  openBag() {
    const G = this.G; if (G.locked && !G.ui.wins.length) return; const ORDER = [['seed', 'Seeds'], ['crop', 'Crops'], ['dish', 'Dishes'], ['pantry', 'Kitchen cupboard'], ['herb', 'Herbs'], ['flower', 'Flowers'], ['fish', 'Fish'], ['forage', 'Nature finds'], ['shell', 'Shells'], ['animal', 'From the animals'], ['farm', 'Farm things'], ['material', 'Building things'], ['gift', 'Gifts'], ['charm', 'Night market wonders'], ['key', 'Special']];
    const w = G.ui.window({ title: 'Backpack', icon: 'backpack', width: 980, full: true, body: (b) => { let sel = null; const d = el('div.row.bagd'); const list = el('div'); const show = (k) => { sel = k; const it = item(k), q = G.state.inv[k] || 0; const food = G.kitchen?.eat && (it.cat === 'dish' || hasTag(k, 'fruit') || hasTag(k, 'bread')); d.replaceChildren(ico(k, 'pic'), el('div.grow', {}, el('b', { text: `${itemName(k)}${q > 1 ? ' x ' + q : ''}` }), el('p', { text: `${it.desc || ''} ${it.sell ? `It sells for ${sellPrice(k)} buttons.` : ''}`.trim() })), food ? el('button.btn.small', { onclick: async () => { w.close(); await G.kitchen.eat(k); } }, 'Eat it') : it.cat === 'charm' ? el('button.btn.small', { onclick: async () => { w.close(); await G.charms.use(k); } }, 'Use it') : hasTag(k, 'seed') || hasTag(k, 'sapling') ? el('button.btn.small', { onclick: () => { this.s.seed = k; w.close(); this._ring(); if (G.world.zone === 'home') this.setTool('seed'); } }, 'Plant this') : ''); };
      const keys = Object.keys(G.state.inv).filter((k) => G.state.inv[k] > 0); for (const [cat, name] of ORDER.concat([['', 'Other']])) { const ks = keys.filter((k) => (cat ? item(k).cat === cat : !ORDER.some((o) => o[0] === item(k).cat))); if (ks.length) list.append(el('h3.bagh', { text: name }), el('div.grid', { style: { '--tile': '108px' } }, ks.map((k) => G.ui.tile(k, { n: G.state.inv[k], onclick: () => { G.audio.sfx('tap'); show(k); } })))); }
      if (!keys.length) list.append(el('div.empty', { text: 'Your backpack is empty, but the valley will soon fill it up for you.' })); else { d.append(el('div.grow', {}, el('p', { text: 'Tap anything to find out what it is. Your backpack never gets too full.' }))); b.append(d); } const on = G.charms?.active() || []; if (on.length) b.append(el('p.bagon', {}, ...on.flatMap((k) => [ico(k), el('span', { text: `${itemName(k)} is working today` })]))); b.append(list); void sel; } });
  },
};
void rng; void plotAt; void listText; void qualityOf; void baseId; void icon; void FLOWERS;
