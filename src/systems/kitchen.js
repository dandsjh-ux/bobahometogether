// Cooking: put two to five things in, do ten seconds of paw work, and something edible always comes out.
import { el, addCSS, plural, listText } from '../core/util.js';
import { icon, ico } from '../ui/ui.js';
import { ITEMS, item, itemName, baseId, qualityOf, hasTag } from '../data/items.js';
import { FURN } from '../data/furniture.js';
import { STATIONS, EFFECTS, RECIPES, FAMILIES, MUDDLE, WHERE, match, edible, dishQuality, stretches, dishInfo, otherStation, slotName, slotIcon, GRIND, CURDLE, homemade } from '../data/recipes.js';
import { handAction } from './kitchen/action.js';
addCSS(`.kc{display:grid;grid-template-columns:1fr 340px;gap:20px;height:100%;min-height:0}.kc-l{overflow:auto;padding:4px 6px 10px;touch-action:pan-y;min-height:0}.kc-r{background:#fffdf6;border-radius:26px 20px 28px 18px;box-shadow:inset 0 0 0 3px var(--cream3);padding:16px;display:flex;flex-direction:column;align-items:center;gap:10px;text-align:center;overflow:auto;min-height:0}
.kc-slots{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}.kc-slot{width:56px;height:56px;border-radius:50%;border:3px dashed var(--cream3);display:grid;place-items:center;background:#fff;pointer-events:auto;padding:5px}.kc-slot.full{border-style:solid;border-color:var(--leaf)}.kc-res{width:128px;height:128px}.kc-res.q{filter:brightness(0) opacity(.16)}.kc h3{font-size:22px;color:var(--cocoa)}.kc p{margin:0;font-size:18px;line-height:1.3;color:var(--cocoa2)}.kc .btn{width:100%}
.kc-say{display:flex;gap:12px;align-items:center;justify-content:center;font:700 22px/1.2 'Baloo 2';color:var(--cocoa);min-height:64px;margin-bottom:8px}.kc-say .f{width:60px;height:60px;border-radius:50%;overflow:hidden;background:var(--cream2);flex:none}.kc-say .f img{width:100%}.kc-ing{display:inline-flex;gap:4px;align-items:center;background:var(--cream2);border-radius:12px;padding:4px 10px 4px 5px;font-size:16px;margin:4px 6px 0 0}.kc-ing.ok{background:#dff0cf}.kc-ing .ico{width:28px;height:28px}
#eff{left:calc(208px + var(--safeL));top:calc(16px + var(--safeT));width:56px;height:56px;background:var(--cream);border-radius:50%;padding:7px;box-shadow:0 4px 0 rgba(90,59,46,.2);pointer-events:auto}#eff i{position:absolute;inset:-4px;border-radius:50%;border:5px solid transparent}body.cut #eff{display:none}.kc-many{display:flex;align-items:center;justify-content:center;gap:14px;margin:14px 0 6px}.kc-many button{min-width:64px;height:64px;border-radius:20px;padding:0 16px;background:var(--cream2);font:700 24px/1 'Baloo 2';color:var(--cocoa)}.kc-many button[disabled]{opacity:.4}.kc-many b{font:700 40px/1 'Baloo 2';min-width:64px;text-align:center;color:var(--cocoa)}@media (max-width:1000px){.kc{grid-template-columns:1fr 280px;gap:12px}}`);
const FIRST = ['honeytoast', 'radishsalad', 'potatoleeksoup'], NIGHT = ['jampot', 'cheesecrock', 'mill'], FULL = 10, ROUNDS = 2, cap = (s) => s[0].toUpperCase() + s.slice(1), VERB = { pan: 'Fry it', pot: 'Simmer it', bowl: 'Mix it', teapot: 'Brew it', oven: 'Bake it', jampot: 'Leave it overnight', cheesecrock: 'Leave it overnight', mill: 'Grind it overnight' };
export default {
  id: 'kitchen', defaults: () => ({ known: {}, made: {}, n: 0, eff: null, pots: {}, dreams: 0 }),
  init(G) {
    G.kitchen = this; this.G = G; this.s = G.state.kitchen; for (const id of FIRST) this.s.known[id] ??= 1; const U = (G.uses ??= {});
    for (const [u, st, ic, label] of [['stove', 'pan', 'pan', 'Cook'], ['bowl', 'bowl', 'bowl', 'Mix'], ['teapot', 'teapot', 'teapot', 'Make tea'], ['oven', 'oven', 'oven', 'Bake']]) U[u] = { icon: ic, label, act: () => this.open(st, [], st === 'oven' && this.G.player.loc === 'out') };
    for (const st of NIGHT) U[st] = { icon: st, label: (_, it) => { const p = this.s.pots[this._at(st, it)]; return !p ? STATIONS[st].name : this._done(p) ? 'Ready!' : this._room(st, p) ? 'Add some more' : 'Not ready yet'; }, act: (_, it) => this.use(st, it) };
    U.churn = { icon: 'churn', label: 'Churn', act: () => this.churn() };
  },
  start(G) { this.badge = el('button', { id: 'eff', hidden: true, 'aria-label': 'What you ate', onclick: () => { const e = this.now(); if (e) G.ui.toast(`${EFFECTS[e].name}: ${EFFECTS[e].text}`, this.s.eff.key || 'heart'); } }); G.ui.root.append(this.badge); this._eff(); },
  update(G, dt) { this.act?.frame(Math.min(dt, 0.05)); if ((this.t = (this.t || 0) - dt) < 0) { this.t = 0.5; this._eff(); } },
  // ------------------------------------------------------------ what we know
  known(id) { return !!this.s.known[id]; },
  learn(id, quiet) { if (!RECIPES[id] || this.s.known[id]) return false; this.s.known[id] = this.G.time.day; this.G.dirty = true; if (!quiet) this.G.ui.toast(`New recipe: ${RECIPES[id].name}`, id); return true; },
  recipeBook() { const st = this.G.state.stamps.dishes || {}; return [...Object.values(RECIPES), ...FAMILIES, MUDDLE].map((r) => ({ id: r.id, name: r.name, clue: r.clue, known: !!this.s.known[r.id] || !!st[r.id], found: !!st[r.id] })); },
  _pieces(use) { return Object.values(this.G.house.s.rooms).flatMap((r) => r.items?.filter((i) => FURN[i.i]?.use === use) || []); },
  _piece(use) { return this._pieces(use).length > 0; },
  stations() { return ['pan', 'pot', 'bowl', 'teapot', ...(this._piece('oven') || this.G.state.flags.all ? ['oven'] : []), ...NIGHT.filter((n) => this._piece(n))]; },
  bag() { return Object.keys(this.G.state.inv).filter((k) => this.G.state.inv[k] > 0 && edible(k)); },
  /** Ingredients from the bag for a known recipe, or null. */
  fill(r) { const left = this.G.larder?.all() || { ...this.G.state.inv }, out = []; for (const s of [...r.slots].sort((a, b) => !!b.id - !!a.id)) { const k = Object.keys(left).filter((q) => left[q] > 0 && edible(q) && (s.id ? baseId(q) === s.id : hasTag(q, s.tag))).sort((a, b) => qualityOf(a) - qualityOf(b) || item(a).sell - item(b).sell)[0]; if (!k) return null; left[k]--; out.push(k); } return out; },
  beside() { const G = this.G, p = G.partner; return p.loc === G.player.loc && !p.hidden && p.distTo(G.player) < 9; },
  // ------------------------------------------------------------ the kitchen window
  /** outside: this is one of the ovens in the open air, which always bake some extra. */
  open(station = 'pan', put = [], outside = false) {
    const G = this.G, L = this.stations(); if (!L.includes(station)) { G.ui.toast(station === 'oven' ? 'Oswin can build you a cosy kitchen with an oven in it.' : 'You’ll need to get one of those first.', 'oven'); station = 'pan'; } if (NIGHT.includes(station)) return this.use(station); G.player.stop(); G.audio.sfx('open'); const sel = [...put];
    this.win = G.ui.window({ title: 'Cooking', icon: 'pan', width: 1120, full: true, tab: station, tabs: [...L.filter((q) => !NIGHT.includes(q)).map((q) => ({ id: q, label: STATIONS[q].name.replace('Stove p', 'P').replace('Mixing b', 'B'), icon: q, render: (b, w) => this._pick(b, w, q, sel, null, outside && q === 'oven') })), { id: 'book', label: 'Our recipes', icon: 'homebook', render: (b, w) => this._book(b, w, outside) }] }); return this.win;
  },
  _pick(b, w, st, sel, at, outside) {
    const G = this.G, over = NIGHT.includes(st), l = el('div.kc-l'), r = el('div.kc-r'); b.append(el('div.kc', { style: { height: over ? 'min(520px,62vh)' : '100%' } }, l, r)); b.style.overflow = 'hidden';
    const left = (k) => (G.state.inv[k] || 0) - sel.filter((q) => q === k).length; for (let i = sel.length - 1; i >= 0; i--) if (left(sel[i]) < 0) sel.splice(i, 1);
    const draw = () => {
      const y = l.scrollTop; l.replaceChildren(); r.replaceChildren(); const away = Object.entries(G.larder?.food() || {}).filter(([k]) => edible(k)); const bag = this.bag(), groups = [['From the garden', (k) => ['crop', 'herb'].includes(item(k).cat)], ['Found and caught', (k) => ['forage', 'fish'].includes(item(k).cat)], ['Cupboard', (k) => !['crop', 'herb', 'forage', 'fish'].includes(item(k).cat)]];
      for (const [name, f] of groups) { const ks = bag.filter(f).sort((a, q) => (itemName(a) < itemName(q) ? -1 : 1)); if (ks.length) l.append(el('h3', { text: name, style: { margin: '8px 2px' } }), el('div.grid', { style: { '--tile': '104px' } }, ks.map((k) => { const n = left(k); return G.ui.tile(k, { n, on: sel.includes(k), off: n < 1, onclick: () => { if (n < 1) return; if (sel.length >= 5) { G.ui.toast('Five things are quite enough for one pot!', st); return; } sel.push(k); G.audio.sfx('plop'); draw(); } }); }))); }
      if (away.length) l.append(el('h3', { text: 'Put away at home', style: { margin: '8px 2px' } }), el('div.grid', { style: { '--tile': '104px' } }, away.sort(([a], [q]) => (itemName(a) < itemName(q) ? -1 : 1)).map(([k, n]) => G.ui.tile(k, { n, onclick: () => { if (sel.length >= 5) { G.ui.toast('Five things are quite enough for one pot!', st); return; } if (!G.larder.fetch([k], sel)) return; sel.push(k); G.audio.sfx('plop'); draw(); } }))));
      if (!bag.length && !away.length) l.append(el('div.empty', {}, el('p', { text: 'There’s no food in your backpack just yet. Grow something tasty, or visit Marla for flour, eggs and bread.' }))); l.scrollTop = y;
      const m = sel.length > 1 ? match(st, sel) : null, seen = m && (this.s.made[m.key] || (m.type === 'exact' && this.known(m.id))), alt = m && m.type !== 'exact' ? otherStation(st, sel) : null;
      r.append(el('div.kc-res' + (m && !seen ? '.q' : ''), { html: icon(seen ? m.key : m ? m.recipe.kind === 'muddle' ? 'muddle' : 'k:' + m.recipe.kind : st) }), el('h3', { text: !sel.length ? STATIONS[st].name : !m ? 'And something else…' : seen ? itemName(m.key) : 'Something new!' }), el('p', { text: !sel.length ? st === 'cheesecrock' ? 'Start with milk or cheese. Then add fruit, berries, vegetables, herbs, nuts or honey.' : 'Tap two to five ingredients. Anything goes!' : !m ? 'Add at least one more thing.' : seen ? item(m.key).desc : 'You’ve never made this before. Shall we see what happens?' }),
        el('div.kc-slots', {}, [0, 1, 2, 3, 4].map((i) => el('button.kc-slot' + (sel[i] ? '.full' : ''), { 'aria-label': sel[i] ? 'Take out ' + itemName(sel[i]) : 'Empty', html: sel[i] ? icon(sel[i]) : '', onclick: () => { if (sel[i]) { sel.splice(i, 1); G.audio.sfx('pop'); draw(); } } }))));
      if (alt && this.known(alt.id)) r.append(el('p', { text: `This smells rather like ${alt.name.toLowerCase()}. Why not try it in the ${STATIONS[alt.station].name.toLowerCase().replace('stove ', '')}?` })); r.append(el('div', { style: { flex: 1 } }), el('button.btn.berry', { disabled: !m || null, onclick: () => { w.close(); over ? this._load(st, at, [...sel]) : this.cook(st, [...sel], outside); } }, VERB[st])); if (outside) r.append(el('p', { text: 'Baking outside always makes more than one.' })); if (this.beside() && !over) r.append(el('p', { text: `${G.partner.name} will help you, so you’ll make more portions!` }));
    }; draw();
  },
  _book(b, w, outside) {
    const G = this.G, st = G.state.stamps.dishes || {}, L = this.stations(), rs = Object.values(RECIPES).filter((r) => this.known(r.id) || st[r.id]).map((r) => ({ r, got: this.fill(r) })).sort((a, q) => !!q.got - !!a.got); b.append(el('p', { text: `You know ${rs.length} of ${Object.keys(RECIPES).length} recipes. Try mixing different things together to discover more.`, style: { margin: '0 0 10px', fontSize: '19px' } }));
    for (const { r, got } of rs) b.append(el('div.row', {}, el('span.pic', { html: icon(r.id), style: { width: '68px', height: '68px' } }), el('div.grow', {}, el('b', { text: r.name }), el('small', { text: `${STATIONS[r.station].name}${r.effect ? ` · ${EFFECTS[r.effect].name}` : ''}` }), el('div', {}, r.slots.map((s) => el('span.kc-ing' + (Object.keys(G.larder?.all() || G.state.inv).filter(edible).some((k) => (s.id ? baseId(k) === s.id : hasTag(k, s.tag))) ? '.ok' : ''), {}, ico(slotIcon(s)), cap(slotName(s)))))), el('button.btn.small', { disabled: !got || !L.includes(r.station) || null, text: got ? 'Cook this' : 'Not yet', onclick: () => { if (G.larder && !G.larder.fetch(got)) return; w.close(); NIGHT.includes(r.station) ? this.use(r.station, null, got) : G.sched.after(0.05, () => this.open(r.station, got, outside)); } })));
  },
  // ------------------------------------------------------------ cooking
  async cook(st, keys, outside) {
    const G = this.G, P = G.player, p = G.partner, m = match(st, keys), help = this.beside(); for (const k of keys) if (!G.take(k)) return null; G.lock('cook'); G.time.hold('cook'); let score = null, rel = null;
    try {
      P.play('cook'); if (help) { p.stop(); p.faceTo(P.pos.x, P.pos.z); p.play('cook'); } G.audio.sfx(st === 'teapot' ? 'pour' : st === 'bowl' ? 'plop' : 'sizzle'); const face = el('span.f', { html: `<img alt="" src="${G.portrait?.(p.id, 120) || ''}">` }), txt = el('span', { text: STATIONS[st].tip }), sayIt = (t) => { txt.textContent = t; if (help) G.audio.babble(p.voice, t.length, p); };
      const act = (this.act = handAction(G, st, keys, item(m.key).art, sayIt)), hint = el('p', { text: act.help, style: { textAlign: 'center', margin: '10px 0 0', fontSize: '20px', fontWeight: 700 } }); act.frame(0); let shut = false; const w = G.ui.window({ title: STATIONS[st].name, icon: st, width: 840, stay: true, body: el('div', {}, el('div.kc-say', {}, help ? face : null, txt), act.canvas, hint), foot: [el('button.btn.plain', { text: 'Skip', onclick: () => { shut = true; w.close(); } })] });
      const hid = setInterval(() => { hint.textContent = act.help; }, 150); const kd = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) act.key(e.type === 'keydown'); } }; addEventListener('keydown', kd, true); addEventListener('keyup', kd, true); rel = () => { clearInterval(hid); removeEventListener('keydown', kd, true); removeEventListener('keyup', kd, true); };
      score = await Promise.race([act.done, w.closed.then(() => (shut || true ? null : null))]); this.act = null; if (!w.shut) w.close();
    } finally { this.act = null; rel?.(); P.idle(); if (help) p.idle(); G.time.release('cook'); G.unlock('cook'); }
    G.time.pass(15); const st2 = stretches(m, keys), n = 1 + (score > 0.6 && st2 ? 1 : 0) + (help && st2 ? 2 : 0) + (outside ? 1 : 0); return this._dish(m, keys, n, score > 0.6, help);
  },
  /** A dish is done: into the bag, into the book. */
  async _dish(m, keys, n, sparkle, help) {
    const G = this.G, q = dishQuality(keys), key = m.key + (q ? ':' + q : ''), first = G.stamp('dishes', m.id), fresh = !this.s.made[m.key]; this.s.made[m.key] = (this.s.made[m.key] || 0) + n; this.s.n += n; if (m.type === 'exact') this.s.known[m.id] ??= G.time.day; G.stat('dishes', n); G.add(key, n, { quiet: true }); G.bus.emit('cook', m.id, key);
    const info = m.recipe, e = info.effect && EFFECTS[info.effect]; G.audio.sfx(first ? 'fanfare' : 'gift'); await G.ui.card({ icon: m.key, title: itemName(key), text: `${first ? 'Hooray, a brand new page for your recipe book! ' : fresh ? 'Ooh, a new one! ' : ''}${item(m.key).desc} You made ${n === 1 ? 'one' : n}${sparkle ? ', with a sparkle' : ''}.${e ? ` ${e.name}: ${e.text}` : ''}`, button: 'Yum' });
    if (first) { G.earn(20, 'recipe'); (help ? G.partner : G.player).say(info.crumb); } G.save(true); return key;
  },
  // ------------------------------------------------------------ jars, cheese and flour: ready in the morning
  // Every crock, jam pot and mill has a pot of its own, kept under its kind and its number: 'cheesecrock#12'.
  /** The pot that goes with a piece: its own, or one left behind by a piece that was put away (older homes kept a single pot for each kind). Without a piece: the handiest one. */
  _at(st, it) {
    const P = this.s.pots, own = it ? `${st}#${it.n}` : null; if (own && P[own]) return own; const live = this._pieces(st).map((q) => `${st}#${q.n}`), lost = Object.keys(P).filter((k) => P[k] && k.split('#')[0] === st && !live.includes(k));
    if (own) return lost[0] || own; const free = live.filter((k) => !P[k]).slice(lost.length), all = [...lost, ...live.filter((k) => P[k])]; return free[0] || all.find((k) => this._done(P[k])) || all[0] || st;
  },
  _done(p) { return p.day < this.G.time.day; },
  /** Is there room for more of the same in here today, and anything in the bag to put in? */
  _room(st, p) { return p.raw && !this._done(p) && p.n < FULL * this._each(st, p.out) ? this._more(st, p.out) : 0; },
  _from(st, out) { const T = st === 'mill' ? GRIND : st === 'cheesecrock' ? CURDLE : {}; return Object.keys(T).filter((k) => T[k][0] === out); },
  _each(st, out) { return (st === 'mill' ? GRIND : CURDLE)[this._from(st, out)[0]]?.[1] || 1; },
  _more(st, out) { return this._from(st, out).reduce((n, k) => n + this.G.count(k), 0); },
  async use(st, it, put) {
    const G = this.G, p = this.s.pots[this._at(st, it)]; let at = this._at(st, it);
    if (p && !this._done(p)) {
      const more = this._room(st, p), each = p.raw ? this._each(st, p.out) : 1, n = Math.min(more, FULL - Math.ceil(p.n / each)); if (n < 1) { G.ui.toast(`The ${itemName(p.out).toLowerCase()} isn’t quite ready yet. Come back in the morning.`, st); return; }
      const a = await this._amount('There’s still some room in here', `It is making ${p.n} ${itemName(p.out).toLowerCase()} for the morning. How much more ${listText(this._from(st, p.out).filter((k) => G.count(k)).map((k) => itemName(k).toLowerCase()))} shall we pop in?`, n, (q) => [{ id: 'add', text: `Add ${q} more` }, { id: null, text: 'Leave it be', kind: 'plain' }], st); if (a) this._raw(st, at, p.out, a.n); return;
    }
    if (p) { delete this.s.pots[at]; G.audio.sfx('open'); if (p.raw || !p.keys) { G.add(p.out, p.n); G.save(); } else await this._dish(match(st, p.keys), p.keys, p.n, false, false); if (!put && !(st === 'mill' ? Object.keys(GRIND) : st === 'cheesecrock' ? Object.keys(CURDLE) : []).some((k) => G.count(k))) return; at = this._at(st, it); if (this.s.pots[at]) return; }
    if (st === 'mill') { const k = await G.ui.pickItem({ title: 'What would you like to grind?', icon: 'mill', filter: (q) => !!GRIND[baseId(q)], empty: 'The mill can grind wheat into flour, sunflower seeds into oil and cocoa into chocolate.' }); if (k) { const n = await this._howMany(st, G.count(baseId(k)), GRIND[baseId(k)]); if (n) this._raw(st, at, GRIND[baseId(k)][0], n); } return; }
    if (st === 'cheesecrock' && !put) { const n = Math.min(FULL, this._more(st, 'cheese')); if (n) { const a = await this._amount('Which kind of cheese shall we make?', 'Plain cheese only needs milk. How many jugs shall we use? Or add fruit, berries, vegetables, herbs, nuts or honey, for a special cheese that is worth a good deal more.', n, (q) => [{ id: 'plain', text: `Make ${q} plain` }, { id: 'mix', text: 'Add something', kind: 'berry' }], st); if (!a) return; if (a.id !== 'mix') { this._raw(st, at, 'cheese', a.n); return; } } }
    if (put) { this._load(st, at, put); return; } const sel = []; G.ui.window({ title: STATIONS[st].name, icon: st, width: 1060, body: (b, w) => this._pick(b, w, st, sel, at) });
  },
  async _howMany(st, have, [out, each]) { const n = Math.min(FULL, have); if (n < 2) return n; return (await this._amount('How much shall we put in?', `Each one makes ${each} ${item(out).name.toLowerCase()} by the morning.`, n, (q) => [{ id: 'in', text: `Put in ${q}, make ${q * each}` }], st))?.n; },
  /** Choose a number from 1 to max with big buttons. buttons(n) → what can be done with that many. → {id, n}, or null when closed or left. */
  _amount(title, text, max, buttons, pic) {
    const G = this.G; let n = 1; return new Promise((res) => {
      let ans = null; const row = el('div.kc-many'), w = G.ui.window({ title, icon: pic, width: 600, body: el('div', {}, el('p', { text, style: { fontSize: '20px', margin: '4px 0 8px' } }), row), onClose: () => res(ans) });
      const go = (v) => { n = v; G.audio.sfx('tap'); draw(); }, b = (t, v, label) => el('button', { text: t, 'aria-label': label, disabled: v < 1 || v > max || v === n || null, onclick: () => go(v) });
      const draw = () => { row.replaceChildren(b('−', n - 1, 'One fewer'), el('b', { text: String(n) }), b('+', n + 1, 'One more'), ...(max > 2 ? [b(`All ${max}`, max, 'As many as possible')] : [])); w.setFoot(buttons(n).map((q) => el('button.btn' + (q.kind ? '.' + q.kind : ''), { onclick: () => { ans = q.id ? { id: q.id, n } : null; w.close(); } }, q.text))); }; draw();
    });
  },
  /** Plain work for the night: n things in, whichever kinds make `out`. Tops up a pot that was started today. */
  _raw(st, at, out, n) {
    const G = this.G, P = this.s.pots, each = this._each(st, out), old = P[at]; if (old && (!old.raw || old.out !== out || this._done(old))) return; n = Math.min(n, FULL - Math.ceil((old?.n || 0) / each)); let got = 0;
    for (const k of this._from(st, out)) { const u = Math.min(n - got, G.count(k)); if (u > 0 && G.take(k, u, { any: true })) got += u; } if (!got) return;
    P[at] = { raw: 1, out, n: (old?.n || 0) + got * each, day: G.time.day }; G.audio.sfx('plop'); G.player.play('cook', { dur: 1.6 }); G.ui.toast(`${P[at].n} ${item(out).name.toLowerCase()} by morning`, st); G.save();
  },
  /** Something special for the night. With enough for a second round, both can go in together. */
  async _load(st, at, keys) {
    const G = this.G, m = match(st, keys), need = {}; for (const k of keys) need[k] = (need[k] || 0) + 1; const max = Math.min(ROUNDS, ...Object.keys(need).map((k) => Math.floor((G.state.inv[k] || 0) / need[k]))); if (max < 1) return; const each = stretches(m, keys) ? 3 : 1; let r = 1;
    if (max > 1) { r = await G.ui.ask('There’s enough for a big batch', `One round makes ${each}. Shall we use twice as much of everything, and make ${each * max}?`, [{ id: max, text: `Make ${each * max}` }, { id: 1, text: `Just ${each}`, kind: 'plain' }], { icon: st }); if (!r) return; }
    if (this.s.pots[at] || Object.keys(need).some((k) => !G.has(k, need[k] * r))) return; for (const k in need) G.take(k, need[k] * r); this.s.pots[at] = { keys, out: m.key, n: each * r, day: G.time.day }; G.audio.sfx('plop'); G.player.play('cook', { dur: 1.6 }); G.player.say(st === 'jampot' ? '[happy] Blub, blub goes the pot. See you tomorrow!' : '[shy] Shh. It’s thinking very hard about becoming cheese.'); G.save();
  },
  /** The milk churn: each milk gives one butter and one cream, or two of the same. Ready at once. */
  async churn() {
    const G = this.G, P = G.player, kinds = ['milk', 'goatmilk'], n = Math.min(FULL, kinds.reduce((a, k) => a + G.count(k), 0)); if (!n) { G.ui.toast('The churn needs some milk. A cow or a goat can help with that.', 'churn'); return; }
    const c = await this._amount('What shall we churn?', `The churn can take up to ${plural(n, 'jug')} of milk just now. Each one makes some butter and some cream, or two lots of the same. How many jugs shall we use?`, n, (q) => [{ id: 'both', text: `${q} butter, ${q} cream` }, { id: 'butter', text: `${q * 2} butter`, kind: 'plain' }, { id: 'cream', text: `${q * 2} cream`, kind: 'plain' }], 'churn'); if (!c) return; const a = c.id;
    let left = c.n; for (const k of kinds) { const u = Math.min(left, G.count(k)); if (u > 0 && G.take(k, u, { any: true })) left -= u; } const did = c.n - left; if (!did) return; G.lock('churn'); try { P.play('cook'); for (let i = 0; i < 4; i++) { G.audio.sfx(i % 2 ? 'plop' : 'splash', { vol: 0.5 }); await G.sched.wait(0.45); } } finally { P.idle(); G.unlock('churn'); }
    if (a !== 'cream') G.add('butter', a === 'both' ? did : did * 2); if (a !== 'butter') G.add('cream', a === 'both' ? did : did * 2); G.stat('churned', did); G.time.pass(10); P.say('[happy] Swish, swish, thump! My arms are all wobbly now.'); G.save();
  },
  morning(G, news) { const told = new Set(); for (const [k, p] of Object.entries(this.s.pots)) { const st = k.split('#')[0], q = st + p.out; if (!STATIONS[st] || !this._done(p) || told.has(q)) continue; told.add(q); news.push({ icon: p.out, text: `Your ${itemName(p.out).toLowerCase()} is ready and waiting in the ${STATIONS[st].name.toLowerCase()}.` }); } if (this.dream) { const u = Object.values(RECIPES).filter((r) => !this.known(r.id) && !G.state.stamps.dishes?.[r.id]); if (u.length) { const r = u[Math.floor(G.dayRng('dream')() * u.length)]; news.push({ icon: 'star', text: `Last night you dreamed about a new recipe. ${r.clue}` }); this.s.dreams++; } this.dream = false; } },
  night() { this.dream = this.now() === 'restful'; this.s.eff = null; this._eff(); },
  // ------------------------------------------------------------ eating
  now() { const e = this.s.eff; return e && e.day === this.G.time.day && this.G.time.min < e.till ? e.id : null; },
  effect(id) { return id ? this.now() === id : this.now(); },
  /** Start feeling something. key: the thing that did it, whose picture is shown. */
  feel(e, key) { const G = this.G, E = EFFECTS[e]; this.s.eff = { id: e, day: G.time.day, till: G.time.min + (E.hours || 6) * 60, from: G.time.min, key: baseId(key) }; G.ui.toast(`${E.name}: ${E.text}`, baseId(key)); this._eff(); },
  async eat(key) {
    const G = this.G, P = G.player, p = G.partner, it = item(key), info = it.cat === 'dish' ? dishInfo(key) : null, e = info?.effect; if (!G.take(key)) return; const drink = hasTag(key, 'drink') || info?.kind === 'tea', near = this.beside(); G.audio.sfx(drink ? 'slurp' : 'chop', { rate: 1.6 }); G.ui.emote(P, icon(baseId(key)).length > 0 ? 'heart' : 'heart'); await P.play(drink ? 'drink' : 'eat', { dur: 1.9 }); P.idle();
    P.say(info ? info.crumb : hasTag(key, 'sour') ? '[surprised] Ooh! That’s ever so sour!' : '[happy] Mmm. Lovely and crunchy.'); if (e) this.feel(e, key); if (e === 'warm') P.creature.setWet?.(0); if (near) G.sched.after(1.6, () => { if (!G.locked) p.say(['[wink] You’ve got crumbs on your chin. I saw!', '[sad] Was there one for me too?', '[love] Ooh, that smells really good!'][Math.floor(Math.random() * 3)]); }); G.stat('eaten'); G.bus.emit('eat', baseId(key)); G.save();
  },
  _eff() { const G = this.G, id = this.now(), tea = G.state.flags.teaDay === G.time.day ? 1.05 : 1; if (!G.animals?.ride?.on) G.speedMul = (id ? EFFECTS[id].speed : 1) * tea * (G.charms?.owns('cloudslippers') ? 1.07 : 1); if (!this.badge) return; this.badge.hidden = !id; if (id) { const e = this.s.eff, k = Math.max(0, (e.till - G.time.min) / (e.till - e.from)); if (this.shown !== e.key) { this.shown = e.key; this.badge.innerHTML = icon(e.key) + '<i></i>'; } this.badge.lastChild.style.background = `conic-gradient(${EFFECTS[id].col} ${k * 360}deg,transparent 0) border-box`; this.badge.lastChild.style.webkitMask = 'linear-gradient(#000 0 0) padding-box,linear-gradient(#000 0 0)'; this.badge.lastChild.style.webkitMaskComposite = 'xor'; } },
};
void plural; void listText; void WHERE; void homemade; void ITEMS;
