// Farm animals, bees, ponies and pets. Data in animals/data.js, bodies in animals/herd.js, touch care in animals/care.js.
import css from './animals/animals.css';
import { Pets } from './animals/pets.js';
import { addCSS, clamp, listText, plural } from '../core/util.js';
import { item } from '../data/items.js';
import { plotAt } from '../world/layout.js';
import { KINDS, PETS, HOMES, HIVES, HIVE, TEMPER_IDS, kindOf, coatOf } from './animals/data.js';
import { Beast, spread } from './animals/herd.js';
import { Yards } from './animals/yards.js';
import { Puffs } from './animals/props.js';
import { Closeup } from './animals/closeup.js';
import { care } from './animals/care.js';
import { openShop } from './animals/shop.js';
import { openList, openHome } from './animals/list.js';
import { Riding } from './animals/ride.js';


const DRY = (w) => !['rain', 'storm', 'snow'].includes(w);
export default {
  id: 'animals',
  defaults: () => ({ next: 1, list: [], pets: [], hives: [], trough: { coop: 0, hutch: 0, barn: 0, stable: 0 }, call: {}, tack: { softbrush: false, cart: false, saddles: [], saddle: '' }, stray: { first: 0, second: 0 }, ring: { best: 0, clears: 0 }, cartAt: 'home' }),
  init(G) {
    G.animals = this; this.G = G; addCSS(css); this.herd = new Map(); this.yards = new Yards(this); this.puffs = new Puffs(G); this.ride = new Riding(this); this.pets = new Pets(this); this.scan = 0; this.queue = [];
    for (const a of this.s.list) this._mend(a); this.s.list = this.s.list.filter((a) => KINDS[a.kind]); for (const p of this.s.pets) { p.happy ??= 70; p.temper ??= 'cuddly'; p.treat ??= PETS[p.kind]?.treats[0]; p.name ||= 'Biscuit'; } this.s.pets = this.s.pets.filter((p) => PETS[p.kind]);
  },
  start(G) {
    this.yards.refresh(); for (const a of this.s.list) this.herd.set(a.id, new Beast(this, a));
    G.bus.on('built plotdone', () => { this.yards.refresh(); }); G.bus.on('minute', () => { if (G.time.min % 5 === 0) this.yards.levels(); });
    G.bus.on('quality', () => this._fur(true)); G.bus.on('awake', () => this._resettle()); this.ride.start(); this.pets.start();
  },
  get s() { return this.G.state.animals; },
  _mend(a) { const K = KINDS[a.kind]; if (!K) return; a.goods ??= []; a.since ??= 0; a.happy ??= 60; a.hungry ??= 0; a.temper ??= TEMPER_IDS[a.id % 5]; a.treat ??= K.treats[a.id % K.treats.length]; a.coat = coatOf(a.kind, a.coat).id; a.name ||= K.names[a.id % K.names.length]; this.s.next = Math.max(this.s.next, a.id + 1); },
  // ------------------------------------------------------------ what others may ask
  /** Saved records of every farm animal. */
  get list() { return this.s.list; },
  /** The first pet's record, or null. */
  get pet() { return this.s.pets[0] || null; },
  /** The pet's Actor, when there is one. */
  get petActor() { return this.pets?.actors[0]?.actor || null; },
  count(kind) { return kind === 'bees' ? this.s.hives.length : kind ? [...this.s.list, ...this.s.pets].filter((a) => a.kind === kind).length : this.s.list.length; },
  get riding() { return !!this.ride?.on || !!this.ride?.carting; },
  openShop() { return openShop(this); }, openList() { return openList(this); }, openHome(id) { return openHome(this, id); },
  /** For the Home Book: every kind of animal and whether one has lived here. */
  journal() { return [...Object.keys(KINDS), 'bees', ...Object.keys(PETS)].map((id) => ({ id, name: id === 'bees' ? 'Bees' : kindOf(id).name, found: this.G.hasStamp('animals', id) })); },
  /** A bear nearby that watches the hens: a good place to stand by the busiest yard, or null. */
  watchSpot() { const H = ['coop', 'barn', 'hutch', 'stable'].map((id) => HOMES[id]).find((h) => this.at(h.build).length && this.isOut(h.build)); if (!H) return null; const p = this.G.world.grid.nearestFree(H.yard.x, H.yard.z + H.yard.d / 2 - 0.3, 4); return p && { ...p, face: Math.PI }; },
  // ------------------------------------------------------------ homes
  built(id) { return !!this.G.builder?.has(HOMES[id].build); },
  at(id) { return this.s.list.filter((a) => KINDS[a.kind].home === id); },
  cap(id) { return HOMES[id].cap(this.G); },
  need(id) { return this.at(id).reduce((n, a) => n + KINDS[a.kind].feed, 0); },
  /** A full trough lasts a whole week with everyone at home. */
  max(id) { return this.need(id) * 7; },
  room(id) { return Math.max(0, this.max(id) - (this.s.trough[id] || 0)); },
  daysLeft(id) { const n = this.need(id); return n ? (this.s.trough[id] || 0) / n : 0; },
  beeGround() { return !!this.G.state.flags.all || !!this.G.farm?.plotCleared?.('bees'); },
  pondOK() { const G = this.G; return !!G.builder?.has('sluice') && G.time.season !== 3; },
  /** Is it a good time to be outside, for this home? The bell overrides it until bedtime. */
  isOut(id) { const G = this.G, m = G.time.min, dusk = [18.75, 19.75, 18, 16.75][G.time.season] * 60; if (m < 395 || m > dusk) return false; const c = this.s.call[id]; if (c && c.day === G.time.day) return c.out; return DRY(G.time.weather); },
  wantOut(b) { const c = this.s.call[b.homeId]; if (b.rec.kind === 'duck' && this.G.time.weather === 'rain' && !(c?.day === this.G.time.day && !c.out)) { const m = this.G.time.min; return m > 395 && m < 1110; } return this.isOut(b.homeId); },
  ring(id) {
    const G = this.G, H = HOMES[id], out = this.isOut(id), m = G.time.min; this.yards.swing(id); G.audio.sfx('bell'); G.player.play('wave', { dur: 0.9 });
    if (!out && (m < 395 || m > 1080) && this.bedtime()) { G.player.say(`[love] They’re all tucked up cosy in ${H.the}.`); return; }
    this.s.call[id] = { day: G.time.day, out: !out, min: m }; const who = this.at(id); if (!out && !DRY(G.time.weather)) G.player.say('[happy] A little drop of rain never hurt a hoof.'); else G.player.say(out ? `[happy] Home time, everyone! Off to bed you go.` : '[excited] Out you come, my lovelies!'); if (who.length) G.sched.after(0.7, () => { const b = this.herd.get(who[0].id); if (b?.actor) this.call(b, 1); }); G.save();
  },
  bedtime() { const G = this.G, m = G.time.min; return m < 395 || m > [18.75, 19.75, 18, 16.75][G.time.season] * 60; },
  async fill(id) {
    const G = this.G, have = G.count('feed'), n = Math.min(have, this.room(id)); if (!n) { G.audio.sfx('nope'); G.player.say('[sad] There’s no feed left, but Alder has plenty to sell.'); G.ui.tip('feed', 'On dry days the animals munch the grass for free. On rainy days they eat from the trough.'); return; }
    G.player.play('water', { dur: 1.3 }); G.audio.sfx('pour', { rate: 0.8 }); await G.sched.wait(0.7); G.take('feed', n); this.s.trough[id] = (this.s.trough[id] || 0) + n; this.yards.levels(); const t = HOMES[id].trough; this.puffs.burst(t.x, 0.5, t.z, { n: 8, col: '#f0cf7a', up: 1 }); const d = Math.floor(this.daysLeft(id)); G.ui.toast(d >= 1 ? `Enough for ${plural(d, 'day')}` : 'Every little bit helps', 'feed'); G.save();
  },
  // ------------------------------------------------------------ buying
  /** Bring a new animal home. Money is dealt with by the shop. */
  adopt(kind, { name, coat, temper, treat }) {
    const K = KINDS[kind], G = this.G, a = { id: G.duo.uid(this.s, 'next'), kind, name: (name || K.names[0]).slice(0, 14), coat: coat || K.coats[0].id, temper: temper || 'cuddly', treat: treat || K.treats[0], treatKnown: false, happy: 62, hungry: 0, since: 0, goods: [], since0: G.time.day, sulk: false, wool: 0 };
    this.s.list.push(a); const b = new Beast(this, a); this.herd.set(a.id, b); if (!this.s.trough[K.home]) this.s.trough[K.home] = K.feed * 2; G.stamp('animals', kind); G.stat('animals'); G.bus.emit('animal', kind); this.yards.levels(); G.save(true); return a;
  },
  /** Somebody new was brought home by the other player. */
  greet(rec) { this.herd.set(rec.id, new Beast(this, rec)); this.G.ui.toast(`${this.G.partner.name} has brought ${rec.name} home!`, rec.kind); this.G.audio.sfx('sparkle'); },
  addHive() { if (this.s.hives.length >= HIVES.length) return false; this.s.hives.push({ since: 0, ready: 0, day: this.G.time.day }); this.yards.refresh(); this.stampBees(); this.G.bus.emit('animal', 'bees'); this.G.save(true); return true; },
  stampBees() { this.G.stamp('animals', 'bees'); },
  // ------------------------------------------------------------ moods
  cheerUp(rec, n) { rec.happy = clamp(rec.happy + n, 0, 100); if (rec.sulk && rec.happy >= 34 && !rec.hungry) rec.sulk = false; },
  /** Moon hay: everybody has eaten for today, and is pleased about it. */
  treatAll() { for (const a of this.s.list) { a.fedDay = this.G.time.day; a.hungry = 0; this.cheerUp(a, 15); } this.G.audio.sfx('pour', { rate: 0.8 }); this.yards.levels(); },
  petted(rec) { if (rec.petDay !== this.G.time.day) { rec.petDay = this.G.time.day; this.cheerUp(rec, rec.temper === 'cuddly' ? 5 : 3); this.G.bus.emit('pet', rec.id); } },
  care(b) { b.take?.(this.G.state.who); this.petTip(); return care(this, b); },
  petTip() { this.G.ui.tip('care', 'Drag along the fur to brush. Every animal has a favourite treat.'); },
  vol(a) { return clamp(1.15 - a.distTo(this.G.player) / 15, 0, 1); },
  call(b, k = 1) { if (b.actor && this.G.world.loc === 'out') this.G.audio.sfx(b.K.sound, { vol: this.vol(b.actor) * 0.7 * k, rate: 0.92 + b.n * 0.2 }); },
  eggs() { const out = []; for (const a of this.at('coop')) a.goods.forEach((key) => out.push({ key, from: a.id })); return out; },
  takeEgg(e) { const a = this.s.list.find((q) => q.id === e.from), i = a ? a.goods.indexOf(e.key) : -1; if (i >= 0) { a.goods.splice(i, 1); this.G.add(e.key, 1, { quiet: false }); this.G.stat('eggs'); this.G.dirty = true; } },
  // ------------------------------------------------------------ the night: eat, make things, feel things
  night(G, news) {
    const dry = DRY(G.time.weather), day = G.time.day, got = {}, sad = []; for (const id in HOMES) {
      const c = this.s.call[id], graze = dry && !(c && c.day === day && !c.out && c.min < 720);
      for (const a of this.at(id)) {
        const K = KINDS[a.kind]; let fed = graze || a.fedDay === day; if (!fed && (this.s.trough[id] || 0) >= K.feed) { this.s.trough[id] -= K.feed; fed = true; }
        if (fed) { a.hungry = 0; a.happy += 1; if (a.petDay !== day) a.happy = Math.max(Math.min(a.happy, 48), a.happy - 3); } else { a.hungry++; a.happy = Math.max(6, a.happy - 13); }
        a.happy = clamp(a.happy, 0, 100); if (a.hungry >= 2 || a.happy < 20) { if (!a.sulk) sad.push(a.name); a.sulk = true; } else if (a.sulk && a.happy >= 34) a.sulk = false;
        if (fed && !a.sulk && K.gives) { a.since++; if (a.since >= K.every && a.goods.length < K.max) { const r = G.dayRng('goods' + a.id)(); let q = a.happy >= 88 ? (r < 0.08 ? ':2' : r < 0.36 ? ':1' : '') : a.happy >= 70 && r < 0.12 ? ':1' : ''; if (G.charms?.on('cloverbell') && q !== ':2') q = r < 0.4 ? ':2' : ':1'; a.goods.push(K.gives + q); a.since = 0; got[K.gives] = (got[K.gives] || 0) + 1; } }
      }
    }
    const fl = G.farm?.flowers?.()?.total || 0; for (const h of this.s.hives) { if (h.ready >= HIVE.max) continue; h.since += 1; if (h.since >= HIVE.every - (fl >= 10 && G.time.season !== 3 ? 1 : 0)) { h.since = 0; h.ready++; got.honey = (got.honey || 0) + 1; } }
    if (Object.keys(got).length) news.push({ icon: Object.keys(got)[0], text: `Your animals have given you ${listText(Object.entries(got).map(([k, n]) => `${n} ${item(k).name.toLowerCase()}${n > 1 && !['wool', 'milk', 'goatmilk', 'honey', 'fluff'].includes(k) ? 's' : ''}`))}.` });
    if (sad.length) news.push({ icon: 'feed', text: `${listText(sad)} ${sad.length > 1 ? 'are' : 'is'} feeling a bit sulky. Some food and a nice brush will cheer things up.` });
  },
  morning(G, news) { this.s.call = {}; this.s.cartAt = 'home'; this.yards.levels(); this.pets.morning(news); this.ride.morning(); for (const b of this.herd.values()) b.woolly(); },
  _resettle() { for (const b of this.herd.values()) b.settle(); this.yards.levels(); },
  beforeSave() { this.pets?.beforeSave(); },
  // ------------------------------------------------------------ every frame
  update(G, dt) {
    Closeup.open?.tick(dt); this.puffs.update(dt); this.ride.update(dt); this.pets.update(dt); if (G.world.loc !== 'out') return; const P = G.player.pos;
    if ((this.scan -= dt) <= 0) { this.scan = 0.4; this._near(P); }
    for (const id in HOMES) { const L = this.live?.[id]; if (!L?.length) continue; for (const b of L) b.update(dt); spread(L, dt); } this.yards.update(dt);
  },
  /** Bodies exist only for homes near enough to see. Built one at a time so nothing hitches. */
  _near(P) {
    this.live = {}; let made = false; for (const id in HOMES) { const y = HOMES[id].yard, d = Math.hypot(P.x - y.x, P.z - y.z), list = this.at(id); if (!list.length) continue; const L = (this.live[id] = []); for (const a of list) { const b = this.herd.get(a.id); if (!b) continue; const pond = b.swims() ? Math.hypot(P.x - 40, P.z - 24) : 1e9, e = Math.min(d, pond); if (e < 40 && !b.actor && !made) { b.make(); made = true; this.scan = 0.03; } if (b.actor && e > 75 && !b.held) { b.remove(); continue; } if (b.actor) { L.push(b); if (e > 46) { b.actor.root.visible = false; } } } } this._fur();
  },
  /** Only the six nearest wear their full coat; the rest go plain, which nobody can see from there. */
  _fur(force) {
    const G = this.G, all = []; for (const b of this.herd.values()) if (b.actor && !b.actor.hidden) all.push(b); for (const p of this.pets.actors) if (p.actor && !p.actor.hidden) all.push(p); all.sort((a, b) => a.actor.distTo(G.player) - b.actor.distTo(G.player)); const top = G.quality.now.furFarm;
    all.forEach((b, i) => { const n = i < 6 ? top : 0; if (b.fur === n && !force) return; b.fur = n; b.actor.creature.setFur?.(n); });
  },
  plotOf: (x, z) => plotAt(x, z)?.id,
};
