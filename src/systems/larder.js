// Putting things away at home: the icebox and the kitchen cupboards for food, chests and dressers for everything else.
// What is inside belongs to the home and not to one piece, so nothing is lost when a piece is moved, swapped or put into storage.
import { el, addCSS, plural } from '../core/util.js';
import { item, itemName, hasTag, CROPS } from '../data/items.js';
import { FURN } from '../data/furniture.js';
addCSS(`.lar{display:grid;grid-template-columns:1fr 1fr;gap:18px}.lar>div{background:#fffdf6;border-radius:24px 18px 26px 18px;box-shadow:inset 0 0 0 3px var(--cream3);padding:12px 14px;min-height:200px}.lar h3{margin:0 0 4px;font-size:22px}.lar h4{margin:12px 2px 6px;font:700 18px/1.2 'Baloo 2';color:var(--cocoa2)}@media(max-width:820px){.lar{grid-template-columns:1fr}}`);
const LEAVE = ['key', 'story'], FOOD = ['crop', 'herb', 'pantry', 'fish', 'dish'], NOT_FOOD = ['birchbark', 'feather', 'pinecone', 'mistletoe'];
const isFood = (k) => { const it = item(k); return FOOD.includes(it.cat) || ['duckegg', 'goatmilk', 'honey'].includes(it.id) || (it.cat === 'forage' && !NOT_FOOD.includes(it.id)); };
const cold = (k) => { const it = item(k); return isFood(k) && (it.cat === 'pantry' || it.cat === 'animal' ? hasTag(k, 'dairy') || hasTag(k, 'egg') : it.cat !== 'dish' || !hasTag(k, 'keeps')); };
/** use: which furniture opens it · fits: what may go in · own: what the tidy button puts away here */
export const STORES = {
  icebox: { name: 'Icebox', icon: 'icebox', use: 'fridge', fits: isFood, own: cold, tidy: 'Put fresh food away' },
  cupboard: { name: 'Cupboards', icon: 'jam', use: 'cupboard', fits: isFood, own: (k) => isFood(k) && !cold(k), tidy: 'Put dry food away' },
  chest: { name: 'Chests', icon: 'crate', use: 'chest', fits: (k) => !LEAVE.includes(item(k).cat), own: (k, G) => { const c = item(k).cat; return !isFood(k) && !LEAVE.includes(c) && !['feed', 'compost', G.state.farm.seed].includes(k) && !(c === 'seed' && CROPS[k.replace('_seed', '')]?.season === G.time.season); }, tidy: 'Put odds and ends away' },
};
const GROUPS = [['From the garden', ['crop', 'herb', 'flower']], ['Found and caught', ['forage', 'fish', 'shell']], ['Food cupboard', ['pantry']], ['Dishes', ['dish']], ['From the animals', ['animal']], ['Seeds and saplings', ['seed']]];
export default {
  id: 'larder', defaults: () => ({ icebox: {}, cupboard: {}, chest: {} }),
  init(G) {
    this.G = G; G.larder = this; this.s = G.state.larder; const U = (G.uses ??= {});
    for (const [id, S] of Object.entries(STORES)) U[S.use] = { icon: S.icon, label: () => (id === 'icebox' ? 'Look inside' : 'Open'), act: () => this.open(id) };
  },
  /** Which kinds can be opened: anything standing in the home, and anything that still has something in it. */
  kinds() { const has = new Set(Object.values(this.G.house.s.rooms).flatMap((r) => (r.items || []).map((i) => FURN[i.i]?.use))); return Object.keys(STORES).filter((id) => has.has(STORES[id].use) || this.n(id)); },
  n(id) { return Object.values(this.s[id] || {}).reduce((a, n) => a + Math.max(0, n), 0); },
  /** Food that has been put away anywhere: {key: n}. */
  food() { const o = {}; for (const id in STORES) for (const [k, n] of Object.entries(this.s[id] || {})) if (n > 0 && isFood(k)) o[k] = (o[k] || 0) + n; return o; },
  /** The backpack together with the food at home. */
  all() { const o = { ...this.G.state.inv }; for (const [k, n] of Object.entries(this.food())) o[k] = (o[k] || 0) + n; return o; },
  /** Make sure the backpack holds all of these, bringing what is missing from home. False, and nothing moved, if there is not enough. */
  fetch(keys, already = []) {
    const G = this.G, need = {}; for (const k of [...already, ...keys]) need[k] = (need[k] || 0) + 1; const food = this.food(); for (const k in need) if ((G.state.inv[k] || 0) + (food[k] || 0) < need[k]) return false;
    for (const k in need) for (const id in STORES) { const miss = need[k] - (G.state.inv[k] || 0); if (miss > 0) this._out(id, k, miss); } G.save(); return true;
  },
  _out(id, k, n) { const S = this.s[id], u = Math.min(n, S[k] || 0); if (u < 1) return 0; S[k] -= u; if (!S[k]) delete S[k]; const inv = this.G.state.inv; inv[k] = (inv[k] || 0) + u; this.G.bus.emit('inv'); this.G.dirty = true; return u; },
  _in(id, k, n) { const S = this.s[id], u = Math.min(n, this.G.state.inv[k] || 0); if (u < 1 || !STORES[id].fits(k) || !this.G.take(k, u)) return 0; S[k] = (S[k] || 0) + u; return u; },
  open(id) {
    const G = this.G; G.player.stop(); G.audio.sfx('open'); const kinds = this.kinds(); if (!kinds.includes(id)) kinds.unshift(id); this.step ??= 1;
    return G.ui.window({ title: 'Putting things away', icon: STORES[id].icon, width: 1080, full: true, tab: id, tabs: kinds.map((q) => ({ id: q, label: STORES[q].name, icon: STORES[q].icon, render: (b, w) => this._side(b, w, q) })) });
  },
  _side(b, w, id) {
    const G = this.G, S = STORES[id], box = this.s[id], inv = G.state.inv, sfx = (ok) => G.audio.sfx(ok ? 'pop' : 'nope'), done = (n) => { sfx(n); if (n) G.save(); draw(); };
    const tiles = (src, go, none) => { const keys = Object.keys(src).filter((k) => src[k] > 0 && S.fits(k)); if (!keys.length) return [el('div.empty', { text: none })]; const seen = new Set(), out = []; for (const [name, cats] of [...GROUPS, ['Everything else', null]]) { const l = keys.filter((k) => !seen.has(k) && (!cats || cats.includes(item(k).cat))).sort((a, q) => (itemName(a) < itemName(q) ? -1 : 1)); l.forEach((k) => seen.add(k)); if (l.length) out.push(el('h4', { text: name }), el('div.grid', { style: { '--tile': '100px' } }, l.map((k) => G.ui.tile(k, { n: src[k], onclick: () => go(k) })))); } return out; };
    const step = el('button.btn.small.plain', { onclick: () => { this.step = { 1: 10, 10: 1e6, 1e6: 1 }[this.step]; draw(); } }), tidy = el('button.btn.small', { text: S.tidy, onclick: () => { let n = 0; for (const k of Object.keys(inv)) if (S.own(k, G)) n += this._in(id, k, inv[k]); done(n); if (n) G.ui.toast(`${plural(n, 'thing')} put away`, S.icon); else G.ui.toast('There’s nothing like that in your backpack just now.', S.icon); } }), empty = el('button.btn.small.plain', { text: 'Take everything', onclick: () => { let n = 0; for (const k of Object.keys(box)) n += this._out(id, k, box[k]); done(n); } });
    const draw = () => {
      const y = b.scrollTop; step.textContent = this.step === 1 ? 'Moving: one at a time' : this.step === 10 ? 'Moving: ten at a time' : 'Moving: all at once'; const n = this.n(id); empty.disabled = !n;
      b.replaceChildren(el('div.lar', {}, el('div', {}, el('h3', { text: 'Backpack' }), tiles(inv, (k) => done(this._in(id, k, this.step)), id === 'chest' ? 'Your backpack is empty.' : 'There’s no food in your backpack just now.')), el('div', {}, el('h3', { text: `${S.name}: ${n ? plural(n, 'thing') : 'empty'}` }), tiles(box, (k) => done(this._out(id, k, this.step)), 'Tap the things in your backpack to put them in here. You can still cook with any food that you put away.')))); b.scrollTop = y;
    }; draw(); G.sched.after(0, () => w.setFoot?.([tidy, empty, step]));
  },
};
