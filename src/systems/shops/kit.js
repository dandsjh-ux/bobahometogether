// The shop counter: window with awning, sign and keeper, shelves to tap, an amount chooser, buying and selling.
// Shared by every shop, the Post Office and the postbox at home.
import { el, addCSS, clamp, hashStr, moodOf } from '../../core/util.js';
import { icon } from '../../ui/ui.js';
import { item, itemName, sellPrice, baseId, qualityOf } from '../../data/items.js';
import { PEOPLE } from '../../data/people.js';
import { shop } from '../../world/layout.js';
import { SHOPDATA, greeting, canSell } from './keepers.js';
import { art } from './art.js';
import css from './shops.css';

let styled = false;
export function useCSS() { if (!styled) { styled = true; addCSS(css); } }
export const OPEN = 480, CLOSE = 1200;
export const isOpen = (G) => G.time.min >= OPEN && G.time.min < CLOSE;
export const coin = (n) => el('span.btncoin', {}, el('span.ico', { html: icon('button') }), n.toLocaleString('en-GB'));
export const rib = (n) => el('span.btncoin', {}, el('span.ico', { html: icon('ribbon') }), String(n));
export const pic = (html, cls = '') => el('span.pic' + cls, { html });
const svg = (h) => el('span.ico', { html: h });

/** Friends pay less. Copes with a fraction (0.1), a percentage (10) or a multiplier (0.9). */
export function discount(G, who) { let d = Number(G.people?.discount?.(who) ?? 0); if (!(d > 0) || d === 1) return 0; if (d > 1) d /= 100; if (d > 0.5) d = 1 - d; return clamp(d, 0, 0.5); }
export const priceFor = (G, who, base) => (base > 0 ? Math.max(1, Math.round(base * (1 - discount(G, who)))) : 0);

// ------------------------------------------------------------ goods
/** One thing on a shelf. kind: item | furn | cloth. */
export const good = (id, o = {}) => { const it = item(id); return { kind: 'item', id, name: it.name, base: it.buy || Math.ceil(it.sell * 1.5), desc: it.desc, ...o }; };
export const goodKey = (g) => [g.kind, g.id, g.colour || ''].join('|');
export const furnOf = (G, id) => { const F = G.house?.FURN; if (!F) return null; return Array.isArray(F) ? F.find((f) => f.id === id) : F[id] ? { id, ...F[id] } : null; };
export const furnList = (G) => { const F = G.house?.FURN; if (!F) return []; return Array.isArray(F) ? F : Object.entries(F).map(([id, f]) => ({ id, ...f })); };
export const clothOf = (G, id) => clothList(G).find((c) => c.id === id);
export const clothList = (G) => { const O = G.outfits; if (!O) return []; const l = O.OUTFITS || O; return Array.isArray(l) ? l : Object.entries(l).map(([id, c]) => ({ id, ...c })); };
export const wardrobe = (G) => (G.state.wardrobe ??= {});
/** How many the household has. */
export function have(G, g) {
  if (g.own) return g.own() ? 1 : 0;
  if (g.kind === 'item') return G.count(g.id);
  if (g.kind === 'furn') { const h = G.house; const n = h?.count?.(g.id) ?? h?.owned?.(g.id) ?? h?.has?.(g.id) ?? 0; return n === true ? 1 : Number(n) || 0; }
  if (g.kind === 'cloth') { const w = wardrobe(G)[g.id]; if (!w) return 0; return w === true || g.colour === undefined || !w.colours ? 1 : w.colours.includes(g.colour) ? 1 : 0; }
  return 0;
}
/** Hand something over. Nothing is ever lost: furniture waits here if the house cannot take it yet. */
export function give(G, g, n = 1, quiet = true) {
  if (g.kind === 'item') G.add(g.id, n, { quiet });
  else if (g.kind === 'furn') { if (G.house?.give) G.house.give(g.id, n); else { const h = (G.state.shops.held ??= {}); h[g.id] = (h[g.id] || 0) + n; } }
  else if (g.kind === 'cloth') { const w = (wardrobe(G)[g.id] ??= { colours: [] }); if (w === true) return; w.colours ??= []; const c = g.colour ?? 0; if (c !== undefined && !w.colours.includes(c)) w.colours.push(c); G.bus.emit('cloth', g.id, c); }
  G.dirty = true;
}
/** Picture for any good, or a parcel entry. */
export function goodPic(G, g) {
  if (g.pic) return g.pic; if (g.kind === 'item') return icon(g.id);
  if (g.kind === 'furn') { const f = furnOf(G, g.id); return typeof f?.icon === 'string' && f.icon.startsWith('<') ? f.icon : G.house?.pic?.(g.id) || icon(typeof f?.icon === 'string' ? f.icon : g.id); }
  if (g.kind === 'cloth') { const c = clothOf(G, g.id), u = G.outfitPicture?.(g.id, g.colour ?? 0, 150); if (u) return `<img alt="" src="${u}" style="width:100%;height:100%;object-fit:contain">`; return art.cloth(c?.slot, colourOf(g.colour ?? c?.colours?.[0]), hashStr(g.id)); }
  return art.box();
}
export const goodName = (G, g) => g.name || (g.kind === 'item' ? item(g.id).name : g.kind === 'furn' ? furnOf(G, g.id)?.name : clothOf(G, g.id)?.name) || 'A surprise';
const NAMED = { red: '#d9534f', berry: '#D9486E', pink: '#f49ab8', orange: '#ee8f45', yellow: '#f4c542', gold: '#e8b437', green: '#69a85a', leaf: '#5FA55A', moss: '#7d8f4e', teal: '#3f9a92', blue: '#5f9ad0', sky: '#7CBFE0', navy: '#3f5a86', purple: '#8f6fc0', plum: '#7a4a78', lilac: '#b9a2de', brown: '#8a5c3a', cocoa: '#6b4530', cream: '#f6e8cd', white: '#fdfaf3', black: '#3a332f', grey: '#a8a29c', silver: '#c3ccd6', rust: '#b9583a', mint: '#a5dcbf', peach: '#f7b894' };
/** Outfit colours may be hex, a name, or {id, hex, name}. */
export function colourOf(c) { if (!c) return '#c98f4e'; if (typeof c === 'object') return c.hex || c.col || c.colour || c.color || NAMED[c.id] || '#c98f4e'; if (typeof c === 'number') return '#' + c.toString(16).padStart(6, '0'); return c[0] === '#' ? c : NAMED[c] || c; }

// ------------------------------------------------------------ the window
/** Open a shop front. tabs: [{id, label, pic (svg), render(body, win)}]. Adds win.say(text), win.purse(). */
export function shopWindow(G, id, { tabs, tab, greet, onClose, title, who }) {
  useCSS(); const D = SHOPDATA[id], S = shop(id) || D, P = PEOPLE[who || S.keeper], st = G.state.shops, n = (st.hello[id] = (st.hello[id] || 0) + 1);
  const away = G.people?.atWork && G.people.atWork(S.keeper) === false && id !== 'home';
  const win = G.ui.window({ title: title || S.name, tabs: tabs.map((t) => ({ ...t, icon: null, render: (b, w) => { ready(w); t.render(b, w); } })), tab: tabs.some((t) => t.id === tab) ? tab : undefined, width: 1140, cls: 'shopwin deco-' + D.deco, onClose: () => { G.save(true); onClose?.(); } });
  function ready(w) {
    if (w.say) return; const f = w.el; f.style.setProperty('--acc', D.acc); f.style.setProperty('--acc2', D.acc2); f.style.setProperty('--tint', D.tint);
    const head = f.querySelector('header'), h2 = head.querySelector('h2'), x = head.querySelector('.x'), sign = el('div.sh-sign', {}, svg(art.emblem(D.emblem))); sign.append(h2);
    const txt = el('span.sh-txt'), bub = el('div.sh-say', {}, el('span.sh-who', { text: P.first }), txt), purse = el('div.sh-purse');
    head.replaceChildren(sign, el('div.sh-face', { html: icon(S.keeper) }), bub, purse, x); f.prepend(el('div.sh-awning', {}, Array.from({ length: 24 }, () => el('i'))));
    w.say = (t, babble = true) => { if (!t) return; let mood; [mood, t] = moodOf(t); txt.textContent = t;
      const url = G.portrait?.(S.keeper, 96, undefined, mood || 'happy'); if (url) f.querySelector('.sh-face').innerHTML = `<img alt="" src="${url}" style="width:100%;height:100%;border-radius:50%;background:#dff0d8">`; bub.classList.remove('hop'); void bub.offsetWidth; bub.classList.add('hop'); if (babble) G.audio.babble(P.voice, t.length, G.people?.actor?.(S.keeper)); };
    w.purse = () => purse.replaceChildren(coin(G.state.buttons), G.state.ribbons ? rib(G.state.ribbons) : ''); w.purse();
    w.sel = {}; w.amount = {}; w.quip = (kind) => { const l = D[kind]; if (l?.length) { w._q = (w._q ?? n) + 1; w.say(l[w._q % l.length], Math.random() < 0.8); } };
  }
  win.el.querySelectorAll('.tabrow button').forEach((b) => { const t = tabs.find((q) => q.id === b.dataset.id); if (t.pic) b.prepend(svg(t.pic)); if (t.dot) b.append(el('span.sh-dot', { text: t.dot })); });
  if (tabs.length < 2) win.el.querySelector('.tabrow').style.display = 'none';
  win.say(greet || (away ? D.away : st.met[id] ? greeting(G, id, n) : D.hello.any[0])); st.met[id] ??= G.time.day; return win;
}
/** A friendly sign for a locked door. */
export function closedSign(G, id) {
  useCSS(); const D = SHOPDATA[id], S = shop(id), P = PEOPLE[S.keeper], late = G.time.min >= CLOSE; G.audio.sfx('knock');
  const w = G.ui.window({ title: S.name, width: 560, cls: 'shopsign', body: el('div.sh-closed', {}, el('div.sh-board', {}, el('b', { text: 'Closed' }), el('p', { text: D.closed }), el('div.sh-hours', {}, el('span', { text: 'Open' }), el('strong', { text: '08:00 to 20:00' }))), el('div.sh-face', { html: icon(S.keeper) }), el('p.sh-small', { text: late ? `Back at eight in the morning. ${id === 'post' ? 'Your very own postbox never closes, though.' : 'Don’t worry, you can still order things from your postbox at home.'}` : `${P.first} opens the door at eight o’clock, and it’s ${G.time.text()} just now.` })), foot: [el('button.btn', { text: late ? 'Good night, shop' : 'We will come back', onclick: () => w.close() })] });
  w.el.style.setProperty('--acc', D.acc); w.el.style.setProperty('--acc2', D.acc2); return w;
}

// ------------------------------------------------------------ choosing how many
/** Row of − [n] +1 +5 Max. on(n) is called with the new amount. */
export function stepper(n, max, on) {
  const b = (t, v, label) => el('button.sh-step', { text: t, 'aria-label': label, disabled: v === n || max < 1, onclick: () => on(v) });
  return el('div.sh-steps', {}, b('−', Math.max(1, n - 1), 'One fewer'), el('span.sh-n', { text: String(n) }), b('+1', clamp(n + 1, 1, Math.max(1, max)), 'One more'), b('+5', clamp(n + 5, 1, Math.max(1, max)), 'Five more'), b('Max', Math.max(1, max), 'As many as possible'));
}
/** A picture that hops from the counter towards the purse or the bag. */
export function hop(G, win, html) {
  if (G.state.settings.calm || !win.el.animate) return; const from = win.el.querySelector('.sh-big'), to = win.el.querySelector('.sh-purse'); if (!from || !to) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), n = el('span.sh-fly', { html, style: { left: a.left + a.width / 2 - 34 + 'px', top: a.top + a.height / 2 - 34 + 'px' } }); win.back.append(n);
  n.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${(b.left - a.left) * 0.4}px,${(b.top - a.top) * 0.5 - 60}px) scale(1.15) rotate(12deg)`, opacity: 1, offset: 0.5 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.25)`, opacity: 0.2 }], { duration: 560, easing: 'ease-in-out' }).onfinish = () => n.remove();
}
const chip = (t, cls = '') => el('span.sh-chip' + cls, { text: t });
/** Shelf on the left, counter on the right. groups: [{name, goods, note}]. detail(good, pane) fills the counter. */
export function shelves(G, body, win, tabId, { groups, detail, tileOf, empty, before, tile = 126 }) {
  const all = groups.flatMap((g) => g.goods), shelf = el('div.sh-shelf'), pane = el('div.sh-counter'); body.classList.add('sh-body');
  let y0 = win.scroll?.[tabId] || 0; const key = (g) => g.key || goodKey(g);
  const draw = () => {
    const sel = all.find((g) => key(g) === win.sel[tabId]) || all.find((g) => !g.locked) || all[0]; win.sel[tabId] = sel && key(sel);
    shelf.replaceChildren(...[before].flat().filter(Boolean), ...groups.filter((g) => g.goods.length || g.note).flatMap((g) => [g.name ? el('h3.sh-h', {}, g.name, g.note ? el('small', { text: g.note }) : null) : null, el('div.grid', { style: { '--tile': (g.tile || tile) + 'px' } }, g.goods.map((q) => { const t = tileOf(q, q === sel); t.onclick = () => { G.audio.sfx('tap'); win.sel[tabId] = key(q); win.amount[tabId] = 1; draw(); }; return t; }))].filter(Boolean)));
    if (!all.length) shelf.append(el('div.empty', { text: empty || 'The shelf is all empty today.' }));
    pane.replaceChildren(); if (sel) detail(sel, pane, draw); else pane.append(el('div.sh-big', { html: art.basket() }), el('p.sh-desc', { text: empty || 'There’s nothing here just now.' }));
    shelf.scrollTop = y0;
  };
  shelf.addEventListener('scroll', () => { y0 = shelf.scrollTop; (win.scroll ??= {})[tabId] = y0; }); body.append(shelf, pane); draw(); return draw;
}
export function shopTile(G, g, on, { price, sub, n, pic: html, off } = {}) {
  return el('button.tile.sh-tile' + (on ? '.on' : '') + (off || g.locked ? '.sh-locked' : ''), {}, pic(html || goodPic(G, g)), n ? el('span.n', { text: n }) : null, el('span.sh-nm', { text: goodName(G, g) }), g.locked ? el('small.sh-lock', { text: g.locked }) : price !== undefined ? (g.ribbons ? rib(g.ribbons) : price) : null, sub ? el('small', { text: sub }) : null);
}

// ------------------------------------------------------------ buying
/**
 * A tab that sells things. groups as in shelves(). opts: who (keeper id, for the discount), order (true: arrives tomorrow),
 * limit(g) → how many may still be bought today, onBuy(g, n, cost), verb.
 */
export function buyTab(G, body, win, tabId, { groups, who, order, onBuy, empty, before, limit, tile }) {
  const cost = (g) => (g.ribbons ? g.ribbons : priceFor(G, g.who || who, g.base)), purse = (g) => (g.ribbons ? G.state.ribbons : G.state.buttons);
  const redraw = shelves(G, body, win, tabId, {
    groups, empty, before, tile, tileOf: (g, on) => { const one = g.once && have(G, g); const c = cost(g); return shopTile(G, g, on, { price: el('span.sh-pr' + (purse(g) < c ? '.dear' : ''), {}, coin(c)), n: g.kind === 'item' ? have(G, g) || null : one ? '✓' : null, sub: g.sub }); },
    detail(g, pane, draw) {
      const c = cost(g), lim = Math.min(g.once ? 1 - have(G, g) : 99, limit?.(g) ?? 99), max = Math.max(0, Math.min(lim, Math.floor(purse(g) / Math.max(1, c)))), n = clamp(win.amount[tabId] || 1, 1, Math.max(1, max)), total = c * n, short = c - purse(g), off = !g.ribbons && c < g.base; win.amount[tabId] = n;
      const set = (v) => { win.amount[tabId] = v; G.audio.sfx('tick'); draw(); }, got = have(G, g);
      const buy = () => {
        if (g.ribbons) { if (G.state.ribbons < total) { G.audio.sfx('nope'); return; } G.state.ribbons -= total; G.audio.sfx('ribbon'); G.bus.emit('ribbon', -total); } else if (!G.pay(total, order ? 'order' : 'shop')) return;
        if (onBuy?.(g, n, total) !== false && !order) give(G, g, n); G.stat('bought', n); hop(G, win, goodPic(G, g)); win.purse(); win.quip('bought'); win.amount[tabId] = 1; G.save(true); draw(); pane.querySelector('.sh-have')?.classList.add('bump');
      };
      pane.append(el('div.sh-big', { html: goodPic(G, g) }), el('h3', { text: goodName(G, g) }), el('p.sh-desc', { text: g.desc || '' }));
      if (g.extra) { const x = typeof g.extra === 'function' ? g.extra(draw) : g.extra; if (x) pane.append(x); }
      pane.append(el('div.sh-info', {}, el('span.sh-have.sh-chip', { text: g.kind === 'cloth' ? (got ? 'In your wardrobe' : 'New to you') : g.once && got ? 'You have this' : `You have ${got}` }), off ? chip(`Friend price, was ${g.base}`, '.good') : null, lim < 99 && lim > 0 && !g.once ? chip(`${lim} left today`) : null));
      if (g.locked) return void pane.append(el('div.sh-wait', { text: g.why || g.locked }));
      if (lim <= 0) return void pane.append(el('div.sh-wait', { text: g.once ? 'This one already belongs to you.' : 'These are all sold out today. There will be more tomorrow.' }));
      if (!g.once) pane.append(stepper(n, max, set));
      if (short > 0) pane.append(el('div.sh-wait', { text: g.ribbons ? `You’ll need ${short} more ${short === 1 ? 'ribbon' : 'ribbons'} for that.` : `You’ll need ${short} more ${short === 1 ? 'button' : 'buttons'} for that.` }), el('button.btn', { disabled: true }, order ? 'Order' : 'Buy', g.ribbons ? rib(c) : coin(c)));
      else pane.append(el('button.btn.sh-buy', { onclick: buy }, order ? 'Order' : n > 1 ? `Buy ${n}` : 'Buy', g.ribbons ? rib(total) : coin(total)));
      if (order) pane.append(el('p.sh-small', { text: 'It will arrive at your postbox tomorrow morning.' }));
    },
  }); return redraw;
}

// ------------------------------------------------------------ selling
/** A tab that buys from the bears, at the full normal price, paid at once. */
export function sellTab(G, body, win, id) {
  const D = SHOPDATA[id], tabId = 'sell', order = { fish: 0, crop: 1 };
  const list = () => Object.keys(G.state.inv).filter((k) => G.state.inv[k] > 0 && canSell(k) && D.buys(k)).sort((a, b) => (order[item(a).cat] ?? 5) - (order[item(b).cat] ?? 5) || itemName(a).localeCompare(itemName(b)));
  const again = () => { body.replaceChildren(); sellTab(G, body, win, id); };
  const keys = list(), goods = keys.map((k) => ({ key: k, kind: 'item', id: k, name: itemName(k), base: sellPrice(k), n: G.state.inv[k] })), total = goods.reduce((s, g) => s + g.base * g.n, 0);
  const pay = (k, n) => { const c = sellPrice(k) * n; if (!G.take(k, n)) return 0; (win.sold ??= []).push({ k, n, c }); return c; };
  const done = (c) => { G.earn(c, 'shop'); G.stat('sold', 1); win.purse(); win.quip('sold'); G.save(true); again(); };
  const last = win.sold?.at(-1), bar = el('div.sh-bar', {}, el('span', { text: D.buysText }));
  if (goods.length > 1) bar.append(el('button.btn.small.plain', { onclick: async () => { const y = await G.ui.ask('Sell the whole lot?', `You’ll sell everything on this shelf for ${total.toLocaleString('en-GB')} buttons.`, [{ id: true, text: `Sell all for ${total.toLocaleString('en-GB')}` }, { id: false, text: 'Keep it', kind: 'plain' }]); if (y) { let c = 0; const lot = []; for (const g of goods) { const p = pay(g.key, g.n); if (p) { c += p; lot.push(win.sold.pop()); } } win.sold.push({ lot, c }); done(c); } } }, 'Sell all', coin(total)));
  if (last) bar.append(el('button.btn.small.plain', { onclick: () => { if (!G.pay(last.c, 'buyback')) return; win.sold.pop(); for (const q of last.lot || [last]) G.add(q.k, q.n, { quiet: true }); G.state.stats.earned = Math.max(0, (G.state.stats.earned || 0) - last.c); win.purse(); win.say('[happy] Changed your mind? That’s no trouble at all.'); G.save(true); again(); } }, 'Undo last sale'));
  shelves(G, body, win, tabId, {
    groups: [{ goods }], before: bar, empty: 'There’s nothing in your backpack for this shop just yet.',
    tileOf: (g, on) => { const t = shopTile(G, g, on, { price: el('span.sh-pr', {}, coin(g.base)), n: g.n }); if (qualityOf(g.key)) t.append(el('span.sh-star.q' + qualityOf(g.key), { text: '★' })); return t; },
    detail(g, pane, draw) {
      const n = clamp(win.amount[tabId] || 1, 1, g.n); win.amount[tabId] = n;
      pane.append(el('div.sh-big', { html: icon(baseId(g.key)) }), el('h3', { text: g.name }), el('p.sh-desc', { text: item(g.key).desc || 'You’ll be paid straight away, at the full price.' }), el('div.sh-info', {}, chip(`You have ${g.n}`), chip(`${g.base} each`)), stepper(n, g.n, (v) => { win.amount[tabId] = v; G.audio.sfx('tick'); draw(); }),
        el('button.btn.berry.sh-buy', { onclick: () => { const c = pay(g.key, n); if (c) { hop(G, win, icon(baseId(g.key))); win.amount[tabId] = 1; done(c); } } }, n > 1 ? `Sell ${n}` : 'Sell', coin(g.base * n)));
    },
  });
}
export const sellTabFor = (G, id) => ({ id: 'sell', label: 'Sell', pic: art.sell(), render: (b, w) => sellTab(G, b, w, id) });
