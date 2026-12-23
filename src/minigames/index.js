// Nine little games with the neighbours. Three run each day; each first play of the day pays in full and gives a ribbon.
import { el, addCSS, clamp, dist2 } from '../core/util.js';
import { BOARD, shop, BANDSTAND } from '../world/layout.js';
import css from './minigames.css';
import { Stage, starSvg, nameOf } from './frame.js';
import { puppet } from './art.js';
import bun from './bun.js';
import parcel from './parcel.js';
import seeds from './seeds.js';
import fiddle, { SONGS, songsFor } from './fiddle.js';
import quiet, { BUGS, bugArt } from './quiet.js';
import timber from './timber.js';
import tea from './tea.js';
import lily from './lily.js';
import snow from './snow.js';

const GAMES = [bun, parcel, seeds, fiddle, quiet, timber, tea, lily, snow], BY = Object.fromEntries(GAMES.map((g) => [g.id, g]));
const ROTA = ['mg_bun', 'mg_parcel', 'mg_seeds', 'mg_fiddle', 'mg_quiet', 'mg_timber', 'mg_tea', 'mg_lily'];
const PLACE = { mg_bun: 'at the bakery', mg_parcel: 'at the Post Office', mg_seeds: 'at Seed & Sprig', mg_fiddle: 'at the bandstand', mg_quiet: 'at The Nook', mg_timber: 'at Thatch Works', mg_tea: 'at The Long Soak', mg_lily: 'at the Dock Shack', mg_snow: 'at the Dock Shack' };

export default {
  id: 'minigames', games: BY, SONGS, BUGS,
  /** For menus and boards: [{id, name, who, icon, blurb, place}] */
  list: GAMES.map((g) => ({ id: g.id, name: g.name, who: g.who, icon: g.id, blurb: g.blurb, place: PLACE[g.id] })),
  defaults: () => ({ day: 0, done: {}, best: {}, stars: {}, plays: {}, songs: {}, bugs: {} }),
  init(G) {
    G.minigames = this; this.G = G; this.stage = null; addCSS(css);
    if (!('renderOverride' in G)) { G.renderOverride = null; const base = G.render.bind(G); G.render = () => (G.renderOverride ? G.renderOverride() : base()); }
  },
  start(G) {
    for (const g of GAMES) G.people?.addOption?.({ id: g.id, who: g.who, icon: g.id, text: 'Play ' + g.name, when: () => !this.stage && this.today().includes(g.id), act: () => this.play(g.id) });
    (G.uses ??= {}).arcade ??= { icon: 'gamepad', label: 'Play a game', act: () => this.arcade() };
    G.sched.after(2, () => { for (const s of G.world.spots.values()) if (!s.actor && s.loc === 'out' && dist2(s.x, s.z, BOARD.x, BOARD.z) < 2) return; G.world.addSpot({ id: 'mg_board', x: BOARD.x, z: BOARD.z, r: 2, h: 1.4, icon: 'list', label: 'Today’s games', act: () => this.board() }); });
  },
  get st() { return this.G.state.minigames; },
  // ---------- which games, and what they pay
  /** Which games exist by this day of the first year: 3 in spring, 5 in summer, all from autumn. */
  open(day = this.G.time.day) { const n = this.G.state.flags.all || day > 28 ? 8 : day > 14 ? 5 : 3; return ROTA.slice(0, n); },
  /** Today's three. */
  today() {
    const G = this.G, d = G.time.day, k = `${d}|${!!G.state.flags.all}|${G.state.seed}`; if (this._tk === k) return this._td; const pool = this.open(d); const r = G.dayRng('minigames'); let pick = r.shuffle(pool).slice(0, 3);
    if (pool.length > 3) { const y = this._raw(d - 1); const same = pick.filter((g) => y.includes(g)); if (same.length === 3) pick[0] = pool.find((g) => !pick.includes(g)); }
    pick = pick.sort((a, b) => ROTA.indexOf(a) - ROTA.indexOf(b)).map((g) => (g === 'mg_lily' && G.time.season === 3 ? 'mg_snow' : g)); this._tk = k; return (this._td = pick);
  },
  _raw(d) { return d < 1 ? [] : this.G.dayRng('minigames', d).shuffle(this.open(d)).slice(0, 3); },
  _fresh() { const s = this.st, d = this.G.time.day; if (s.day !== d) { s.day = d; s.done = {}; } return s; },
  /** Buttons for a first play: 30 through the first spring, rising gently to 120 by year two. */
  payFor(day = this.G.time.day) { return Math.round((30 + 90 * clamp((day - 14) / 43)) / 5) * 5; },
  // ---------- playing
  /** Play one. Resolves with {score, stars, pay, ribbon} of the last round, or null if they stopped. opts.free: for fun, no pay. */
  async play(id, { free } = {}) {
    const def = BY[id], G = this.G; if (!def || this.stage) return null; free ??= !this.today().includes(id); G.ui.closeAll(); const tok = 'minigame', s = this._fresh(); G.time.hold(tok); if (!def.world) G.lock(tok); G.ui.mini(true); G.ui.root.classList.add('mgon'); G.audio.music?.('minigame'); G.player.stop(); let out = null;
    const first = () => !free && !s.done[id], pay = () => (free ? 0 : first() ? this.payFor() : Math.round(this.payFor() / 2));
    try {
      if (def.before) await def.before(G); const st = (this.stage = new Stage(G, def, { free, pay: pay(), ribbon: first(), best: s.best[id] || 0, stars: s.stars[id] || 0, firstTime: !s.plays[id] }));
      G.renderOverride = () => { if (def.three) st.game?.render3?.(); else if (def.world) G.renderer.render(G.scene, G.camera); st.render(); };
      let r = await st.run();
      while (r && !r.quit) {
        const p = pay(), rib = first(), was = s.best[id] || 0, nb = r.score > was && !!s.plays[id]; const extra = st.game.extra?.() || null; s.plays[id] = (s.plays[id] || 0) + 1; s.best[id] = Math.max(was, r.score); s.stars[id] = Math.max(s.stars[id] || 0, r.stars);
        if (!free) s.done[id] = (s.done[id] || 0) + 1; if (p) G.earn(p, 'minigame'); if (rib) { G.state.ribbons += 1; G.audio.sfx('ribbon'); } G.stat('minigames'); G.stamp('games', id); G.bus.emit('minigame', id, r.score); G.save(); out = { score: r.score, stars: r.stars, pay: p, ribbon: rib };
        if ((await st.results({ ...r, pay: p, ribbon: rib, newBest: nb, best: s.best[id], extra })) !== 'again') break; await st.reset(); r = await st.playOnce();
      }
    } catch (e) { console.error('[minigame ' + id + ']', e); } finally {
      this.stage?.close(); this.stage = null; G.renderOverride = null; try { def.after?.(G); } catch (e) { console.error('[minigame after]', e); } G.audio.music?.(null); G.ui.mini(false); G.ui.root.classList.remove('mgon'); G.time.release(tok); G.unlock(tok); G.resize(); G.save();
    }
    return out;
  },
  update(G, dt) { this.stage?.tick(dt); },
  // ---------- windows
  _tile(g, { shut, sub, onclick }) { const s = this.st, n = s.stars[g.id] || 0; return el('button.gm' + (shut ? '.shut' : ''), { onclick }, puppet(g.who, 92, { mood: 'happy' }, null, { whole: false }), el('div', {}, el('b', { text: g.name }), el('small', { text: sub }), el('div.st', {}, [0, 1, 2].map((i) => el('span', { html: starSvg(i < n ? '#F4B740' : '#EAD9BD') })), s.best[g.id] ? el('em', { text: 'Best ' + s.best[g.id] }) : null))); },
  /** The playroom corner: everything unlocked so far, for fun. */
  arcade() {
    const G = this.G, day = G.time.day, open = new Set(this.open()); if (G.state.flags.all || day > 42) open.add('mg_snow'); const games = GAMES.filter((g) => open.has(g.id)), later = GAMES.length - games.length, found = Object.keys(this.st.bugs).length;
    const w = G.ui.window({
      title: 'Playroom', icon: 'gamepad', width: 940, cls: 'mgmenu', tabs: [
        { id: 'games', label: 'Games', icon: 'gamepad', render: (b, w) => b.append(el('p', { text: later ? 'You can play just for fun, as often as you like. More games will arrive as the seasons turn.' : 'You can play just for fun, as often as you like.' }), el('div.gl', {}, games.map((g) => this._tile(g, { sub: 'with ' + nameOf(g.who), onclick: () => { G.audio.sfx('tap'); w.close(); this.play(g.id, { free: true }); } })))) },
        ...(open.has('mg_quiet') ? [{ id: 'bugs', label: `Little wings ${found}/12`, icon: 'butterfly', render: (b) => b.append(el('p', { text: found ? 'Here are Quill’s drawings of all the little friends you’ve met in Quiet Paws.' : 'Meet some beetles and butterflies in Quiet Paws, and Quill will draw them for you here.' }), el('div.grid', { style: '--tile:140px' }, BUGS.map((q) => { const n = this.st.bugs[q.id]; return el('div.tile' + (n ? '' : '.unknown'), {}, bugArt(q, 84, !n), el('span', { text: n ? q.name : 'Not met yet', style: { fontSize: '18px' } }), n ? el('small', { text: 'Met ' + n + (n === 1 ? ' time' : ' times'), style: { color: 'var(--cocoa2)', fontSize: '16px' } }) : null); }))) }] : []),
      ],
    }); w.el.style.setProperty('--ww', '940px'); return w;
  },
  /** The village notice: today's three games and who runs them. */
  board() { const s = this._fresh(); return this.G.ui.window({ title: 'Games today', icon: 'list', width: 940, cls: 'mgmenu', body: (b) => b.append(el('p', { text: `Your first go at each game today wins ${this.payFor()} buttons and a ribbon. Do pop by and have a play!` }), el('div.gl', {}, this.today().map((id) => { const g = BY[id]; return this._tile(g, { sub: s.done[id] ? 'Played today' : `Find ${nameOf(g.who)} ${PLACE[id]}`, onclick: () => this.G.audio.sfx('tap') }); }))) }); },
  /** Songs Bo and Ba have learned from Fig, as ids. */
  songs() { return Object.keys(this.st.songs); },
};
export { shop, BANDSTAND, songsFor };
