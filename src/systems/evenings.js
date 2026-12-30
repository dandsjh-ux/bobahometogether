// Fig's night market round the bandstand on summer evenings, and hosting a festival in your own garden from the third year.
import * as THREE from 'three';
import { make, halo } from './festivals/stage.js';
import { bunting, pole, AT_HOME } from './festivals/set.js';
import { shopWindow, buyTab, sellTabFor, good } from './shops/kit.js';
import { SHOPDATA } from './shops/keepers.js';
import { art } from './shops/art.js';
import { BANDSTAND, GREEN, COTTAGE } from '../world/layout.js';
import { ITEMS } from '../data/items.js';
import { FURN } from '../data/furniture.js';
import { PEOPLE } from '../data/people.js';
import { MAT } from '../gfx/kit.js';
import { rand, el } from '../core/util.js';
import { icon } from '../ui/ui.js';

const OPEN = 1200, SHUT = 1380, COST = 200, COLS = ['#F4B740', '#D9486E', '#7CBFE0', '#fff3dc', '#5FA55A'];
const FOOD = ['watermelonice', 'chillicorncakes', 'crispysardines', 'vanillaice', 'honeycake', 'seasidegrill', 'raspberryfool', 'elderflowercordial', 'peafritters', 'cherrytart'];
const POLES = Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (0.06 + 0.176 * i); return [BANDSTAND.x + Math.cos(a) * 8.6, BANDSTAND.z + Math.sin(a) * 7.4]; });
const SKY = ['[love] Look up there. I think that star is winking at us.', '[love] I could happily listen to this music until autumn.', '[laugh] Look, even the moths have started dancing!', '[happy] Do you remember our very first summer here?'];
export default {
  id: 'evenings', defaults: () => ({ heard: 0, hosted: 0, times: 0, tip: false }),
  init(G) { G.evenings = this; this.G = G; this.on = null; },
  start(G) {
    this.s = G.state.evenings; const near = { r: 2.3, h: 1.3, priority: 3 };
    G.world.addSpot({ id: 'nightmarket', x: GREEN.x + 4.4, z: BANDSTAND.z + 5, ...near, icon: 'lantern', label: 'Night market', when: () => this.isMarket(), act: () => this.market() });
    G.world.addSpot({ id: 'figsong', x: GREEN.x - 4.4, z: BANDSTAND.z + 5, ...near, icon: 'em_note', label: 'Dance to Fig’s song', when: () => this.isMarket(), act: () => this.song() });
    G.world.addSpot({ id: 'homefest', x: COTTAGE.x + 4.6, z: 28.4, r: 1.5, h: 1.1, priority: 1, icon: 'star', label: 'Host a festival', when: () => this.canHost(), act: () => this.host() });
  },
  isMarket() { const T = this.G.time; return T.season === 1 && T.min >= OPEN && T.min < SHUT && !T.wet && !this.G.festivals.isOn(); },
  // ------------------------------------------------------------ the night market
  _dress() {
    const m = (this.m = new THREE.Group()), H = (x, z) => this.G.world.height(x, z, 'out'); let glow; const top = [BANDSTAND.x, H(BANDSTAND.x, BANDSTAND.z) + 3.7, BANDSTAND.z];
    glow = make((g) => { const cloth = make((k) => { for (const [x, z] of POLES) { k.at({ y: H(x, z) }, () => pole(k, x, z, 3.1)); bunting(k, [x, H(x, z) + 3, z], [top[0] + (x - top[0]) * 0.36, top[1], top[2] + (z - top[2]) * 0.36], COLS, { sag: 0.8, gap: 0.42, lamps: g }); } }, MAT.paint2); m.add(cloth); }, MAT.glow, { cast: false }); m.add(glow);
    for (const [x, z] of POLES) for (const t of [0.05, 0.5]) { const h = halo('#ffbf66', 2.4, 0.5); h.position.set(x + (top[0] - x) * t, H(x, z) + 2.8 - t * 0.7, z + (top[2] - z) * t); m.add(h); }
    this.G.world.out.add(m);
  },
  minute(G, min) {
    const on = this.isMarket(); if (on !== this.on) { this.on = on; if (on && !this.m) this._dress(); if (this.m) this.m.visible = on; }
    if (on && min === OPEN && !G.locked) { G.audio.sfx('bell'); G.ui.toast(`The night market is open! ${G.charms.names()} have stalls tonight`, 'lantern'); }
  },
  morning(G, news) { this.on = null; if (G.time.season === 1 && G.time.dayOfSeason === 2) news.push({ icon: 'lantern', text: 'Fig’s night market opens at eight o’clock tonight, and on every dry summer evening. Three of your neighbours will have stalls there, with things that you can’t find anywhere else.' }); },
  market() {
    const G = this.G, r = G.dayRng('nightmarket'), mix = (a, n) => [...a].sort(() => r() - 0.5).slice(0, n), lamps = Object.values(FURN).filter((f) => f.price > 0 && /lamp|lantern/.test(f.tags || '')), who = 'fig';
    const food = mix(FOOD.filter((i) => ITEMS[i] && ITEMS[i].sell <= 130), 5).map((i) => good(i, { base: Math.round(ITEMS[i].sell * 1.3) })), lights = mix(lamps, 6).map((f) => ({ kind: 'furn', id: f.id, name: f.name, base: Math.max(1, Math.round(f.price * 0.8)), desc: f.out ? 'It would look lovely in the garden. It will wait for you in your storage at home.' : 'It will be waiting in your storage at home.' }));
    const tab = (id, label, pic, groups) => ({ id, label, pic, render: (b, w) => buyTab(G, b, w, id, { groups, who }) });
    return shopWindow(G, 'market', { title: 'Night market', who, greet: rand.pick(SHOPDATA.market.hello.any), tabs: [tab('food', 'Tasty supper on a stick', art.cloche(), [{ name: 'Hot things, cold things and sticky things', note: 'Something different every night', goods: food }]), tab('lights', 'Lanterns', icon('lantern'), [{ name: 'Pretty lights to take home', note: 'A fifth off tonight', goods: lights }]), sellTabFor(G, 'market')] });
  },
  /** The slow one that makes everybody look at the sky. */
  async song(joined) {
    const G = this.G, P = G.player, M = G.partner, fig = G.people?.actor?.('fig'), first = this.s.heard !== G.time.day; if (this.busy) return; this.busy = true; if (!joined) await G.mate.along('song', {}, `${P.name} is dancing to Fig’s slow song`, 'em_note'); G.lock('song'); G.time.hold('song'); G.duo.puppet('song');
    try {
      const at = [BANDSTAND.x - 0.5, BANDSTAND.z + 5.9]; M.place(at[0] + 1.1, at[1], -Math.PI / 2, 'out'); P.place(at[0], at[1], Math.PI / 2, 'out'); G.audio.music('lullaby'); G.cam.taken = { x: at[0] + 0.5, y: 1.5, z: at[1] - 0.6, yaw: 0, pitch: 0.12, dist: 7.5 }; G.ui.cutscene(true);
      fig?.say?.(rand.pick(['[happy] This next tune goes nice and slowly, and so should you.', '[excited] This one is for the bears, played with lots of feeling!', '[love] Hush now, my friends. The sky is listening.']), { dur: 2.6 }); fig?.play?.('dance', { dur: 9 }); P.play('happy', { dur: 4.2 }); M.play('happy', { dur: 4.2 }); await G.sched.wait(3); P.emote('note'); await G.sched.wait(1.6); M.say(rand.pick(SKY), { dur: 2.6 });
      const c = G.cam.taken; await G.sched.tween(3, (k) => { c.pitch = 0.12 - 0.3 * k; c.y = 1.5 + 0.9 * k; }); P.play('hug', { dur: 2.4 }); M.play('hug', { dur: 2.4 }); M.emote('heart'); await G.sched.wait(2.2);
      if (first) { this.s.heard = G.time.day; this.s.times++; G.stat('moments'); G.people?.addFriend?.('fig', 10); }
    } finally { G.cam.release(); G.ui.cutscene(false); G.audio.music(null); G.unlock('song'); G.time.release('song'); this.busy = false; P.idle(); M.idle(); G.duo.unpuppet('song'); }
  },
  // ------------------------------------------------------------ a festival of our own
  canHost() { const G = this.G, T = G.time; return (T.year >= 3 || G.state.flags.all) && T.min >= 600 && T.min < 1080 && !G.festivals.today() && this.s.hosted !== T.day && !G.locked; },
  async host() {
    const G = this.G, F = G.festivals, two = F.list.filter((f) => f.season === G.time.season); if (G.state.buttons < COST) { G.partner.say(`[think] Food for everyone would cost ${COST} buttons. We’ll manage it soon!`, { dur: 3 }); return; }
    const id = await G.ui.ask('A festival at home', `Would you like to invite the whole village to your garden today? Food and bunting for everybody will cost ${COST} buttons.`, [...two.map((f) => ({ id: f.id, text: f.name })), { id: null, text: 'Another day', kind: 'plain' }], { icon: 'star' }); const f = two.find((q) => q.id === id); if (!f) return;
    return F._run(async () => {
      F.play = f.id; AT_HOME.on = true; let out; try { out = await f.def.main.play(G, F); } finally { AT_HOME.on = false; } if (!out || !G.pay(COST, 'party')) return;
      this.s.hosted = G.time.day; G.stat('hosted'); G.stat('festivals'); for (const p of Object.keys(PEOPLE)) G.people?.addFriend?.(p, p === f.host ? 25 : 12); F.gifts(out.gift, false);
      await G.ui.card({ title: 'A festival at home', art: el('div', { html: icon('fest_' + f.id) }).innerHTML, text: `${out.line} Everyone stayed until the lamps went out, and afterwards ${PEOPLE[f.host]?.first || 'Fig'} did all the washing up.`, button: 'Lovely!' });
    });
  },
};
