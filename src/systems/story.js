// The first ten minutes, the storyteller's chapters, the companion's tips, the pointer, sleeping and the morning card.
import * as THREE from 'three';
import { el, addCSS, clamp, rand, plural } from '../core/util.js';
import { ico, icon } from '../ui/ui.js';
import { HOME, COTTAGE, shop, frontOf, GREEN } from '../world/layout.js';
import { Arrival } from './arrival.js';
import { OPENING, INSIDE, MORNING, ENDING1, SEASON_PAGES, CHAPTERS, TIPS } from '../data/chapters.js';
const V = new THREE.Vector3();
const FIRST = { id: 'first', from: 'bramble', title: 'So you found it, then!', text: 'Dear Bo and Ba,\n\nIf you are reading this letter, then you minded the third step. Well done, my clever bears.\n\nI have tucked six radish seeds inside. Radishes are quick and cheerful, just like good news. Dig a little bed, pop them in, give them a drink, and do not stare at them, because they are terribly shy.', sign: 'Love, Great-Aunt Bramble', items: { radish_seed: 6 }, now: true };
const F = HOME.firstTiles;
/** The story in order. With two players a place in it is [number of the step, page], and nobody goes on alone. */
export const ORDER = ['opening', 'door', 'soup', 'bed', 'morning', 'letter', 'read', 'dig', 'plant', 'water', 'bramble', 'key', 'gate', 'gateopen', 'village', 'loaf', 'share', 'end', 'free'];
const at = (step) => ORDER.indexOf(step);
/** With two players each bear does an own share of the work. */
const SHARE = { dig: 3, plant: 3, water: 3, bramble: 2 };
const two = (G) => G.duo.on, mine = (G, k) => G.state.story.n[G.who]?.[k] || 0;
const part = (G, k, solo) => (two(G) ? [Math.min(SHARE[k], mine(G, k)), SHARE[k]] : solo);
const field = () => ({ x: F.x + 3, z: F.z + 1, y: 0.7 });
/** The steps of the first day. hint: standing instruction. at: where the pointer goes. done(G): checked twice a second. need(G): something this step cannot do without; one device looks after it. */
const STEPS = {
  door: { hint: (G) => (G.touch ? 'To walk, push your left thumb upwards. Let’s head over to the front door.' : 'Walk about with W A S D or the arrow keys. Let’s head over to the front door.'), at: () => ({ ...COTTAGE.door, y: 2.2 }), done: (G) => G.world.loc !== 'out', next: 'soup' },
  bed: { hint: () => 'Walk over to the bed, and then press the big round button.', at: (G) => { const b = G.house?.bedSpot?.(G.who); return b && { ...b, y: 1.3 }; }, next: 'morning' },
  letter: { hint: (G) => (G.world.loc === 'out' ? 'There is a letter waiting in the postbox. Go and open it up.' : 'Pop out through the front door. There is a letter waiting in the postbox.'), at: () => ({ ...HOME.postbox, y: 1.7 }), need: (G) => { if (!G.state.post.got.first) G.story._firstLetter(); }, done: (G) => (two(G) ? !!G.story.atPost : G.count('radish_seed') >= 6 || G.state.story.seeds), next: (G) => (two(G) ? 'read' : 'dig') },
  dig: { hint: (G) => (two(G) ? 'Choose the hoe, and then drag a finger across three squares in the field to dig them.' : 'Choose the hoe, and then drag a finger across six squares in the field to dig them.'), at: field, need: (G) => G.story._giveSeeds(), done: (G) => (two(G) ? mine(G, 'dig') >= SHARE.dig : tiles(G).tilled >= 6), next: 'plant', count: (G) => part(G, 'dig', [Math.min(6, tiles(G).tilled), 6]) },
  plant: { hint: (G) => (two(G) ? 'Now choose the seed bag, and drag across three of the squares you dug to plant them.' : 'Now choose the seed bag, and drag across the six squares you dug to plant them.'), at: field, need: (G) => { const st = G.story, short = two(G) && !G.count('radish_seed') && tiles(G).planted < 6; st._dry = short ? (st._dry || 0) + 0.5 : 0; if (st._dry > 6) { st._dry = 0; G.add('radish_seed', 6 - tiles(G).planted, { quiet: true }); } }, done: (G) => (two(G) ? mine(G, 'plant') >= SHARE.plant : tiles(G).planted >= 6 || (G.count('radish_seed') === 0 && tiles(G).planted > 0)), next: 'water', count: (G) => part(G, 'plant', [Math.min(6, tiles(G).planted), 6]) },
  water: { hint: (G) => (two(G) ? 'Next, choose the watering can, and give three squares a lovely drink.' : 'Next, choose the watering can, and give all six squares a lovely drink.'), at: field, done: (G) => { const t = tiles(G); return G.time.wet || t.watered >= Math.max(1, Math.min(6, t.planted)) || (two(G) && mine(G, 'water') >= SHARE.water); }, next: 'bramble', count: (G) => part(G, 'water', [Math.min(6, tiles(G).watered), 6]) },
  bramble: { hint: (G) => `Choose the sickle, and tidy away ${two(G) ? 'two' : 'three'} brambles or tufts of grass.`, at: (G) => G.farm?.nearest?.('bramble', G.player.pos) || { x: F.x - 2, z: F.z + 2, y: 0.8 }, done: (G) => (two(G) ? mine(G, 'bramble') >= SHARE.bramble : G.state.story.cut >= 3), next: 'key', count: (G) => part(G, 'bramble', [Math.min(3, G.state.story.cut), 3]) },
  gate: { hint: () => 'The brass key fits the old gate behind the cottage. Let’s go and open it!', at: () => ({ ...HOME.gardenGate, y: 1.6 }), need: (G) => G.story._giveKey(), done: (G) => (!!G.state.flags.gardenopen || G.buildings?.gateOpen === true) && (!two(G) || (G.world.loc === 'out' && G.player.distTo(HOME.gardenGate) < 9)), next: 'gateopen' },
  village: { hint: () => 'Follow the lane east to the village, and say a friendly hello to Marla the baker.', at: (G) => { const m = G.people?.actor?.('marla'), f = frontOf(shop('bakery'), 1); return m && !m.hidden && m.loc === 'out' && Math.hypot(m.pos.x - f.x, m.pos.z - f.z) < 14 ? { x: m.pos.x, z: m.pos.z, y: 2.3 } : { ...f, y: 2.2 }; }, done: (G) => (two(G) ? !!mine(G, 'marla') : G.state.story.marla), next: 'loaf' },
  share: { hint: (G) => (two(G) ? (G.story._atHome() ? (G.duo.near(3) ? `Press the big round button to share the loaf with ${G.partner.name}.` : `Find ${G.partner.name}, and share the loaf while it is still warm.`) : 'Carry the warm loaf home together, and meet by the front door.') : `Carry the warm loaf home. Then tap ${G.partner.name} and choose “Give a snack”.`), at: (G) => (two(G) && G.story._atHome() && G.duo.live ? { x: G.partner.pos.x, z: G.partner.pos.z, y: 2.1, loc: G.partner.loc } : { ...COTTAGE.door, y: 2.2 }), need: (G) => G.story._giveLoaf(), done: (G) => (two(G) ? !!G.state.story.shared : (G.state.stats.snacks || 0) > 0 || G.count('bread') === 0), next: 'end' },
};
const tiles = (G) => G.farm?.counts?.() || { tilled: 0, planted: 0, watered: 0 };

export default {
  id: 'story', defaults: () => ({ step: null, cut: 0, marla: false, seeds: false, told: {}, seasons: 0, n: { bo: {}, ba: {} }, shared: false, loaf: false }),
  init(G) { G.story = this; this.G = G; G.touch = navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches; G.sleep = () => this.sleep(); this.shown = new Set(); this.page = 0; },
  get s() { return this.G.state.story; },
  start(G) {
    addCSS(`#morning{left:50%;top:calc(16px + var(--safeT));transform:translateX(-50%);width:min(560px,56vw);padding:18px 26px 20px;pointer-events:auto;z-index:12;animation:rise2 .5s cubic-bezier(.2,1.3,.4,1)}#morning h3{font-size:24px;color:var(--berry);display:flex;align-items:center;gap:10px}#morning ul{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:7px}#morning li{display:flex;gap:10px;align-items:center;font-size:17px;font-weight:700;line-height:1.2}#morning li .ico{width:32px;height:32px}@keyframes rise2{from{transform:translate(-50%,-60px);opacity:0}}#hint .c{color:var(--leaf2);margin-left:8px;font-family:'Baloo 2'}#hint .both{margin:-6px 0 -6px 12px}`);
    this.ptr = el('div', { id: 'ptr' }, el('div.a'), el('div.p', { html: icon('paw') })); G.ui.root.append(this.ptr);
    if (G.test && !G.q.has('story')) { this.s.step = 'free'; G.companion.follow(true, true); }
    G.bus.on('clear', () => { this.s.cut++; if (this.s.step === 'bramble') this._did('bramble'); }); G.bus.on('chat', (id) => { if (id === 'marla') { this.s.marla = true; this._did('marla'); } });
    G.bus.on('dig', (n) => this._did('dig', n)); G.bus.on('plant', () => this._did('plant')); G.bus.on('water', (n) => this._did('water', n));
    G.bus.on('harvest', () => this.chapter('harvest')); G.bus.on('built', (id) => { G.sched.after(3, () => { if (CHAPTERS[id]) this.chapter(id); if (['kitchen', 'bathroom', 'bedroom', 'living', 'sunroom', 'side', 'stairs', 'west', 'east', 'attic', 'cellar', 'tower'].every((r) => G.state.builder.done[r])) this.chapter('allrooms'); }); });
    G.bus.on('animal', () => this.chapter('animal')); G.bus.on('festival', () => G.sched.after(4, () => this.chapter('festival'))); G.bus.on('keepsake', () => G.sched.after(3, () => { this.chapter('keepsake'); if (Object.keys(G.state.stamps.keepsakes || {}).length >= 14) this.chapter('keepsakes'); })); G.bus.on('friend', (id, cup) => { if (cup === 5) G.sched.after(3, () => this.chapter('friend')); });
    for (const t of TIPS) if (t.on) G.bus.on(t.on, (...a) => { if (this.s.step === 'free' && !G.state.tips[t.id] && (!t.test || t.test(G, ...a))) G.sched.after(2.5, () => G.ui.tip(t.id, t.text)); });
    G.bus.on('awake', (i) => this._awake(i)); G.duo.hear('chapter', (id) => this._chapter(id)); G.duo.hear('share', () => this._share());
    if (G.state.started && this.s.step === 'opening') this.begin({ again: true }); else if (G.state.started && this.s.step && this.s.step !== 'free') this._enter(this.s.step, true);
    if (G.duo.on) { const l = G.state.duo.miss[G.who]; if (l.length) { const ids = l.splice(0); for (const id of ids) this._chapter(id); } }
  },
  /** Who plays which part. With two players the same bear says the same line on both screens. */
  get cast() { const G = this.G; return G.duo.on ? [G.bears.bo, G.bears.ba] : [G.player, G.partner]; },
  _did(k, n = 1) { const G = this.G; if (this.s.step === 'free' || !G.duo.on) return; const m = (this.s.n[G.who] ??= {}); m[k] = (m[k] || 0) + n; G.dirty = true; },
  /** In the story each bear has an own share to dig, plant and water. True, or a friendly reason why not. */
  may(tool) { const G = this.G, st = at(this.s.step); if (!G.duo.on || this.s.step === 'free' || st < 0) return true; const k = { hoe: 'dig', seed: 'plant', can: 'water' }[tool]; if (!k || st > at(k) || mine(G, k) < SHARE[k]) return true; return `[wink] I’ve done my three. The others are for ${G.duo.name}!`; },
  names(t) { const [P, p] = this.cast; return t.replace(/\{me\}/g, P.name).replace(/\{you\}/g, p.name).replace(/\{mate\}/g, this.G.partner.name); },
  pages(list) { return list.map((p) => ({ ...p, text: this.names(p.text) })); },
  /** In the story every page waits until both players have turned it. */
  get together() { return this.G.duo.on && this.s.step !== 'free' ? () => { const D = this.G.duo, key = [at(this.s.step), ++this.page]; return { mark: D.mark(key), pass: () => D.both(key) }; } : undefined; },
  tell(list, o) { return this.G.ui.narrate(this.pages(list), { gate: this.together, ...o }); },
  talk(who, lines) { return who.talk(lines, { gate: this.together }); },
  say(who, text, o) { return who.say(text, { ...o, local: true }); },
  /** Tell a milestone chapter once. If the other player is away it is kept for them. */
  chapter(id) { const c = CHAPTERS[id], D = this.G.duo; if (!c || this.s.told[id] || this.s.step !== 'free') return; this.s.told[id] = this.G.time.day; this._chapter(id); if (D.on) { if (D.with) D.send('chapter', id); else this.G.state.duo.miss[D.them].push(id); } },
  _chapter(id) { const c = CHAPTERS[id]; if (!c || this.shown.has(id)) return; this.shown.add(id); this.G.sched.after(1.2, async () => { while (this.G.ui.busy || this.G.locked) await this.G.sched.wait(0.6); this.tell(c.pages.map((text, i) => ({ text, title: i ? undefined : c.title, art: c.icon }))); }); },
  // ------------------------------------------------------------ the opening
  /** skip: start on the first morning with everything the introduction gives. again: the page was loaded afresh in the middle of the opening. */
  async begin({ skip = false } = {}) {
    const G = this.G, s = G.state, D = G.duo; s.started = true; G.time.hold('intro'); s.time.day = 1; G.companion.follow(true, true);
    if (skip) { s.time.min = 360; if (D.lead && !s.flags.brasskey) { G.add('radish_seed', 6, { quiet: true }); G.add('brasskey', 1, { quiet: true }); G.add('bread', 1, { quiet: true }); } s.flags.brasskey = true; s.flags.intro = true; this.s.marla = false; const [P, p] = this.cast; P.place(COTTAGE.door.x, COTTAGE.door.z + 1.2, 0, 'out'); p.place(COTTAGE.door.x + 1.2, COTTAGE.door.z + 1.4, 0, 'out'); G.ui.cutscene(false); G.cam.release(); G.cam.snap(); this.s.step = 'free'; G.time.release('intro'); G.save(true); await this.tell(ENDING1.slice(2)); return; }
    this.s.step = 'opening'; this.page = 0; G.save(true); s.time.min = 18 * 60 + 40; G.lock('intro'); G.ui.cutscene(true); await D.both([0, 0]); D.puppet('opening'); G.cam.taken = null; const [P, p] = this.cast, tansy = G.people?.actor?.('tansy');
    G.arrival?.remove(); const A = new Arrival(G); A.seat(P, p); G.companion.busy = true; G.cam.shot({ x: 54, y: 0.8, z: 31.6, yaw: -0.62, pitch: 0.24, dist: 8.6 }, 0); G.audio.sfx('pony', { vol: 0.6 });
    const follow = G.sched.every(0, () => { if (!G.cam.taken || !this._riding) return false; G.cam.taken.x = A.x - 1.2; G.cam.taken.z = 31.6; }); this._riding = true;
    await this.tell(OPENING); A.hurry(); while (!A.arrived) await G.sched.wait(0.1); this._riding = false; follow(); G.audio.sfx('bell'); G.audio.sfx('pony', { vol: 0.8 }); G.cam.shot({ x: 25.4, y: 1, z: 30, yaw: -0.38, pitch: 0.3, dist: 9.8 }, 1.6); await G.sched.wait(0.9);
    A.down(); P.place(26.6, 30.6, Math.PI, 'out'); p.place(28, 30.5, Math.PI, 'out'); G.audio.sfx('pop');
    if (tansy) { this._tansy = true; tansy.stop(); tansy.busyStory = true; tansy.place(23, 27.4, 0.4, 'out'); tansy.hidden = false; }
    await G.sched.wait(0.7); await this.talk(p, '[love] Is that it? Is that really our cottage? Oh, it is perfect!'); await this.talk(P, '[think] The chimney does look a little bit wonky, you know.'); await this.talk(p, '[laugh] So are you, and I love you all the same. Come on, let’s go!');
    P.walkTo(24.6, 29.2); await p.walkTo(25.8, 29.4); if (tansy) { P.faceTo(tansy); p.faceTo(tansy); await G.sched.wait(0.4); await this.talk(tansy, ['[happy] Ah, here come the new bears at last. You certainly took your time.', '[wink] So did I, mind you. I set off to meet you on Tuesday.', '[happy] My name is Tansy, and I used to farm this land, a long while ago.', '[love] I have left some soup warming on the stove. Eat it all up, and sleep well.', '[wink] The valley wakes up very early, my dears, and it is well worth seeing.', '[laugh] Oh, and don’t fret about Pudding. That clever pony knows her own way home.']); tansy.busyStory = false; tansy.walkTo(31, 32).then(() => { this._tansy = false; G.people?.resume?.('tansy'); }); }
    const bags = A.unload(); G.audio.sfx('plop'); G.sched.after(1.5, () => { G.audio.sfx('pony', { vol: 0.6 }); A.leave(); }); this._bags = bags;
    G.companion.busy = false; D.unpuppet('opening'); G.cam.release(); G.cam.want.yaw = 0; G.cam.want.dist = 8; G.ui.cutscene(false); G.unlock('intro'); this._go('door');
  },
  /** On to the next step, as soon as both players have finished this one. */
  async _go(step) {
    const G = this.G, D = G.duo, key = [at(step), 0]; if (this.moving) return; this.moving = true; this.G.ui.hint(null);
    try { if (D.on) { D.reach(key); let t = 0; while (!D.passed(key)) { if ((t += 0.1) > 0.4) this._waitHint(key); await G.sched.wait(0.1); } } } finally { this.moving = false; } G.ui.hint(null); this._hk = null; await this._enter(step);
  },
  _waitHint(key) {
    const G = this.G, D = G.duo, k = STEPS[this.s.step]?.count && SHARE[this.s.step] ? this.s.step : null, n = k ? this.s.n[D.them]?.[k] || 0 : 0, text = !D.live ? `${D.name} isn’t here just now. The story waits for you both.` : this.s.step === 'bed' ? `Good night! Now ${D.name} needs to snuggle in too.` : k ? `Well done! ${D.name} is still busy: ${Math.min(n, SHARE[k])} of ${SHARE[k]}.` : `Lovely! Now let’s wait for ${D.name}.`;
    if (text === this._hk && G.ui.hintBox.classList.contains('on')) return; this._hk = text; G.ui.hint(text); G.ui.hintBox.append(D.mark(key));
  },
  async _enter(step, resumed) {
    const G = this.G, D = G.duo; this.s.step = step; this.page = 0; G.save(); this.at = null; if (D.on) D.reach([at(step), 0]);
    const S = STEPS[step]; if (S) { this.G.ui.hint(null); if (!resumed) this._needs(); G.sched.after(resumed ? 1 : 0.4, () => this._hint()); }
    const p = this.cast[1]; if (at(step) > at('morning')) this._bags?.removeFromParent();
    if (step === 'door' || step === 'soup' || step === 'bed') { G.time.hold('intro'); }
    switch (step) {
      case 'soup': G.ui.hint(null); await G.sched.wait(0.7); await this.tell(INSIDE); await this.talk(p, ['[happy] There is only one bed, and I shall have the left side, please.', '[excited] And tomorrow we can do everything, absolutely everything!']); this._go('bed'); break;
      case 'morning': G.ui.hint(null); await this._firstMorning(); break;
      case 'letter': G.time.release('intro'); this.atPost = false; if (!G.post?.send) { G.add('radish_seed', 6); } if (resumed && !D.on && !G.count('radish_seed')) this._firstLetter(); break;
      case 'read': { G.time.release('intro'); G.ui.hint(null); const l = G.state.post.box.find((q) => q.id === 'first') || FIRST, g = this.together?.(); await G.post.read({ ...l }, true); await g?.pass(); this._go('dig'); break; }
      case 'dig': if (!resumed) { await G.sched.wait(0.4); this.say(p, '[excited] We’ve got seeds! Our little field is just past the lane.').then(() => this.say(p, D.on ? '[happy] Choose the hoe down there. Three squares for you, and three for me!' : '[happy] Choose the hoe down there, and then draw a line across the soil.')); } if (!D.on) G.farm?.ensureSeeds?.(); else { G.state.farm.seed = 'radish_seed'; G.farm._ring(); } break;
      case 'plant': if (!resumed) this.say(p, '[proud] Just look at that lovely dug soil! Now let’s pop the seeds in.', { dur: 5 }); break;
      case 'water': if (!resumed) this.say(p, '[love] All tucked in cosy. I expect they’re thirsty now, so let’s water them.', { dur: 5 }); break;
      case 'bramble': this.s.cut = resumed ? this.s.cut : 0; if (!resumed) this.say(p, '[excited] In four days we shall have radishes! Now, what shall we do next?').then(() => this.say(p, '[surprised] Ooh. Those brambles are looking at me in a funny way.')); break;
      case 'key': G.ui.hint(null); await G.sched.wait(0.6); if (D.on || !G.state.flags.brasskey) { this._giveKey(); G.save(true); await G.ui.card({ title: 'A brass key!', text: 'It was fast asleep under the brambles. The little tag on it says “back garden”.', art: icon('scene_key'), gate: this.together }); } this.say(p, '[excited] There’s an old gate behind the cottage! I bet this key fits it!', { dur: 5 }); this._go('gate'); break;
      case 'gateopen': G.ui.hint(null); await G.sched.wait(1.2); await this.tell(CHAPTERS.garden.pages.map((text, i) => ({ text, title: i ? undefined : CHAPTERS.garden.title, art: 'scene_key' }))); this.s.told.garden = 1; this.say(p, '[laugh] We’ve got a whole jungle in the garden! I’m ever so hungry, though.').then(() => this.say(p, '[love] I can smell fresh bread. It’s coming from the east, I’m sure of it.')); this._go('village'); break;
      case 'loaf': G.ui.hint(null); await G.sched.wait(0.5); while (G.ui.busy || G.locked) await G.sched.wait(0.3); this._giveLoaf(); { const m = G.people?.actor?.('marla'); if (m) { await this.talk(m, ['[happy] Here, take this loaf. No buttons, mind, because your first one is free.', '[wink] But you must share it between you. Loaves can always tell.']); } else await G.ui.card({ title: 'A warm loaf', text: 'Marla pressed a warm loaf into your paws. “Your first one is free,” she said, “but you must share it.”', icon: 'bread', gate: this.together }); } this._go('share'); break;
      case 'end': G.ui.hint(null); await G.sched.wait(2.6); while (G.ui.busy || G.locked) await G.sched.wait(0.3); G.state.flags.intro = true; await this.tell(ENDING1); this.s.step = 'free'; this.at = null; if (D.on) D.reach([at('free'), 0]); G.save(true); G.ui.tabs.classList.add('words'); G.sched.after(14, () => G.ui.tabs.classList.remove('words')); break;
    }
  },
  _hint() { const G = this.G, S = STEPS[this.s.step]; if (!S || this.moving) return; const c = S.count?.(G); const t = S.hint(G); const k = t + (c || ''); if (k === this._hk && G.ui.hintBox.classList.contains('on')) return; this._hk = k; G.ui.hint(t); if (c) G.ui.hintBox.append(el('span.c', { text: `${c[0]} of ${c[1]}` })); },
  // ------------------------------------------------------------ things the story gives. Each one comes once, whoever is looking after it.
  _needs() { const G = this.G; if (G.duo.lead) STEPS[this.s.step]?.need?.(G); },
  _firstLetter() { this.G.post?.send?.({ ...FIRST }); },
  _giveSeeds() { const G = this.G, s = this.s; if (!G.duo.on || !G.duo.lead || s.seeds) return; s.seeds = true; const P = G.state.post, i = P.box.findIndex((l) => l.id === 'first'), l = i < 0 ? FIRST : P.box.splice(i, 1)[0]; P.got.first ??= G.time.day; P.last.first = G.time.day; P.read++; P.old.push({ id: 'first', from: l.from, title: l.title, text: l.text.split(/\n+/), sign: l.sign, day: G.time.day }); G.add('radish_seed', 6); G.bus.emit('post'); },
  _giveKey() { const G = this.G; if (!G.duo.lead || G.state.flags.brasskey) return; G.state.flags.brasskey = true; G.add('brasskey', 1, { quiet: true }); },
  _giveLoaf() { const G = this.G; if (!G.duo.lead || this.s.loaf) return; this.s.loaf = true; if (G.count('bread') < 1) G.add('bread', 1); },
  _atHome() { const G = this.G; return G.world.loc !== 'out' || (G.world.zone === 'home' && G.player.distTo(COTTAGE.door) < 16); },
  /** Two players break the loaf in half. The one who offers it tells the other device. */
  offerLoaf() { const G = this.G; if (this.s.step !== 'share' || !G.duo.on) return false; if (this.s.shared || this._sharing || this.moving) return true; if (!this._atHome()) { G.player.say('[think] It ought to be shared at home, by our own front door.'); return true; } if (!G.duo.near(3.2)) return false; G.duo.send('share'); this._share(true); return true; },
  async _share(first) {
    const G = this.G, P = G.player, p = G.partner; if (this._sharing) return; this._sharing = true; G.lock('share'); try { P.stop(); await P.faceTo(p, 0.2); G.audio.sfx('pop'); P.play('eat', { dur: 3 }); G.ui.emote(P, 'heart'); await G.sched.wait(3.2); if (first) { G.take('bread', 1, { any: true }); G.stat('snacks'); G.state.companion.hugs++; this.s.shared = true; G.save(true); } P.play('happy', { dur: 1.4 }); await G.sched.wait(0.6); } finally { G.unlock('share'); this._sharing = false; }
  },
  async _firstMorning() {
    const G = this.G, D = G.duo, t = G.state.time; G.lock('night'); await G.ui.fade(async () => { t.day = 1; t.min = 360; this._up(); if (D.lead) this._firstLetter(); G.save(true); }, 'Good night, sleep tight…'); G.unlock('night'); this._lying = false; G.audio.sfx('bird'); await this.tell(MORNING); this.say(this.cast[1], '[excited] Post! I heard the little flag on the postbox go up!', { dur: 5 }); G.player.play('stretch', { dur: 2 }); this._go('letter');
  },
  /** Out of bed: stand beside it. */
  _up() {
    const G = this.G; G.house?.unbed?.(); for (const q of [G.player, G.partner]) { if (q.remote) continue; q.lift = 0; q.keepAnim = false; q.idle(); } const b = G.house?.bedSpot?.(G.who); if (!b) return; const two = G.duo.on && G.who === 'ba' ? 1 : 0, g = G.world.gridOf(b.loc), f = g.nearestFree(b.x + 1.2, b.z + 0.6 + two * 0.7, 4) || b; G.player.place(f.x, f.z, 0, b.loc); if (!G.partner.remote) { const f2 = g.nearestFree(f.x + 0.9, f.z + 0.5, 4) || f; G.partner.place(f2.x, f2.z, 0, b.loc); }
  },
  /** Into bed: my own side, and the other bear too when nobody is playing that one. */
  _lie() { const G = this.G, P = G.player, p = G.partner, a = G.house?.bedSpot?.(P.id), b = G.house?.bedSpot?.(p.id); if (!a || a.loc !== P.loc) return false; for (const [q, s] of [[P, a], [p, b || a]]) { if (q.remote) continue; if (q.loc !== P.loc) q.loc = P.loc; q.place(s.x, s.z, s.face, s.loc); q.lift = s.y || 0; q.keepAnim = true; q.settle(); q.play('sleep'); } G.audio.sfx('yawn'); G.ui.emote(P, 'sleep'); return true; },
  // ------------------------------------------------------------ sleeping
  async sleep() {
    const G = this.G, D = G.duo; if (this.moving || this._lying) return; if (this.s.step === 'bed') { if (D.on) { this._lying = this._lie(); G.lock('night'); } return this._go('morning'); } if (this.s.step === 'door' || this.s.step === 'soup') return;
    if (this.s.step !== 'free' && D.on) { G.player.say('[happy] Not yet! The story isn’t finished, and I want to know what happens next.'); return; }
    if (G.time.min < 18 * 60) { G.player.say(rand.pick(['[sad] It is far too early for bed just yet, more’s the pity.', '[think] Beds are for after six o’clock. That is the rule.', '[happy] I’m not sleepy yet. I checked, and checked again.'])); return; }
    const fl = G.festivals?.today?.(); const yes = await G.ui.ask('Is it time for bed?', `${fl && G.time.hour < 20 && G.time.hour > 9 ? 'The festival is still going on, you know. ' : ''}${D.live ? `The day ends when you and ${D.name} are both tucked in. Then the crops will grow, and a new morning comes.` : D.on ? `${D.name} isn’t here just now, so the night will pass without waiting. The crops will grow, and everything will be saved for you both.` : 'When you go to sleep, the day will end, the crops will grow, and everything will be saved for you.'}`, [{ id: true, text: 'Good night', icon: 'wx_moon' }, { id: false, text: 'Not yet', kind: 'plain' }], { icon: 'bed' }); if (!yes) return;
    if (D.live) return this._bedTogether(); G.lock('bed'); G.companion.busy = true; G.time.hold('bed');
    try { if (this._lie()) await G.sched.wait(1.5); this._inBed = true; await G.nextDay(); } finally { G.unlock('bed'); G.time.release('bed'); G.companion.busy = false; }
  },
  /** Two players go to bed: the day ends when both are tucked in. */
  async _bedTogether() {
    const G = this.G, D = G.duo, day = G.time.day; G.lock('bed'); this._lying = this._lie(); D.myBed = true; D.send('bed', true); G.save(true); let up = false, chip = null;
    try {
      while (!up && D.live && !D.theirBed && G.time.day === day && !G._night) { chip ??= D.chip(`Waiting for ${D.name} to snuggle in…`, null, { text: 'Get up again', act: () => { up = true; } }); await G.sched.wait(0.1); } chip?.remove(); if (G._night || G.time.day !== day) { this._inBed = true; while (G._night) await G.sched.wait(0.1); return; }
      if (up) { D.myBed = false; D.send('bed', false); this._up(); return; } this._inBed = true; await G.sched.wait(1.2); if (!D.live) { D.myBed = false; G.companion.busy = true; this._lie(); await G.nextDay(); G.companion.busy = false; return; }
      if (D.lead) { D.send('night', { day }); await G.nextDay(); } else { let t = 0; while (G.time.day === day && !G._night && D.live && (t += 0.05) < 12) await G.sched.wait(0.05); if (G.time.day === day && !G._night) { this._inBed = false; D.myBed = false; D.send('bed', false); this._up(); } while (G._night) await G.sched.wait(0.1); }
    } finally { chip?.remove(); G.unlock('bed'); this._lying = false; D.myBed = false; }
  },
  morning(G, news, { allNight }) {
    if (this._inBed) { this._inBed = false; this._up(); } else for (const q of [G.player, G.partner]) if (!q.remote) { q.lift = 0; q.keepAnim = false; q.idle(); }
    if (allNight) G.state.time.tired = true; this._yawn = allNight ? 4 : 0;
  },
  async _awake({ allNight, newSeason, news }) {
    const G = this.G; if (G.time.day === 57) this.chapter('year');
    if (newSeason) { G.save(true); if (G.land?.glide && G.world.loc === 'out') await G.land.glide(); else if (G.land?.glide) { const P = G.player, k = { loc: P.loc, x: P.pos.x, z: P.pos.z }; try { await G.world.enter('out', COTTAGE.door.x, COTTAGE.door.z + 1, 0, { withPartner: true }); await G.land.glide(); } catch (e) { console.error(e); } void k; } const set = SEASON_PAGES[G.time.season]; await this.tell(set[G.time.year > 1 ? 1 : 0]); }
    if (allNight) { this.say(this.cast[1], '[sleepy] We stayed up all night long! I’m so tired that I can see two breakfasts.'); }
    this.card(news || []);
  },
  /** The gentle morning card. It leaves by itself. */
  card(news) {
    const G = this.G, t = G.time; document.getElementById('morning')?.remove(); const w = { sun: 'A lovely sunny day', rain: 'A rainy day. The sky is watering everything outdoors for you', storm: 'A stormy day. Cosy indoors, and very brave outside', breeze: 'A breezy, blowy day', haze: 'A warm and hazy day', snow: 'Soft snow is falling', fog: 'A foggy, quiet day' }[t.weather];
    const ready = G.farm?.cropsReady?.() || 0, list = [{ icon: 'wx_' + t.weather, text: w + '.' }, ...news]; if (ready) list.push({ icon: 'basket', text: `${plural(ready, 'plant is', 'plants are')} ready and waiting to be picked.` });
    const f = G.festivals?.next?.(); if (f && f.inDays <= 1) list.push({ icon: 'fest_' + f.festival.id, text: f.inDays ? `Don’t forget, ${f.festival.name} is tomorrow.` : `Hooray! ${f.festival.name} is today, from ten o’clock on the green!` });
    const n = el('div.felt', { id: 'morning', onpointerdown: (e) => { e.stopPropagation(); n.remove(); } }, el('h3', {}, ico('season' + t.season), `Good morning! ${t.seasonName} ${t.dayOfSeason}`), el('ul', {}, list.slice(0, 7).map((x) => el('li', {}, ico(x.icon), el('span', { text: x.text }))))); G.ui.root.append(n); G.sched.after(8 + list.slice(0, 7).reduce((a, x) => a + x.text.length, 0) * 0.055, () => n.remove());
  },
  // ------------------------------------------------------------ the pointer
  /** Show the way to a point {x,z,y,loc} for some seconds. */
  point(at, secs = 12) { this.at = at; this._atT = secs; },
  _pointer(dt) {
    const G = this.G, S = STEPS[this.s.step]; let a = S && !G.ui.root.classList.contains('cut') ? S.at?.(G) : null; if (!a && this.at) { this._atT -= dt; if (this._atT <= 0 || (G.world.loc === 'out' && G.player.distTo(this.at) < 2)) this.at = null; a = this.at; }
    const here = G.world.loc; if (a && (a.loc || 'out') !== here) a = here === 'out' ? { ...COTTAGE.door, y: 2.2 } : G.house?.exitSpot?.() || null;
    const on = !!a && !G.ui.busy && !G.locked; this.ptr.classList.toggle('on', on); if (!on) return;
    V.set(a.x, a.y ?? 1.2, a.z).project(G.camera); let x = V.x, y = V.y; const behind = V.z > 1; if (behind) { x = -x; y = -Math.abs(y) - 0.5; } const m = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.74); const off = behind || m > 1; if (m > 1) { x /= m; y /= m; } const px = (x * 0.5 + 0.5) * innerWidth, py = (-y * 0.5 + 0.5) * innerHeight - (off ? 0 : 34 + Math.sin(G.player.G.state.played * 5) * 6);
    const ang = off ? Math.atan2(-y, x) : Math.PI / 2; this.ptr.style.transform = `translate(${px}px,${py}px)`; this.ptr.firstChild.style.transform = `rotate(${ang - Math.PI * 0.75}rad)`;
  },
  update(G, dt) {
    G.arrival?.tick(dt); if (!G.state.started) return; if (this._lying && this.moving && !G.player.keepAnim) this._lie(); this._pointer(dt); this._c = (this._c || 0) + dt; if (this._c < 0.4) return; const d = this._c; this._c = 0; const st = this.s.step, S = STEPS[st];
    if (S && !this.moving) this._needs(); if (S && !G.locked && !this.moving) { this._hint(); if (S.done?.(G)) { const n = typeof S.next === 'function' ? S.next(G) : S.next; G.audio.sfx('sparkle'); this._go(n); } }
    if (st === 'free') { const T = G.state.tips; T._t = (T._t || 0) + d; for (const t of TIPS) if (t.after && T._t > t.after && !(t.id === 'swap' && G.duo.on) && !G.state.tips[t.id] && !G.locked && !G.ui.busy) { G.ui.tip(t.id, t.text); break; } if (this._yawn > 0 && G.time.hour < 12) { this._yawn -= d * 0.05; if (rand() < 0.02 && !G.player.anim && G.player.vel < 0.1) { G.player.play('yawn', { dur: 2 }); G.audio.sfx('yawn'); } } }
  },
};
