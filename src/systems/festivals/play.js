// Pieces of play that several festivals share: throwing, holding a heart, the shared moment.
import { el, clamp, rand } from '../../core/util.js';
import { icon } from '../../ui/ui.js';
import { Stage, sticker, O } from './stage.js';

const svg = (s) => `<svg class="ic" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">${s}</svg>`;
export { svg };
export const HEART = svg('<path d="M32 55C12 41 6 31 8 21c2-10 15-13 24-1 9-12 22-9 24 1 2 10-4 20-24 34Z" fill="#D9486E" stroke="#5A3B2E" stroke-width="3" stroke-linejoin="round"/><path d="M16 21c1-4 5-5 8-4" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".8"/>');
export const STAR = (on = true) => svg(`<path d="M32 6l8 17 18 2-13 13 3 19-16-9-16 9 3-19L6 25l18-2Z" fill="${on ? '#F4B740' : '#EFD9B4'}" stroke="#5A3B2E" stroke-width="3" stroke-linejoin="round"/>`);
export const ARROW = svg('<path d="M8 24h26V12l22 20-22 20V40H8Z" fill="#F4B740" stroke="#5A3B2E" stroke-width="4" stroke-linejoin="round"/>');
/** The face of a bear as an svg or picture. */
export const faceOf = (G, b, px = 120) => { const u = G.portrait?.(b.id, px); if (u) return `<img src="${u}" alt="" style="width:100%;height:100%;border-radius:50%;background:#dff0d8">`; const c = b.creature.look?.main || (b.id === 'bo' ? '#c98f4e' : '#f6e6c8'); return svg(`<g stroke="#5A3B2E" stroke-width="3"><circle cx="16" cy="18" r="9" fill="${c}"/><circle cx="48" cy="18" r="9" fill="${c}"/><ellipse cx="32" cy="35" rx="24" ry="21" fill="${c}"/></g><ellipse cx="32" cy="42" rx="11" ry="8" fill="#fff6e6"/><ellipse cx="32" cy="38" rx="4" ry="3" fill="#5A3B2E"/><circle cx="21" cy="32" r="3" fill="#33211a"/><circle cx="43" cy="32" r="3" fill="#33211a"/>`); };
export const pips = (n, of, cols) => Array.from({ length: of }, (_, i) => `<span class="pip${i < n ? ' on' : ''}" ${cols?.[i] ? `style="background:${cols[i]}"` : ''}></span>`).join('');
/** A round button that fills while it is held. Letting go only pauses it. */
export function hold(st, label, { secs = 1.8, pic = HEART, onStart, onStop, onTick } = {}) {
  let k = 0, on = false; const G = st.G, C = 2 * Math.PI * 66, n = el('button.fst-hold', { 'aria-label': label, html: `<svg class="ring" viewBox="0 0 150 150"><circle cx="75" cy="75" r="66" fill="none" stroke="var(--cream3)" stroke-width="10"/><circle class="r" cx="75" cy="75" r="66" fill="none" stroke="var(--berry)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}"/></svg>` }, el('span.pic', { html: pic.startsWith('<') ? pic : icon(pic) }), el('b', { text: label }));
  const ring = n.querySelector('.r'); st.bottom.append(n); st.bottom.style.paddingBottom = '30px'; const go = (v) => { if (on === v) return; on = v; if (v) { G.audio.sfx('purr', { vol: 0.5 }); onStart?.(); } else onStop?.(); };
  n.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); go(true); }); const up = () => go(false); addEventListener('pointerup', up); addEventListener('pointercancel', up); st._primary = { click: () => go(!on) };
  return st.until(new Promise((res) => st.on((dt) => { if (on) k = Math.min(1, k + dt / secs); ring.style.strokeDashoffset = C * (1 - k); onTick?.(k, on); if (k >= 1) { res(true); return false; } }))).finally(() => { n.remove(); st.bottom.style.paddingBottom = ''; removeEventListener('pointerup', up); removeEventListener('pointercancel', up); st._primary = null; });
}
/** Throwing: the thing flies where the finger lets go. targets(): [{x,y,z,r,hit(ball)}]. make() gives a mesh. */
export function thrower(st, { make, from = { x: 0, y: 1, z: 4.4 }, wallZ = 0, targets, onThrow, onMiss, each = 0.45, arc = 1.1, spin = 7 }) {
  let last = [], hand = make(), ready = true, down = false, stop = false; st.group.add(hand); hand.position.set(from.x, from.y, from.z);
  const launch = async (a) => {
    ready = false; const b = hand; hand = null; onThrow?.(); st.G.audio.sfx('whoosh'); const s = b.position.clone(); let best = null, bd = 1e9; for (const t of targets()) { const d = Math.hypot(t.x - a.x, t.y - a.y) - t.r; if (d < bd) { bd = d; best = t; } }
    const tgt = best && bd < (st.easy ? 9 : 0.28) ? best : null, e = { x: a.x, y: Math.max(0.1, a.y), z: wallZ };
    st.G.sched.after(each, () => { if (st.over || stop) return; hand = make(); st.group.add(hand); hand.position.set(from.x, from.y, from.z); ready = true; });
    await st.tween(0.5, (k) => { const q = tgt ? { x: tgt.x, y: tgt.y, z: tgt.z } : e; b.position.set(s.x + (q.x - s.x) * k, s.y + (q.y - s.y) * k + Math.sin(k * Math.PI) * arc, s.z + (q.z - s.z) * k); b.rotation.x -= 0.03 * spin; }, (t) => t);
    if (tgt) tgt.hit(b); else onMiss?.(b, e); b.removeFromParent();
  };
  st.h = {
    down: (p) => { down = true; last = [p]; }, move: (p) => { if (!down) return; last.push(p); if (last.length > 5) last.shift(); if (hand) { const q = st.wall(p, from.z); hand.position.x = clamp(from.x + (q.x - from.x) * 0.5, from.x - 1, from.x + 1); hand.position.y = clamp(from.y + (q.y - from.y) * 0.3, from.y - 0.3, from.y + 0.6); } },
    up: (p, c) => { if (!down) return; down = false; if (c || !ready || !hand) return; const o = last[0], vx = p.x - o.x, vy = p.y - o.y; launch(st.wall({ x: p.x + clamp(vx * 0.35, -120, 120), y: p.y + clamp(vy * 0.35, -120, 60) }, wallZ)).catch(() => {}); },
  };
  return { stop: () => { stop = true; st.h = null; hand?.removeFromParent(); } };
}
/** Hearts floating up between the two bears. */
export function hearts(st, x = 0, y = 1.5, z = 0.2, n = 7) { for (let i = 0; i < n; i++) st.G.sched.after(i * 0.16, () => { if (st.over) return; const s = sticker(HEART, 0.24 + rand() * 0.2, { base: false }), a = rand() * 6, X = x + (rand() - 0.5) * 0.9; s.position.set(X, y, z); st.group.add(s); let t = 0; st.on((dt) => { t += dt; s.position.set(X + Math.sin(t * 2.4 + a) * 0.14, y + t * 0.75, z); s.material.opacity = clamp(2.4 - t); if (t > 2.4) { s.removeFromParent(); return false; } }); }); }

/**
 * The shared moment with the other bear, once per festival.
 * T: {tod, set(st, c), me, you, cam, lines, ask, choices:[{id,text,reply,act}], play(st, c, choice), hold, end, caption}. Texts may be functions of c = {me, you, last, he}.
 */
export async function together(G, f, T, last) {
  const you = G.partner, c = { you, me: G.player, last, he: you.id === 'bo', G }, V = (q) => (typeof q === 'function' ? q(c) : q), M = T.me || [-0.52, 0, 0.16, 'sit'], Y = T.you || [0.52, 0, -0.16, 'sit'];
  const st = new Stage(G, { icon: 'hug', season: f.season, tod: T.tod || 'gold', music: null });
  return st.run(() => { T.set(st, c); st.put('me', ...M); st.put('you', ...Y); }, async () => {
    await st.cam({ y: 0.85, dist: 8, pitch: 0.4, ...(T.cam0 || {}) }, 0); await st.cam({ y: 0.78, dist: 5.2, pitch: 0.2, ...(T.cam || {}) }, 2.2);
    const L = V(T.lines); if (L?.length) await st.talk('you', L); const ch = V(T.choices), a = await st.talk('you', V(T.ask), { choices: ch.map((o) => ({ id: o.id, text: o.text })) }), o = ch.find((q) => q.id === a) || ch[0]; if (o.act) { you.play(o.act, { dur: 2 }); G.player.play(o.act, { dur: 2 }); } await st.talk('you', [V(o.reply)].flat()); await T.play?.(st, c, o);
    st.put('me', ...M); st.put('you', ...Y); let beat = -1; st.tell(V(T.hold) || 'Hold the heart and lean in'); await hold(st, 'Hold', { onTick: (k, on) => { const s = 1 - 0.3 * k; if (!T.fixed) { c.me.pos.x = O.x + M[0] * s; you.pos.x = O.x + Y[0] * s; } const b = Math.floor(st.t * 2); if (on && b !== beat) { beat = b; hearts(st, 0, 1.5, 0.2, 1); } } });
    st.tell(null); c.me.creature.face?.('love'); you.creature.face?.('love'); if (T.pose) { c.me.play(T.pose); you.play(T.pose); } hearts(st, 0, 1.45, 0.3, 9); G.audio.sfx('hug'); await st.wait(1); st.flash(); await G.photo?.keep?.({ kind: 'festival', caption: V(T.caption) || `${f.name}, year ${G.time.year}` }); await st.wait(1); await st.say('you', V(T.end), { dur: 2.8 }); return { answer: o.id, text: o.text };
  });
}
/** Three-star score from a fraction. */
export const starsOf = (v, a = 0.4, b = 0.75) => (v >= b ? 3 : v >= a ? 2 : 1);
/** Hold the big button, let go at the right moment. → 0..1 */
export function power(st, label, { speed = 0.55, from = 0.62, to = 0.8, onTick, text = 'Let go in the green', sound } = {}) {
  const m = st.meter({ label: text, from, to }), b = st.button(label); let on = false, v = 0, end = false, done; const go = () => { if (!on && !end) { on = true; if (sound) st.G.audio.sfx(sound); } }, stop = () => { if (on) { on = false; end = true; done(v); } };
  b.el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); go(); }); addEventListener('pointerup', stop); addEventListener('pointercancel', stop); st._primary = { click: () => (on ? stop() : go()) };
  return st.until(new Promise((r) => { done = r; st.on((dt) => { if (end) return false; if (on) { v = Math.min(1, v + speed * dt * (st.easy ? 0.55 : 1)); m.set(v); onTick?.(v); if (v >= 1) stop(); } }); })).finally(() => { end = true; m.remove(); b.remove(); st._primary = null; removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); });
}
/** How close a power was to its zone: 1 inside, less outside. */
export const fit = (v, from, to) => (v < from ? Math.max(0.15, v / from) : v <= to ? 1 : Math.max(0.2, 1 - (v - to) * 3));
/** A tidy throwing game: n throws at bouncing marks. kind(i) → mesh of a mark, ball() → mesh to throw. */
export async function toss(st, { ball, mark, spots, n = 8, wallZ = -1.6, onHit, tell }) {
  const G = st.G, T = spots.map(([x, y, r = 0.42], i) => { const m = mark(i); m.position.set(x, y, wallZ); st.group.add(m); return { i, m, x, y: y + 0.25, z: wallZ, r, y0: y, x0: x }; }); let left = n, hits = 0, fin; const all = new Promise((r) => { fin = r; }), upd = () => st.score(`${hits} hits &nbsp; ${pips(left, n)}`); upd(); st.tell(tell);
  st.on((dt, t) => { for (const q of T) { if (q.down) continue; q.x = q.x0 + (st.easy ? 0 : Math.sin(t * 0.9 + q.i * 1.7) * 0.28); q.m.position.x = q.x; } });
  const th = thrower(st, { make: ball, wallZ, targets: () => T.filter((q) => !q.down).map((q) => ({ x: q.x, y: q.y, z: q.z, r: q.r, hit: () => { q.down = 1; hits++; upd(); G.audio.sfx('pop'); st.burst(q.x, q.y, q.z + 0.2, { n: 14, up: 2 }); onHit?.(q); st.tween(0.35, (k) => { q.m.scale.setScalar(1 - k * 0.98); }).catch(() => {}); G.sched.after(1.3, () => { q.down = 0; q.m.scale.setScalar(1); }); } })), onThrow: () => { left--; upd(); if (!left) G.sched.after(1.1, fin); }, each: 0.5 });
  const tap = st.button('Throw', null); tap.el.style.display = 'none'; await st.until(all); th.stop(); tap.remove(); st.score(null); return hits;
}
