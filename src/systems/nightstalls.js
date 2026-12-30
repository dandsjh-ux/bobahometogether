// The neighbours' stalls at the summer night market. Three of them open on any one night, and each sells things that nobody else has.
// Small wonders go into the backpack and work from the moment they are used until bedtime. Treasures are bought once and work for ever.
import * as THREE from 'three';
import { make, halo } from './festivals/stage.js';
import { shopWindow, buyTab, good } from './shops/kit.js';
import { SHOPDATA } from './shops/keepers.js';
import { STALLS } from '../world/buildings.js';
import { ITEMS } from '../data/items.js';
import { RECIPES } from '../data/recipes.js';
import { PEOPLE } from '../data/people.js';
import { MAT, dispose } from '../gfx/kit.js';
import { rand, listText } from '../core/util.js';
import { icon } from '../ui/ui.js';

/** Things that are bought once and never used up. */
export const TREASURES = {
  luckybutton: { name: 'The lucky button', base: 900, desc: 'Keep it at home, and everything that you sell in your crate will earn a tenth more, for ever and ever.' },
  cloudslippers: { name: 'Cloud slippers', base: 750, desc: 'Two pairs of slippers knitted from cloud wool. You will both walk a little faster, for ever and ever.' },
};
const V = (name, keeper, acc, acc2, tint, deco, emblem, items, tab, any, bought) => ({ name, keeper, acc, acc2, tint, deco, emblem, items, tab, buys: () => false, buysText: '', hello: { any }, bought, sold: [], away: any[0] });
/** Two sets of three. They take turns. */
const SETS = [['nori', 'pim', 'tilly'], ['clementine', 'alder', 'juniper']];
const VENDORS = {
  nori: V('Nori’s moonlit tackle', 'nori', '#3F9FA8', '#256A72', '#DFF3F3', 'waves', 'float', ['glowlure', 'twinhook'], 'Tackle', ['[excited] Psst! The big fish all come out for a glowing lure!', '[happy] Everything on my stall is only a tiny bit damp.', '[wink] I tested these myself. I fell in twice.'], ['[excited] The fish won’t know what to think!', '[happy] Hop along and try it, then tell me everything!']),
  pim: V('Pim’s midnight garden', 'pim', '#7A6BC4', '#4D3F94', '#ECE8FA', 'leaves', 'sprout', ['moondust', 'starcompost'], 'For the garden', ['[excited] It’s night time and I’m still awake! Look what I made!', '[surprised] I swept this up under the full moon! It really tickles!', '[happy] Plants grow best when nobody is looking! That’s my theory!'], ['[excited] Sprinkle it, then stand well back! Or don’t! It’s quite safe!', '[love] Your garden is going to be so happy!']),
  tilly: V('Tilly’s curious treasures', 'tilly', '#B86A86', '#7F3F5A', '#FAE6EE', 'stars', 'key', ['slowwatch', 'findersglass', 'luckybutton'], 'Curious things', ['[shy] Oh! Hello. Everything here has a secret, you know.', '[happy] I found these at the very back of a very old drawer.', '[wink] The watch runs slow. That is what makes it so special.'], ['[love] It likes you already. I can tell.', '[happy] Do look after it. It has come such a long way.']),
  clementine: V('Clementine’s dreamy drinks', 'clementine', '#C98A4B', '#8F5A26', '#FBEEDC', 'bubbles', 'steam', ['fireflyfizz', 'dreamsachet'], 'Drinks and dreams', ['[happy] Take your time. The night is long, and so am I.', '[sleepy] One of these wakes you up. The other one does not.', '[love] A good dream is the best thing that I know how to make.'], ['[happy] Slowly now. There is no hurry at all.', '[love] Sweet dreams, whenever you are ready for them.']),
  alder: V('Alder’s barnyard treats', 'alder', '#6F7D4F', '#475331', '#EDF1DE', 'hay', 'horseshoe', ['moonhay', 'cloverbell'], 'For the animals', ['[happy] Evening. I brought hay. It’s very good hay.', '[shy] The animals chose these. I only carried them.', '[love] Your cow says hello. I’m fairly sure of it.'], ['[happy] They’ll like that. They’ll like that a lot.', '[love] Give them a scratch from me.']),
  juniper: V('Juniper’s moon wool', 'juniper', '#8F78B8', '#69549A', '#EFE7F7', 'knit', 'yarn', ['kindribbon', 'cloudslippers'], 'Moon wool', ['[think] I only ever knit these by moonlight. The colours behave better.', '[happy] Do touch them. They’re softer than they look.', '[love] Wear something kind, and people do notice.'], ['[love] Oh, yes. That is exactly your colour.', '[happy] I hope that it makes somebody smile.']),
};
for (const id in VENDORS) SHOPDATA['night_' + id] = VENDORS[id];
/** What each small wonder says when it is used. */
const SAY = {
  glowlure: 'Every kind of fish that lives here in this season will come to look at your line today', twinhook: 'You will often catch two fish at once today', slowwatch: 'Today will go by a good deal more slowly', findersglass: 'You will find twice as much out in the wild today',
  cloverbell: 'Tonight everything that your animals give will be Lovely or even Prize', kindribbon: 'You will make friends twice as quickly today', dreamsachet: 'You will dream of a whole new recipe tonight',
};
ITEMS.moondust.stock = 1;
export default {
  id: 'charms', defaults: () => ({ till: {}, own: {}, sold: {}, day: 0 }),
  init(G) { this.G = G; G.charms = this; this.s = G.state.charms; },
  start(G) { STALLS.forEach((p, i) => { const q = this._by(i, 1.55); G.world.addSpot({ id: 'nightstall' + i, x: q.x, z: q.z, r: 1.9, h: 1.3, priority: 3, icon: () => this.vendor(i), label: () => `${PEOPLE[this.vendor(i)].first}’s stall`, when: () => !!G.evenings?.isMarket?.(), act: () => this.open(this.vendor(i)) }); }); },
  /** A place in front of (or, with a minus, behind) one of the three stalls. */
  _by(i, d) { const p = STALLS[i]; return { x: p.x + Math.sin(p.face) * d, z: p.z + Math.cos(p.face) * d, face: p.face }; },
  tonight() { return SETS[this.G.time.day % 2]; }, vendor(i) { return this.tonight()[i]; },
  /** Where this neighbour stands tonight, or null if they have no stall. */
  standing(id) { const i = this.tonight().indexOf(id); return i < 0 ? null : this._by(i, -1); },
  names() { return listText(this.tonight().map((id) => PEOPLE[id].first)); },
  /** Is this small wonder working today? */
  on(id) { return this.s.till[id] === this.G.time.day; },
  owns(id) { return !!this.s.own[id]; },
  active() { return Object.keys(SAY).filter((id) => this.on(id)); },
  open(id) {
    const G = this.G, D = VENDORS[id], s = this.s; if (s.day !== G.time.day) { s.day = G.time.day; s.sold = {}; } const left = (g) => (g.once ? 1 : (ITEMS[g.id].stock || 2) - (s.sold[g.id] || 0));
    const goods = D.items.map((k) => (TREASURES[k] ? { kind: 'treasure', id: k, ...TREASURES[k], once: true, pic: icon(k), sub: 'Yours for ever', own: () => this.owns(k) } : good(k, { sub: 'Lasts a day' }))); if (id === 'pim') for (const g of goods) delete g.sub;
    return shopWindow(G, 'night_' + id, { title: D.name, who: id, greet: rand.pick(D.hello.any), tabs: [{ id: 'wonders', label: D.tab, pic: icon('lantern'), render: (b, w) => buyTab(G, b, w, 'wonders', { who: id, limit: left, groups: [{ name: 'Only at the night market', note: 'Use them from your backpack, whenever you like', goods }], onBuy: (g, n) => { if (g.once) { s.own[g.id] = G.time.day; G.audio.sfx('fanfare'); G.dirty = true; return true; } s.sold[g.id] = (s.sold[g.id] || 0) + n; return true; } }) }] });
  },
  /** From the backpack. Nothing is used up unless it can do its work. */
  async use(k) {
    const G = this.G, P = G.player, no = (t) => { G.audio.sfx('nope'); P.say(t); return false; }; if (!G.count(k)) return false; if (this.on(k)) return no('[happy] We’re already using one of these today. Let’s save this one.');
    if (k === 'moondust' && !G.farm.growing()) return no('[think] Nothing in our garden is waiting to grow just now.');
    if (k === 'starcompost' && !G.farm.hungrySoil()) return no('[think] There isn’t any dug earth that needs feeding just now.');
    if (['moonhay', 'cloverbell'].includes(k) && !G.animals.list.length) return no('[think] We’d need to have some animals first.');
    if (k === 'dreamsachet' && !this._dreams().length) return no('[proud] We know every recipe there is! There is nothing left to dream up.');
    if (!G.take(k)) return false; G.audio.sfx('sparkle'); P.emote('sparkle'); P.play('happy', { dur: 1.2 });
    if (k === 'moondust') { const n = G.farm.growAll(); G.ui.toast(`${n === 1 ? 'One plant has' : n + ' plants have'} grown a whole day older`, k); }
    else if (k === 'starcompost') { const n = G.farm.feedAll(40); G.ui.toast(`${n === 1 ? 'One patch' : n + ' patches'} of earth ${n === 1 ? 'has' : 'have'} been fed`, k); }
    else if (k === 'moonhay') { G.animals.treatAll(); G.ui.toast('Everybody is fed for today, and very happy about it', k); }
    else if (k === 'fireflyfizz') G.kitchen.feel('fizzy', k);
    else { this.s.till[k] = G.time.day; G.ui.toast(SAY[k], k); }
    G.stat('wonders'); G.save(); return true;
  },
  _dreams() { return Object.keys(RECIPES).filter((id) => !this.G.kitchen.known(id) && !this.G.state.stamps.dishes?.[id]); },
  night(G, news) {
    if (this.on('dreamsachet')) { const l = this._dreams(); if (l.length) { const id = l[Math.floor(G.dayRng('sachet')() * l.length)]; G.kitchen.learn(id, true); news.push({ icon: 'dreamsachet', text: `You dreamed about ${RECIPES[id].name}, and you still remember every step. It is in your recipe book now.` }); } }
  },
  morning() { for (const k in this.s.till) if (this.s.till[k] < this.G.time.day) delete this.s.till[k]; },
  // ------------------------------------------------------------ how the stalls look by lamplight
  minute(G) { const on = !!G.evenings?.isMarket?.(); if (on && this.dressed !== G.time.day) this._dress(); if (this.m) this.m.visible = on; },
  _dress() {
    const G = this.G; if (this.m) dispose(this.m); this.dressed = G.time.day; const m = (this.m = new THREE.Group()), at = (k, fn) => STALLS.forEach((p, i) => k.at({ x: p.x, y: G.world.height(p.x, p.z, 'out'), z: p.z, ry: p.face }, () => fn(k, this.vendor(i))));
    m.add(make((k) => at(k, (q, id) => { for (const s of [-1, 1]) q.cyl(0.02, 0.02, 0.3, { x: s * 0.95, y: 1.85, z: 0.75, color: '#5a3b2e' }); WARES[id](q); }), MAT.paint2));
    m.add(make((k) => at(k, (q) => { for (const [s, c] of [[-1, '#ffd98a'], [1, '#ffc46b']]) q.ball(0.13, { x: s * 0.95, y: 1.75, z: 0.75, color: c }); for (let i = 0; i < 7; i++) q.ball(0.045, { x: -1.2 + i * 0.4, y: 2.02 - Math.sin((i / 6) * Math.PI) * 0.12, z: 1.04, color: ['#ffd98a', '#ffa9c0', '#a9e4f5'][i % 3] }); }), MAT.glow, { cast: false }));
    for (const p of STALLS) { const h = halo('#ffbf66', 3, 0.5); h.position.set(p.x + Math.sin(p.face) * 0.75, G.world.height(p.x, p.z, 'out') + 1.8, p.z + Math.cos(p.face) * 0.75); m.add(h); } G.world.out.add(m);
  },
};
/** The things laid out on each counter, 0.94 m up. */
const Y = 0.94, row = (n, fn) => { for (let i = 0; i < n; i++) fn(-0.95 + (1.9 * i) / (n - 1), i); };
const WARES = {
  nori: (k) => row(6, (x, i) => { k.ball(0.1, { x, y: Y + 0.1, z: 0.15, color: i % 2 ? '#d9486e' : '#fff6dc' }); k.cyl(0.015, 0.015, 0.16, { x, y: Y + 0.18, z: 0.15, color: '#5a3b2e' }); }),
  pim: (k) => row(5, (x, i) => { k.cyl(0.13, 0.1, 0.2, { x, y: Y, z: 0.1, color: '#c9764a' }); k.ball(0.15, { x, y: Y + 0.3, z: 0.1, color: ['#8fd05a', '#b7a3f0', '#7dbb55'][i % 3] }); }),
  tilly: (k) => row(5, (x, i) => { k.box(0.24, 0.16, 0.2, { x, y: Y, z: 0.1, color: ['#8a5c3a', '#b86a86', '#c9a24a'][i % 3] }); k.ball(0.07, { x, y: Y + 0.22, z: 0.1, color: ['#f3be4b', '#c3ccd6', '#a5e2f3'][i % 3] }); }),
  clementine: (k) => row(6, (x, i) => { k.cyl(0.08, 0.09, 0.24, { x, y: Y, z: 0.1, color: ['#f6c93f', '#b79ae0', '#f28a5c'][i % 3] }); k.cyl(0.035, 0.05, 0.1, { x, y: Y + 0.24, z: 0.1, color: '#fff6dc' }); }),
  alder: (k) => { for (const x of [-0.7, 0.7]) k.box(0.6, 0.3, 0.4, { x, y: Y, z: 0.05, color: '#e8c460' }); row(3, (x) => k.ball(0.09, { x: x * 0.28, y: Y + 0.09, z: 0.15, color: '#f2b63c' })); },
  juniper: (k) => row(6, (x, i) => k.ball(0.14, { x, y: Y + 0.13, z: 0.1, color: ['#c6b5ea', '#f7b9cf', '#bfe3f2', '#fff6dc'][i % 4] })),
};
