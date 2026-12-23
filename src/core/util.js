// Small helpers shared by every module.
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => clamp((v - a) / (b - a));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const dampAng = (a, b, k, dt) => a + angDiff(a, b) * (1 - Math.exp(-k * dt));
export const dist2 = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const ease = {
  linear: (t) => t, inOut: smooth, out: (t) => 1 - (1 - t) ** 3, in: (t) => t ** 3,
  back: (t) => { const c = 1.70158; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; },
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375; return n * (t -= 2.625 / d) * t + 0.984375; },
};
/** Seeded random generator. const r = rng(7); r() 0..1; r.int(a,b) inclusive; r.pick(list); r.range(a,b); r.chance(p) */
export function rng(seed) {
  let s = (typeof seed === 'string' ? hashStr(seed) : seed) >>> 0;
  const f = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.seed = (n) => { s = (typeof n === 'string' ? hashStr(n) : n) >>> 0; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = (l) => l[Math.floor(f() * l.length)];
  f.chance = (p) => f() < p;
  f.shuffle = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  return f;
}
export function hashStr(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
/** Deterministic 0..1 value from any numbers or strings. */
export const hash01 = (...a) => rng(hashStr(a.join('|')))();
export const rand = rng((Date.now() ^ (Math.random() * 1e9)) >>> 0);

/** DOM builder: el('div.card', {onclick, style, html, text}, child, child…) */
export function el(sel, props = {}, ...kids) {
  if (typeof props !== 'object' || props === null || props instanceof Node || Array.isArray(props)) { kids.unshift(props); props = {}; }
  const [tag, ...cls] = sel.split('.');
  const n = document.createElement(tag || 'div');
  if (cls.length) n.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else if (k === 'html') n.innerHTML = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'class') n.className += ' ' + v;
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v);
  }
  for (const c of kids.flat(3)) if (c !== null && c !== undefined && c !== false) n.append(c instanceof Node ? c : document.createTextNode(c));
  return n;
}
export function addCSS(css) { const s = document.createElement('style'); s.textContent = css; document.head.append(s); }
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
/** "a, b and c" */
export const listText = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
/** Fill missing keys of target from defaults, deeply. Arrays are left alone. */
export function fillDefaults(target, defs) {
  for (const k in defs) {
    const d = defs[k];
    if (target[k] === undefined) target[k] = structuredClone(d);
    else if (d && typeof d === 'object' && !Array.isArray(d) && target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) fillDefaults(target[k], d);
  }
  return target;
}
export class Bus {
  constructor() { this.m = new Map(); }
  on(evt, fn) { for (const e of evt.split(' ')) { if (!this.m.has(e)) this.m.set(e, new Set()); this.m.get(e).add(fn); } return () => this.off(evt, fn); }
  once(evt, fn) { const off = this.on(evt, (...a) => { off(); fn(...a); }); return off; }
  off(evt, fn) { for (const e of evt.split(' ')) this.m.get(e)?.delete(fn); }
  emit(evt, ...a) { const s = this.m.get(evt); if (s) for (const fn of [...s]) { try { fn(...a); } catch (e) { console.error(`[bus ${evt}]`, e); } } }
}
/** Timers that run on game frames, so tests can step them. Never use setTimeout for gameplay. */
export class Sched {
  constructor() { this.list = new Set(); }
  after(s, fn) { const t = { left: s, fn }; this.list.add(t); return () => this.list.delete(t); }
  every(s, fn) { const t = { left: s, fn: () => { t.left += s; this.list.add(t); if (fn() === false) this.list.delete(t); } }; this.list.add(t); return () => this.list.delete(t); }
  wait(s) { return new Promise((r) => this.after(s, r)); }
  /** tween(dur, k => …, ease) → Promise */
  tween(dur, fn, e = ease.inOut) { return new Promise((r) => { const t = { tw: 0, dur, step: (dt) => { t.tw += dt; const k = clamp(t.tw / dur); fn(e(k), k); if (k >= 1) { this.list.delete(t); r(); } } }; this.list.add(t); fn(e(0), 0); }); }
  tick(dt) { for (const t of [...this.list]) { if (!this.list.has(t)) continue; try { if (t.step) t.step(dt); else { t.left -= dt; if (t.left <= 0) { this.list.delete(t); t.fn(); } } } catch (e) { console.error('[sched]', e); this.list.delete(t); } } }
}
/** A spoken line may begin with the face to pull while saying it: '[happy] Hello!'. Returns [face or null, the words]. */
export function moodOf(text) { const m = /^\[([a-z]+)\]\s*/.exec(text || ''); return m ? [m[1], text.slice(m[0].length)] : [null, text]; }
/** Seconds a player needs to read some words without hurrying. */
export const readTime = (text, max = 14) => Math.min(max, Math.max(2.5, 2 + text.length * 0.065));
