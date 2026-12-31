// Eight festivals a year on the village green, plus the real dates you add yourself.
import { Stage, tickStage } from './festivals/stage.js';
import { crown, make } from './festivals/props.js';
import { together, STAR } from './festivals/play.js';
import blossom from './festivals/blossom.js';
import seedfair from './festivals/seedfair.js';
import regatta from './festivals/regatta.js';
import derby from './festivals/derby.js';
import harvest from './festivals/harvest.js';
import moon from './festivals/moon.js';
import snowbear from './festivals/snowbear.js';
import longnight from './festivals/longnight.js';
import * as THREE from 'three';
import { GREEN, BANDSTAND, COTTAGE } from '../world/layout.js';
import { FESTBOARDS } from '../world/buildings.js';
import { el, addCSS } from '../core/util.js';
import { MAT } from '../gfx/kit.js';
import { ico } from '../ui/ui.js';

addCSS(`.fb-row{display:flex;gap:16px;align-items:center;width:100%;text-align:left;pointer-events:auto;background:#fffdf6;border:3px solid var(--cream3);border-radius:26px 20px 28px 18px;padding:14px 18px;margin-bottom:12px;min-height:92px;color:var(--cocoa);font:600 18px/1.25 'Nunito',sans-serif}.fb-row.big{background:#fff3c9;border-color:var(--berry)}.fb-row>.ico{width:68px;height:68px;flex:none}.fb-row>div{flex:1}.fb-row b{display:block;font:700 24px/1.1 'Baloo 2'}.fb-row.early{opacity:.55}.fb-row .btn{pointer-events:none;flex:none}`);
const PLAN = [
  [blossom, 'Blossom Picnic', 'marla', 'Lay out a great big rug, fill it with tasty dishes and share them with everyone.'], [seedfair, 'Seed Fair', 'tilly', 'Swap rare seeds with your neighbours, and race little wind-up snails.'],
  [regatta, 'Lantern Regatta', 'nori', 'Fold a little paper boat, pop a light inside and float it down the brook.'], [derby, 'Fishing Derby', 'nori', 'Catch your very biggest fish, and Nori will measure the best three.'],
  [harvest, 'Harvest Table', 'tansy', 'Bring your finest crop and your finest dish to share at one long table.'], [moon, 'Moon Night', 'tansy', 'A night of stories and moon cakes, under the glowing lantern koi.'],
  [snowbear, 'Snow Bear Contest', 'oswin', 'Roll the snow, stack it high and dress up a snow bear.'], [longnight, 'The Long Night', 'alder', 'Presents and songs, with a light in every single window.'],
];
const LIST = PLAN.map(([def, name, host, blurb], i) => ({ id: def.id, name, host, blurb, season: i >> 1, day: i % 2 ? 13 : 7, def })), BY = Object.fromEntries(LIST.map((f) => [f.id, f]));
const OPEN = 600, SHUT = 1200, PAY = [0, 60, 100, 150], v3 = new THREE.Vector3();
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default {
  id: 'festivals', list: LIST, Stage,
  defaults: () => ({ done: {}, best: {}, sides: {}, us: {}, mem: {}, saved: null, crown: null, swap: {}, dates: [], party: null }),
  init(G) { G.festivals = this; this.G = G; this.wearing = {}; this.play = null; },
  start(G) {
    this.s = G.state.festivals; this.dress(); this._crowns();
    const when = () => !this.play && this.isOn(), P = [[GREEN.x, GREEN.z + 3.2], [GREEN.x - 5.2, GREEN.z + 1.6], [GREEN.x + 5.2, GREEN.z + 1.6], [GREEN.x, BANDSTAND.z + 4.6]], F = () => this.today();
    const spot = (id, [x, z], pic, label, show, act) => { const s = { id: 'fest_' + id, x, z, r: 2.2, h: 1.4, priority: 4, label, icon: 'star', when: () => when() && show(F()), act }; G.world.addSpot(s); const q = G.world.spots.get('fest_' + id); Object.defineProperty(q, 'icon', { get: () => pic(F()) || 'star' }); Object.defineProperty(q, 'label', { get: () => label(F()) || '' }); };
    spot('main', P[0], (f) => f && 'fest_' + f.id, (f) => f && (this.didMain(f) ? 'Play again: ' : '') + (f?.def.main.label || ''), () => true, () => this.main());
    for (let i = 0; i < 2; i++) spot('side' + i, P[i + 1], (f) => f?.def.sides[i]?.icon, (f) => f?.def.sides[i]?.label, (f) => !!f.def.sides[i], () => this.side(i));
    spot('us', P[3], () => 'hug', (f) => f?.def.us.label, (f) => this.s.us[f.id] !== this.key(f), () => this.us());
    FESTBOARDS.forEach((b, i) => G.world.addSpot({ id: 'fest_board' + i, x: b.x + Math.sin(b.face) * 0.9, z: b.z + Math.cos(b.face) * 0.9, y: 0.2, r: 2.9, h: 2.4, priority: 6, icon: 'star', label: 'Festival board', when: () => !this.play && !!this.today() && G.time.min < SHUT, act: () => this.board() }));
    for (const i of [0, 1]) Object.defineProperty(G.world.spots.get('fest_board' + i), 'icon', { get: () => { const f = this.today(); return f ? 'fest_' + f.id : 'star'; } });
    G.world.addSpot({ id: 'datecake', x: COTTAGE.x + 1.5, z: 26.4, r: 1.8, h: 0.8, priority: 5, icon: 'cake', label: 'Eat the cake', when: () => !!this.s.party && this.s.party.d === G.time.day && !this.s.party.ate, act: () => this.cake() });
  },
  // ------------------------------------------------------------ the calendar
  /** The festival held today, or null. */
  today() { const T = this.G.time, s = this.s || this.G.state.festivals; if (s.saved && s.saved.day === T.day) return BY[s.saved.id]; return LIST.find((f) => f.season === T.season && f.day === T.dayOfSeason) || null; },
  isOn() { const m = this.G.time.min; return !!this.today() && m >= OPEN && m < SHUT; },
  key(f) { return `${this.G.time.year}:${f.id}`; },
  didMain(f) { return this.s.done[f.id] === this.key(f); },
  next() { const T = this.G.time, now = T.season * 14 + T.dayOfSeason; let best = null; for (const f of LIST) { let d = f.season * 14 + f.day - now; if (d < 0 || (d === 0 && T.min >= SHUT)) d += 56; if (!best || d < best.inDays) best = { festival: { id: f.id, name: f.name, host: f.host }, inDays: d }; } if (this.s?.saved?.day > T.day) return { festival: BY[this.s.saved.id], inDays: this.s.saved.day - T.day }; return best; },
  last() { const T = this.G.time, now = T.season * 14 + T.dayOfSeason; let best = null; for (const f of LIST) { const d = (now - (f.season * 14 + f.day) + 56) % 56; if (T.day - d < 1) continue; if (d && (!best || d < best.ago)) best = { id: f.id, ago: d }; } return best; },
  /** The big board on the green: everything there is to do today, one tap each. */
  board() {
    const f = this.today(), G = this.G, on = this.isOn(); if (!f) return; const k = this.key(f), done = this.didMain(f), go = (w, fn) => { w.close(); G.sched.after(0.15, fn); }; G.audio.sfx('page');
    const row = (w, { icon, name, note, act, big, did }) => el('button.fb-row' + (big ? '.big' : '') + (on ? '' : '.early'), { onclick: () => (this.isOn() ? go(w, act) : G.ui.toast(G.time.min < OPEN ? 'It all begins at ten o’clock' : 'The festival is over for today', 'fest_' + f.id)) }, ico(icon), el('div', {}, el('b', { text: name }), el('span', { text: note })), on ? el('span.btn' + (did ? '.plain' : ''), { text: did ? 'Again' : 'Join in' }) : null);
    const w = G.ui.window({ title: f.name, icon: 'fest_' + f.id, width: 760, body: (b, win) => { const W = win || { close: () => w.close() };
      if (!on) b.append(el('p', { text: 'It all begins at ten o’clock this morning. Come back to this board and tap whatever you fancy.', style: { fontSize: '20px', margin: '0 0 14px' } }));
      b.append(row(W, { icon: f.def.main.icon, name: f.def.main.label, note: f.blurb, act: () => this.main(), big: !done, did: done }));
      f.def.sides.forEach((d, i) => { const did = this.s.sides[f.id + '/' + d.id] === k; b.append(row(W, { icon: d.icon, name: d.label, note: did ? 'You have already won today’s buttons here, but do play again.' : 'A little extra game, with 25 buttons for joining in.', act: () => this.side(i), did })); });
      if (this.s.us[f.id] !== k) b.append(row(W, { icon: 'hug', name: f.def.us.label, note: 'A quiet moment, just for the two of you.', act: () => this.us() }));
      if (on) b.append(el('p', { text: 'The festival is on until eight o’clock this evening.', style: { fontSize: '18px', margin: '4px 0 0', color: 'var(--cocoa2)' } }));
    } });
  },
  // ------------------------------------------------------------ playing
  async _run(fn, ask) { if (this.play || Stage.cur) return null; const f = this.today(); this.play = f?.id || true; try { if (ask) await this.G.mate.along('fest', ask, `${this.G.player.name} is off to ${f.name}!`, 'fest_' + f.id); return await fn(); } finally { this.play = null; this.G.save?.(); } },
  main(_, joined) {
    const f = this.today(), G = this.G; if (!f) return; return this._run(async () => {
      const again = this.didMain(f), was = this.s.mem[f.id]; if (!again) await G.ui.narrate([{ art: 'fest_' + f.id, title: f.name, text: f.blurb + (was && was.y !== G.time.year && f.def.memory?.(was.m) ? ` Do you remember? Last time, ${f.def.memory(was.m)}.` : '') }]);
      const out = await f.def.main.play(G, this); if (!out) return; const best = this.s.best[f.id] || 0; this.s.best[f.id] = Math.max(best, out.stars); if (out.memory) this.s.mem[f.id] = { y: G.time.year, m: out.memory };
      let pay = 0; if (!again) { this.s.done[f.id] = this.key(f); pay = PAY[out.stars]; G.earn(pay, 'festival'); G.stamp('festivals', f.id); G.stat('festivals'); for (const id in G.state.people?.p || {}) if (id === f.host) G.people.addFriend(id, 20); this.dress(); }
      this.gifts(out.gift, again); await G.ui.card({ title: f.name, art: `<div style="display:flex;gap:10px;justify-content:center">${[1, 2, 3].map((i) => `<span style="width:92px;height:92px;display:block">${STAR(i <= out.stars)}</span>`).join('')}</div>`, text: `${out.line}${pay ? ` You’ve won ${pay} buttons!` : out.stars > best && best ? ' That’s your very best yet!' : ''}`, button: 'Lovely!' }); G.bus.emit('festival', f.id, out.stars); if (!again) G.ui.tip('fest_more', '[excited] There’s lots more to do today. It’s all on the big board by the green!');
    }, !joined && { w: 'main' });
  },
  side(i, joined) { const f = this.today(), G = this.G, d = f?.def.sides[i]; if (!d) return; return this._run(async () => { const out = await d.play(G, this); if (!out) return; const k = f.id + '/' + d.id, y = this.key(f), first = this.s.sides[k] !== y; if (first) { this.s.sides[k] = y; G.earn(25, 'festival'); } this.gifts(out.gift, !first); G.ui.toast(out.line, d.icon); }, !joined && { w: 'side', i }); },
  gifts(g, again) { if (!g || again) return; for (const k in g) if (g[k] > 0) this.G.add(k, g[k]); },
  /** The quiet moment for two. */
  us(_, joined) { const f = this.today(), G = this.G; if (!f) return; return this._run(async () => { const out = await together(G, f, f.def.us, this.s.us[f.id] ? true : false); if (!out) return; this.s.us[f.id] = this.key(f); G.stat('moments'); G.ui.toast('A moment to remember', 'hug'); }, !joined && { w: 'us' }); },
  // ------------------------------------------------------------ crowns made at the picnic stay on until bedtime
  wear(bear, cols) { (this.s.crown ??= {})[bear] = { cols, d: this.G.time.day }; this._crowns(); },
  _crowns() { for (const k in this.wearing) { this.wearing[k].removeFromParent(); delete this.wearing[k]; } for (const id of ['bo', 'ba']) { const c = this.s.crown?.[id]; if (!c || c.d !== this.G.time.day) continue; const m = crown(c.cols); m.scale.setScalar(1.05); this.G.scene.add(m); this.wearing[id] = m; } },
  update(G, dt) {
    tickStage(dt); for (const id in this.wearing) { const a = G.player.id === id ? G.player : G.partner, m = this.wearing[id], r = a.root; a.creature.headTop ? a.headTop(v3) : v3.set(r.position.x, 2, r.position.z); m.position.set(r.position.x, v3.y - 0.14, r.position.z); m.rotation.y = r.rotation.y; m.visible = r.visible && !G.renderOverride; }
  },
  // ------------------------------------------------------------ the day
  dress() { this.G.buildings?.setFestival?.(this.today()?.id || null); },
  minute(G, min) { const f = this.today(); if (!f || G.locked) return; if (min === OPEN && !this.didMain(f)) { G.audio.sfx('bell'); G.ui.toast(`${f.name} has begun! Look for the big board on the green`, 'fest_' + f.id); } if (min === 1080 && !this.didMain(f)) G.ui.toast(`Hurry along, ${f.name} ends at eight o’clock`, 'clock'); },
  morning(G, news) {
    const s = this.s, T = G.time; // a missed festival is kept for you, once
    const y = LIST.find((f) => { const t = T.day - 1; const se = Math.floor(((t - 1) % 56) / 14), d = ((t - 1) % 14) + 1; return f.season === se && f.day === d; }), wasSaved = s.saved?.day === T.day - 1; if (s.saved && s.saved.day < T.day) s.saved = null;
    if (y && !wasSaved && s.done[y.id] !== `${Math.floor((T.day - 2) / 56) + 1}:${y.id}` && !this.today()) { s.saved = { id: y.id, day: T.day }; news.push({ icon: 'fest_' + y.id, text: `The village saved the ${y.name.replace(/^The /, '')} for you, so you wouldn’t miss it. It’s on the green today!` }); }
    this._crowns(); this.dress(); this._party(news);
  },
  // ------------------------------------------------------------ real dates
  _real() { const d = this.G.test?.date ? new Date(this.G.test.date) : new Date(); return { m: d.getMonth(), d: d.getDate(), k: d.toISOString().slice(0, 10) }; },
  _party(news) { const s = this.s, r = this._real(), hit = s.dates.find((q) => q.m === r.m && q.d === r.d); if (!hit || s.party?.k === r.k) return; s.party = { k: r.k, d: this.G.time.day, name: hit.name, ate: false }; this._cakeProp(); news?.push?.({ icon: 'cake', text: `Happy ${hit.name}! Somebody kind has left a cake on your doorstep.` }); },
  _cakeProp() { const G = this.G; this.cakeM?.removeFromParent(); this.cakeM = null; const p = this.s.party; if (!p || p.d !== G.time.day || p.ate) return; const m = make((k) => { k.cyl(0.42, 0.36, 0.06, { color: '#fffaf0', seg: 24 }); k.cyl(0.3, 0.3, 0.24, { y: 0.06, color: '#e8b06a', seg: 24 }); k.cyl(0.31, 0.31, 0.1, { y: 0.24, color: '#ffd3e0', seg: 24 }); for (let i = 0; i < 7; i++) k.ball(0.05, { center: true, x: Math.cos(i * 0.9) * 0.24, y: 0.37, z: Math.sin(i * 0.9) * 0.24, color: '#D9486E' }); k.cyl(0.02, 0.02, 0.2, { y: 0.34, color: '#7CBFE0', seg: 6 }); k.ball(0.04, { center: true, y: 0.58, s: [0.8, 1.4, 0.8], color: '#ffae3a' }); }, MAT.paint); m.position.set(COTTAGE.x + 1.5, G.world.height?.(COTTAGE.x + 1.5, 26.2) || 0, 26.2); G.world.out.add(m); this.cakeM = m; },
  async cake() { const G = this.G, p = this.s.party; p.ate = true; this.cakeM?.removeFromParent(); this.cakeM = null; G.player.play('eat', { dur: 2 }); if (G.partner.distTo(G.player) < 9) G.partner.play('eat', { dur: 2 }); G.audio.sfx('cheer'); await G.ui.card({ icon: 'cake', title: `Happy ${p.name}!`, text: 'There’s a card too, and the whole village has signed it. Pim signed it twice.', button: 'Thank you!' }); G.earn(50, 'gift'); },
  /** The Home Book page for birthdays and other real days. */
  ownDates(body) {
    const s = this.s, G = this.G, box = el('div'), draw = () => {
      const name = el('input', { type: 'text', maxLength: 24, placeholder: 'Birthday, anniversary…', style: 'flex:1 1 220px;min-height:56px;font:600 20px "Nunito",sans-serif;padding:8px 16px;border-radius:16px;border:3px solid var(--cream3);background:#fffdf6;color:var(--cocoa)' }), sel = (o, v) => { const n = el('select', { style: 'min-height:56px;font:700 19px "Nunito",sans-serif;padding:6px 12px;border-radius:16px;border:3px solid var(--cream3);background:#fffdf6;color:var(--cocoa)' }); o.forEach(([i, t]) => n.append(el('option', { value: i, text: t }))); n.value = v; return n; }, r = this._real(), m = sel(MONTHS.map((t, i) => [i, t]), r.m), d = sel(Array.from({ length: 31 }, (_, i) => [i + 1, i + 1]), r.d); for (const n of [name, m, d]) n.addEventListener('keydown', (e) => e.stopPropagation());
      box.replaceChildren(el('p', { text: 'You can add up to six real dates of your own. When the day comes, the village will leave a cake on your step.', style: { fontSize: '19px' } }), ...s.dates.map((q, i) => el('div', { style: 'display:flex;align-items:center;gap:14px;padding:10px 0;border-bottom:2px dashed var(--cream3);font-size:20px' }, ico('cake'), el('b', { text: q.name, style: { flex: 1 } }), el('span', { text: `${q.d} ${MONTHS[q.m]}` }), el('button.btn.plain', { text: 'Remove', onclick: () => { s.dates.splice(i, 1); G.save(); draw(); } }))), s.dates.length < 6 ? el('div', { style: 'display:flex;flex-wrap:wrap;gap:12px;margin-top:18px' }, name, d, m, el('button.btn', { text: 'Add', onclick: () => { const t = name.value.trim(); if (!t) { name.focus(); return; } const days = new Date(2024, Number(m.value) + 1, 0).getDate(); s.dates.push({ name: t, m: Number(m.value), d: Math.min(days, Number(d.value)) }); G.audio.sfx('stamp'); this._party(); G.save(); draw(); } })) : null);
    }; draw(); return body ? (body.append(box), null) : box;
  },
  beforeSave(G) { Stage.fixSave(G); },
};
