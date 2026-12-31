// The interface kit: speech bubbles, story windows, tips, toasts, windows, HUD. Everything is HTML over the 3D view.
import * as THREE from 'three';
import { el, esc, clamp, moodOf, readTime } from '../core/util.js';
import { hasIcon, icon } from './icons.js';
import { item, itemName, qualityOf, sellPrice } from '../data/items.js';
import { PEOPLE } from '../data/people.js';
export { icon };
const v = new THREE.Vector3();
const TAIL = '<svg class="tail" viewBox="0 0 34 24"><path d="M2 0 C6 10 8 18 4 23 C16 20 25 12 29 0Z" fill="var(--bf,#fffdf6)" stroke="#5A3B2E" stroke-width="3.5" stroke-linejoin="round"/><path d="M3.5 -3H28V1.6H3.5Z" fill="var(--bf,#fffdf6)"/></svg>';
export const ico = (id, cls = 'ico') => el('span.' + cls, { html: icon(id) });

export class UI {
  constructor(G) {
    this.G = G; this.bubbles = new Set(); this.wins = []; this.storyQ = Promise.resolve();
    const r = (this.root = el('div', { id: 'ui' }));
    this.dimmer = el('div.dimmer'); this.toasts = el('div', { id: 'toasts' });
    this.sayBox = el('div', { id: 'say' }); this.fadeBox = el('div', { id: 'fade' }); this.savedTag = el('div', { id: 'saved', text: 'Saved' });
    this.placeTag = el('div.felt', { id: 'place' }); this.hintBox = el('div.felt', { id: 'hint' });
    this.stick = el('div', { id: 'stick' }, el('i'));
    this.bubLayer = el('div', { style: { inset: 0 } });
    r.append(this.bubLayer, this.stick, this.placeTag, this.savedTag, this.hintBox, this.dimmer, this.sayBox, this.toasts, this.fadeBox);
    document.body.append(r, el('div', { id: 'turn', html: 'Please turn your tablet sideways.<br>Bo and Ba need the room!' }));
    this._hud();
  }
  // ------------------------------------------------------------ HUD
  _hud() {
    const G = this.G;
    this.clock = el('div.felt', { id: 'clock' }, (this.wx = el('span.wx')), el('div', {}, (this.tEl = el('div.t')), (this.dEl = el('div.d'))));
    this.purse = el('div.felt', { id: 'purse' });
    this.mate = el('button', { id: 'mate', 'aria-label': 'Your partner', onclick: () => G.bus.emit('mate') }, (this.mateFace = el('div.face')), (this.mateTag = el('div.tag')));
    this.tabs = el('div', { id: 'tabs' });
    this.act = el('button', { id: 'act', 'aria-label': 'Action' }, (this.actIcon = el('span.ico', { style: { width: '100%', height: '100%', display: 'block' } })), (this.actLbl = el('span.lbl')));
    this.act.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); G.input.action(); });
    this.ring = el('div', { id: 'ring' });
    this.root.prepend(this.clock, this.purse, this.mate, this.tabs, this.ring, this.act);
  }
  /** Add a picture tab on the left. open() runs on tap. */
  addTab(id, iconId, label, open) {
    const b = el('button', { onclick: () => { this.G.audio.sfx('open'); open(); }, 'aria-label': label }, ico(iconId), el('span.lbl', { text: label })); b.dataset.id = id; this.tabs.append(b); return b;
  }
  tabDot(id, on) { const b = this.tabs.querySelector(`[data-id="${id}"]`); if (!b) return; b.querySelector('.dot')?.remove(); if (on) b.append(el('span.dot')); }
  /** Tool ring. list: [{id, icon, name, n}], current id, onPick(id) */
  setRing(list, current, onPick) {
    const key = JSON.stringify([list, current]); if (key === this._ringKey) return; this._ringKey = key;
    this.ring.replaceChildren(...list.map((t) => el('button', { class: t.id === current ? 'on' : '', onclick: () => { this.G.audio.sfx('tap'); onPick(t.id); }, 'aria-label': t.name }, ico(t.icon), t.n !== undefined ? el('span.n', { text: t.n }) : null, el('span.nm', { text: t.name }))));
  }
  setAction(spot) {
    const k = spot ? spot.icon + '|' + spot.label : ''; if (k === this._actKey) return; this._actKey = k;
    this.act.classList.toggle('dim', !spot); this.actIcon.innerHTML = icon(spot ? spot.icon : 'paw'); this.actLbl.textContent = spot ? spot.label : '';
  }
  refreshHud() {
    const G = this.G, t = G.time, w = t.dark > 0.6 && t.weather === 'sun' ? 'moon' : t.weather, k = [t.text(), t.day, w, t.running].join();
    if (k !== this._ck) { this._ck = k; this.wx.innerHTML = icon('wx_' + w); this.tEl.textContent = t.text(); this.dEl.textContent = `${t.seasonName} ${t.dayOfSeason}`; this.clock.classList.toggle('held', !t.running); }
    const p = G.state.buttons + '|' + G.state.ribbons;
    if (p !== this._pk) { this._pk = p; this.purse.replaceChildren(ico('button'), el('span', { text: G.state.buttons.toLocaleString('en-GB') }), G.state.ribbons ? el('span.rib', {}, ico('ribbon'), String(G.state.ribbons)) : ''); }
  }
  place(name) { this.placeTag.textContent = name; this.placeTag.classList.add('on'); this._pl?.(); this._pl = this.G.sched.after(2.4, () => this.placeTag.classList.remove('on')); }
  /** Standing instruction at the bottom of the screen; null hides it. */
  hint(text) { this.hintBox.classList.toggle('on', !!text); if (text) this.hintBox.textContent = text; }
  saved(ok = true) { this.savedTag.textContent = ok ? 'Saved' : 'This would not save!'; this.savedTag.classList.add('on'); clearTimeout(this._sv); this._sv = setTimeout(() => this.savedTag.classList.remove('on'), 1300); }
  // ------------------------------------------------------------ speech bubbles
  /** Bubble over an actor (or {x,y,z}, or an Object3D). kind: say | think | shout | tip | emote. tap: waits for a tap. html allowed only through opts.html.
   *  Text may start with a face such as '[happy]'. It stays up at least long enough to be read, whatever dur says. */
  bubble(who, text, { kind = 'say', dur, tap = false, name, colour, html, voice = true, local = false, wire = false } = {}) {
    // With two players, what I say is heard on the other screen, and nobody else puts words into the other bear's mouth. local: both devices say this one by themselves.
    const D = this.G.duo; if (D?.live && !tap && !local && !wire && kind !== 'tip') { if (who === this.G.partner && !D.puppets.size) return Promise.resolve(); if (who === this.G.player && kind !== 'emote' && text) D.send('say', { text, kind, dur }); }
    let mood; [mood, text] = moodOf(text);
    for (const b of [...this.bubbles]) if (b.who === who) this._popBubble(b);
    const box = el('div.b', html ? { html } : { text }); box.insertAdjacentHTML('beforeend', TAIL);
    if (kind === 'tip') box.style.setProperty('--bf', '#fff3c9');
    if (name) box.append(el('span.who', { text: name, style: { '--who': colour || 'var(--leaf)' } }));
    if (tap) box.append(el('span.more'));
    const inner = el('div', {}, box), n = el('div.bub.' + kind + (tap ? '.tap' : ''), {}, inner); this.bubLayer.append(n);
    const b = { who, n, inner, tap, kind }; this.bubbles.add(b);
    if (mood && who?.creature?.face) { who.creature.face(mood); b.mood = who.creature.expr; }
    if (tap) this._portrait(box, who, mood);
    if (voice && kind !== 'emote' && kind !== 'think' && text) this.G.audio.babble(who?.voice ?? 1, text.length, who);
    if (who?.creature?.talk && kind !== 'think' && kind !== 'emote') { who.creature.talk(true); this.G.sched.after(clamp(text.length * 0.045, 0.5, 2.6), () => who.creature.talk(false)); }
    b.done = new Promise((res) => { b.res = res; });
    if (tap) n.addEventListener('pointerdown', (e) => { e.stopPropagation(); this.advance(); });
    else b.cancel = this.G.sched.after(text && kind !== 'emote' ? Math.max(dur ?? 0, readTime(text)) : dur ?? 2, () => this._popBubble(b));
    this._placeBubble(b); return Object.assign(b.done, { bubble: b, close: () => this._popBubble(b) });
  }
  _popBubble(b) { if (!this.bubbles.has(b)) return; this.bubbles.delete(b); b.cancel?.(); b.n.remove(); if (b.mood && b.who.creature.expr === b.mood) b.who.creature.face('neutral'); b.res(); }
  /** A little round picture of whoever is talking, pulling the same face as the words. */
  _portrait(box, who, mood) {
    const id = who?.person || (this.G.bears?.bo === who ? 'bo' : this.G.bears?.ba === who ? 'ba' : null), url = id && this.G.portrait?.(id, 96, undefined, mood || 'happy'); if (!url) return;
    box.classList.add('face'); box.append(el('span.mug', { html: `<img alt="" src="${url}">` }));
  }
  _placeBubble(b) {
    const w = b.who; if (!w) return;
    if (w.creature) { w.headTop(v); if (!w.visible) { b.n.style.display = 'none'; return; } } else if (w.isObject3D) w.getWorldPosition(v); else v.set(w.x, w.y ?? 1.6, w.z);
    v.project(this.G.camera); const W = innerWidth, H = innerHeight;
    if (v.z > 1) { b.n.style.display = b.tap ? '' : 'none'; if (!b.tap) return; v.set(0, 0.2, 0); }
    let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H; const mug = b.n.querySelector('.mug') ? 36 : 0, bw = b.inner.offsetWidth / 2 + 14 + mug, bh = b.inner.offsetHeight + 30 + mug;
    const off = x < -80 || x > W + 80 || y < -60 || y > H + 200; b.n.style.display = off && !b.tap ? 'none' : '';
    x = clamp(x, bw, W - bw); y = clamp(y, bh, H - 20); b.px = x; b.py = y; b.w = bw * 2; b.h = bh; b.n.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }
  /** A short picture emote over a head: heart, note, sleep, surprise, question, sparkle, sad */
  emote(who, id, dur = 1.6, wire = false) { const D = this.G.duo; if (D?.live && !wire) { if (who === this.G.partner && !D.puppets.size) return Promise.resolve(); if (who === this.G.player) D.send('emo', { id, dur }); } return this.bubble(who, '', { kind: 'emote', wire: true, html: `<span class="ico" style="display:block">${id[0] === '<' ? id : icon(hasIcon('em_' + id) ? 'em_' + id : id)}</span>`, dur }); }
  /** Speak lines one after another above a head, each waiting for a tap. lines: string | string[]. choices: [{id,text}] shown with the last line → resolves with the id. The clock holds. */
  async talk(who, lines, { choices, name, hold = true, gate } = {}) {
    lines = Array.isArray(lines) ? lines : [lines]; const G = this.G, tok = 'talk' + Math.random();
    if (hold) { G.time.hold(tok); G.lock(tok); } this.root.classList.add('story');
    let answer;
    try {
      for (let i = 0; i < lines.length; i++) {
        const last = i === lines.length - 1 && choices, g = gate?.();
        const p = this.bubble(who, lines[i], { tap: !last, name: name ?? who?.name, colour: who?.colour, dur: 1e9 });
        if (last) { p.bubble.n.classList.add('tap'); p.bubble.tap = true; answer = await new Promise((res) => { const c = el('div.choices', {}, choices.map((o) => el('button.btn' + (o.kind ? '.' + o.kind : i ? '' : ''), { onclick: (e) => { e.stopPropagation(); G.audio.sfx('tap'); res(o.id); } }, o.icon ? ico(o.icon) : null, o.text))); c.addEventListener('pointerdown', (e) => e.stopPropagation()); this.root.append(c); p.bubble.choices = choices; p.bubble.pick = res; this._choice = p.bubble; }); this._choice = null; this.root.querySelectorAll(':scope > .choices').forEach((q) => q.remove()); p.close(); }
        else await p; await g?.pass();
      }
    } finally { if (hold) { G.time.release(tok); G.unlock(tok); } if (!this._story) this.root.classList.remove('story'); }
    return answer;
  }
  /** Go on to the next line of whatever is waiting for a tap. Also used by the action button and by tests. */
  advance() {
    if (this._next) { const f = this._next; this._next = null; this.G.audio.sfx('page'); f(); return true; }
    const b = [...this.bubbles].reverse().find((q) => q.tap && !q.choices); if (b) { this.G.audio.sfx('page'); this._popBubble(b); return true; }
    if (this._pop) { this._pop(); return true; }
    return false;
  }
  // ------------------------------------------------------------ storybook window
  /** The storyteller. pages: string | string[] | [{title, text, art}] . art is an icon id or an svg/img string. Queued, waits for taps, holds the clock. */
  narrate(pages, { title, art, gate } = {}) {
    const list = (Array.isArray(pages) ? pages : [pages]).map((p) => (typeof p === 'string' ? { text: p } : p));
    const run = async () => {
      const G = this.G; G.time.hold('story'); G.lock('story'); this._story = true; this.root.classList.add('story'); this.dimmer.classList.add('on');
      for (let i = 0; i < list.length; i++) {
        const p = { title: i === 0 ? title : undefined, art, ...list[i] };
        const g = gate?.(), go = el('span.go', {}, g?.mark, i < list.length - 1 ? 'Next' : 'OK'); const pic = p.art ? el('div.art', { html: p.art.startsWith('<') ? p.art : icon(p.art) }) : null;
        this.sayBox.replaceChildren(el('div.felt', { onpointerdown: (e) => { e.stopPropagation(); this.advance(); } }, pic, el('div', {}, p.title ? el('h3', { text: p.title }) : null, el('p', { text: p.text })), list.length > 1 ? el('span.pg', { text: `${i + 1} / ${list.length}` }) : null, go));
        this.sayBox.classList.add('on');
        await new Promise((r) => (this._next = r)); if (g) { this.sayBox.classList.add('wait'); await g.pass(); this.sayBox.classList.remove('wait'); }
      }
      this.sayBox.classList.remove('on'); this.dimmer.classList.remove('on'); this._story = false; this.root.classList.remove('story'); G.time.release('story'); G.unlock('story');
    };
    return (this.storyQ = this.storyQ.then(run, run));
  }
  /** A tip said once by the companion bear in a yellow bubble. Returns true if it was new. */
  tip(id, text, { force = false, dur = 6.5 } = {}) {
    const s = this.G.state; if (!s.settings.tips || (s.tips[id] && !force)) return false; s.tips[id] = this.G.time.day;
    (this._tips ??= []).push({ text, dur }); if (!this._tipping) this._runTips(); return true;
  }
  async _runTips() { this._tipping = true; const G = this.G; while (this._tips.length) { while (this.busy || G.locked) await G.sched.wait(0.5); const t = this._tips.shift(), p = G.partner; const near = p?.visible && !p.remote && Math.hypot(p.pos.x - G.player.pos.x, p.pos.z - G.player.pos.z) < 9; await this.bubble(near ? p : G.player, t.text, { kind: near ? 'tip' : 'think', local: true, dur: t.dur, name: near ? p.name : undefined }); await G.sched.wait(0.6); } this._tipping = false; }
  // ------------------------------------------------------------ toasts and cards
  toast(text, iconId) { const n = el('div.toast', {}, iconId ? ico(iconId) : null, el('span', { text })); this.toasts.append(n); while (this.toasts.children.length > 5) this.toasts.firstChild.remove(); this.G.sched.after(readTime(text, 8), () => { n.classList.add('out'); setTimeout(() => n.remove(), 420); }); }
  /** Called by the inventory when something is picked up. Joins repeats together. */
  gain(key, n) { const t = this._gain; if (t && t.key === key && t.n.isConnected && !t.n.classList.contains('out')) { t.count += n; t.txt.textContent = `${itemName(key)} ×${t.count}`; return; } const txt = el('span', { text: `${itemName(key)}${n > 1 ? ' ×' + n : ''}` }); const e = el('div.toast', {}, ico(key), txt); this.toasts.append(e); while (this.toasts.children.length > 5) this.toasts.firstChild.remove(); this._gain = { key, n: e, count: n, txt }; this.G.sched.after(2.8, () => { e.classList.add('out'); setTimeout(() => e.remove(), 420); }); }
  /** A celebration card in the middle: new recipe, keepsake, room finished. */
  async card({ title, text, icon: id, art, button = 'Lovely!', sound = 'fanfare', gate }) {
    const G = this.G, g = gate?.(); G.audio.sfx(sound); G.time.hold('card'); G.lock('card');
    await new Promise((res) => { const close = () => { this._pop = null; n.remove(); res(); }; const n = el('div.card-pop', { onpointerdown: (e) => e.stopPropagation() }, el('div.felt', {}, art || id ? el('div.big', { html: art || icon(id) }) : null, el('h2', { text: title }), text ? el('p', { text }) : null, el('button.btn', { text: button, onclick: close }))); this.root.append(n); this._pop = close; });
    try { await g?.pass(); } finally { G.time.release('card'); G.unlock('card'); }
  }
  // ------------------------------------------------------------ windows
  /** Open a stitched window. body: Node | html | (bodyEl, win) => void. tabs: [{id,label,icon,render(bodyEl, win)}]. Holds the clock while open. */
  window({ title, icon: id, body, tabs, tab, width, full = false, cls = '', onClose, hold = true, stay = false, foot } = {}) {
    const G = this.G, tok = 'win' + Math.random();
    const bodyEl = el('div.body'), row = tabs ? el('div.tabrow') : null;
    const footEl = el('div.foot'); if (foot) footEl.append(...[foot].flat()); else footEl.style.display = 'none';
    const back = el('div.win-back', { onpointerdown: (e) => { e.stopPropagation(); if (e.target === back && !stay) win.close(); } });
    const frame = el('div.win.felt' + (full ? '.full' : ''), { class: cls, style: width ? { '--ww': width + 'px' } : {} }, el('header', {}, id ? ico(id) : null, el('h2', { text: title || '' }), el('button.x', { 'aria-label': 'Close', onclick: () => win.close() })), row, bodyEl, footEl);
    back.append(frame);
    const win = {
      el: frame, body: bodyEl, foot: footEl, back, closed: null,
      setTitle: (t) => (frame.querySelector('h2').textContent = t),
      setFoot: (...k) => { footEl.replaceChildren(...k.flat().filter(Boolean)); footEl.style.display = footEl.children.length ? '' : 'none'; },
      show: (tid) => { win.tab = tid; row.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === tid)); bodyEl.replaceChildren(); bodyEl.style.overflow = ''; bodyEl.scrollTop = 0; tabs.find((t) => t.id === tid).render(bodyEl, win); },
      refresh: () => { const y = bodyEl.scrollTop; if (tabs) { win.show(win.tab); } else if (typeof body === 'function') { bodyEl.replaceChildren(); body(bodyEl, win); } bodyEl.scrollTop = y; },
      close: () => { if (!this.wins.includes(win)) return; this.wins.splice(this.wins.indexOf(win), 1); back.remove(); if (hold) { G.time.release(tok); } G.unlock(tok); G.audio.sfx('close'); onClose?.(); win._res(); },
    };
    win.closed = new Promise((r) => (win._res = r));
    if (tabs) row.append(...tabs.map((t) => { const b = el('button', { onclick: () => { G.audio.sfx('tap'); win.show(t.id); } }, t.icon ? ico(t.icon) : null, t.label); b.dataset.id = t.id; return b; }));
    this.root.append(back); this.wins.push(win); if (hold) G.time.hold(tok); G.lock(tok);
    if (tabs) win.show(tab || tabs[0].id); else if (typeof body === 'function') body(bodyEl, win); else if (body instanceof Node) bodyEl.append(body); else bodyEl.innerHTML = body || '';
    return win;
  }
  closeAll() { for (const w of [...this.wins]) w.close(); }
  /** Ask a question. buttons: [{id,text,kind}] → id, or null when closed. */
  ask(title, text, buttons = [{ id: true, text: 'Yes' }, { id: false, text: 'No', kind: 'plain' }], { icon: id } = {}) {
    return new Promise((res) => { let ans = null; const w = this.window({ title, icon: id, width: 560, body: el('p', { text, style: { fontSize: '20px', margin: '4px 0 8px' } }), foot: buttons.map((b) => el('button.btn' + (b.kind ? '.' + b.kind : ''), { onclick: () => { ans = b.id; w.close(); } }, b.icon ? ico(b.icon) : null, b.text)), onClose: () => res(ans) }); });
  }
  /** One item tile. opts: {n, price, onclick, on, off, unknown, sub} */
  tile(key, { n, price, onclick, on, off, unknown, sub, name } = {}) {
    const q = qualityOf(key);
    return el('button.tile' + (on ? '.on' : '') + (off ? '.off' : '') + (unknown ? '.unknown' : ''), { onclick }, el('span.pic', { html: icon(key) }), q ? el('span.q', { text: ['', 'Lovely', 'Prize'][q] }) : null, n !== undefined ? el('span.n', { text: n }) : null, el('span', { text: unknown ? '?' : name ?? item(key).name }), price !== undefined ? this.price(price) : null, sub ? el('small', { text: sub, style: { color: 'var(--cocoa2)' } }) : null);
  }
  price(n) { return el('span.pr', {}, ico('button'), String(n)); }
  /** Choose something from the backpack. filter(key) → boolean. Resolves with an item key or null. */
  pickItem({ title = 'Choose something', filter = () => true, empty = 'There’s nothing in your backpack that fits just now.', price, note } = {}) {
    return new Promise((res) => { let ans = null; const keys = Object.keys(this.G.state.inv).filter((k) => this.G.state.inv[k] > 0 && filter(k)); const w = this.window({ title, icon: 'backpack', body: keys.length ? el('div.grid', {}, keys.map((k) => { const t = this.tile(k, { n: this.G.state.inv[k], price: price ? price(k) : undefined, onclick: () => { ans = k; w.close(); } }), q = note?.(k); if (q) t.append(el('small', { text: q, style: { color: 'var(--leaf2)', fontSize: '15px', fontWeight: 700 } })); return t; })) : el('div.empty', { text: empty }), onClose: () => res(ans) }); });
  }
  /** Fade to cream, run fn, fade back. */
  async fade(fn, text = '') { this.fadeBox.textContent = text; this.fadeBox.classList.add('on'); this.G.lock('fade'); this.G.time.hold('fade'); await this.G.sched.wait(text ? 1.3 : 0.4); try { await fn?.(); } finally { await this.G.sched.wait(0.12); this.fadeBox.classList.remove('on'); this.G.unlock('fade'); this.G.time.release('fade'); } }
  cutscene(on) { this.root.classList.toggle('cut', on); }
  mini(on) { this.root.classList.toggle('mini', on); }
  get busy() { return this.wins.length > 0 || !!this._story || !!this._next || !!this._pop || this.fadeBox.classList.contains('on') || [...this.bubbles].some((b) => b.tap); }
  frame() {
    const list = [...this.bubbles]; for (const b of list) this._placeBubble(b);
    // two bubbles side by side: lift the one whose speaker is further up the screen
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], b = list[j]; if (a.px === undefined || b.px === undefined || a.n.style.display === 'none' || b.n.style.display === 'none') continue; const wx = (a.w + b.w) / 2 - Math.abs(a.px - b.px); if (wx <= 0) continue; const up = a.py <= b.py ? a : b, dn = up === a ? b : a, need = up.py - (dn.py - dn.h - 10); if (need > 0) { up.lift = Math.min(need, up.py - up.h - 6); up.py -= Math.max(0, up.lift); up.n.style.transform = `translate(${up.px.toFixed(1)}px,${up.py.toFixed(1)}px)`; } }
    this.refreshHud();
  }
}
