// The drawing hand shared by every icon. All shapes are plain strings of SVG on a 64 x 64 board.
// A shape = shade colour, then the same shape shrunk toward the light in the base colour, then the cocoa outline.
// No gradients, clips or ids, so an icon can be repeated on a page as often as we like.
export const INK = '#5A3B2E', CREAM = '#FFF7E8', WHITE = '#FFFDF6';
export const LEAF = '#7DBE5E', LEAF2 = '#5FA55A', LEAF3 = '#458A4C', BROWN = '#A9744A', GOLD = '#F7C24A', RED = '#E8505B', PINK = '#F59AB5', BLUE = '#7CBFE0', PURPLE = '#A583D6', ORANGE = '#F58F3F';
const n = (v) => Math.round(v * 10) / 10;
const hex = (c) => { c = c.slice(1); if (c.length === 3) c = c.replace(/./g, '$&$&'); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) || 0); };
const str = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const x = hex(a), y = hex(b); return str(x.map((v, i) => v + (y[i] - v) * t)); };
/** Darker, a touch plummy: the shade colour. */
export const dk = (c, t = 1) => { const [r, g, b] = hex(c); return str([r * (1 - 0.13 * t), g * (1 - 0.23 * t), b * (1 - 0.18 * t)]); };
export const lt = (c, t = 0.45) => mix(c, '#fffdf2', t);
export const isHex = (c) => typeof c === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c);

/** Smooth closed blob through points [x,y,x,y,…]. */
export function blob(p) {
  const N = p.length / 2, g = (i) => { i = ((i % N) + N) % N; return [p[i * 2], p[i * 2 + 1]]; }; let d = `M${n(p[0])} ${n(p[1])}`;
  for (let i = 0; i < N; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`; }
  return d + 'Z';
}
/** Smooth open curve through points. */
export function curve(p) {
  const N = p.length / 2, g = (i) => { i = Math.max(0, Math.min(N - 1, i)); return [p[i * 2], p[i * 2 + 1]]; }; let d = `M${n(p[0])} ${n(p[1])}`;
  for (let i = 0; i < N - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`; }
  return d;
}
/** Ellipse as a path, optionally turned by r degrees. */
export function oval(cx, cy, rx, ry = rx, r = 0) {
  const c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180), k = 0.5523, q = (x, y) => `${n(cx + x * rx * c - y * ry * s)} ${n(cy + x * rx * s + y * ry * c)}`;
  return `M${q(1, 0)}C${q(1, k)} ${q(k, 1)} ${q(0, 1)}C${q(-k, 1)} ${q(-1, k)} ${q(-1, 0)}C${q(-1, -k)} ${q(-k, -1)} ${q(0, -1)}C${q(k, -1)} ${q(1, -k)} ${q(1, 0)}Z`;
}
/** Rounded box as a path, sides a little soft. */
export const box = (x, y, w, h, r = 5) => `M${n(x + r)} ${n(y)}L${n(x + w - r)} ${n(y)}Q${n(x + w)} ${n(y)} ${n(x + w)} ${n(y + r)}L${n(x + w)} ${n(y + h - r)}Q${n(x + w)} ${n(y + h)} ${n(x + w - r)} ${n(y + h)}L${n(x + r)} ${n(y + h)}Q${n(x)} ${n(y + h)} ${n(x)} ${n(y + h - r)}L${n(x)} ${n(y + r)}Q${n(x)} ${n(y)} ${n(x + r)} ${n(y)}Z`;
export const poly = (p) => { let d = ''; for (let i = 0; i < p.length; i += 2) d += (i ? 'L' : 'M') + n(p[i]) + ' ' + n(p[i + 1]); return d + 'Z'; };
/** Fur edge: a closed ring of soft tufts. amp may be a number or fn(angle°) (0 = right, 90 = down). */
export function fur(cx, cy, rx, ry, count = 16, amp = 0.12, lean = 0) {
  let d = ''; const at = (a, k) => `${n(cx + Math.cos(a) * rx * k)} ${n(cy + Math.sin(a) * ry * k)}`, A = typeof amp === 'function' ? amp : () => amp, st = Math.PI * 2 / count;
  for (let i = 0; i < count; i++) { const a = i * st - Math.PI / 2, m = a + st / 2, down = Math.cos(m) >= 0 ? 1 : -1, tip = m + down * st * lean, k = 1 + A(((m * 180 / Math.PI) + 360) % 360); if (!i) d = `M${at(a, 1)}`; d += `Q${at(a + (m - a) * 0.5, 1 + (k - 1) * 0.55)} ${at(tip, k)}Q${at(m + (a + st - m) * 0.55, 1 + (k - 1) * 0.35)} ${at(a + st, 1)}`; }
  return d + 'Z';
}
/** Cloud edge: a closed ring of round puffs. */
export function puff(cx, cy, rx, ry, count = 9, amp = 0.2, turn = 0) {
  let d = ''; const st = Math.PI * 2 / count, at = (a, k) => `${n(cx + Math.cos(a) * rx * k)} ${n(cy + Math.sin(a) * ry * k)}`;
  for (let i = 0; i < count; i++) { const a = i * st - Math.PI / 2 + turn, b = a + st; if (!i) d = `M${at(a, 1)}`; d += `C${at(a + st * 0.08, 1 + amp * 1.5)} ${at(b - st * 0.08, 1 + amp * 1.5)} ${at(b, 1)}`; }
  return d + 'Z';
}
export function star(cx, cy, r, k = 0.5, pts = 5, turn = -90) { const p = []; for (let i = 0; i < pts * 2; i++) { const a = (turn + i * 180 / pts) * Math.PI / 180, q = i % 2 ? r * k : r; p.push(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } return p; }

const light = (d) => { const v = d.match(/-?[\d.]+/g).map(Number); let a = 1e9, b = -1e9, c = 1e9, e = -1e9; for (let i = 0; i + 1 < v.length; i += 2) { a = Math.min(a, v[i]); b = Math.max(b, v[i]); c = Math.min(c, v[i + 1]); e = Math.max(e, v[i + 1]); } return [a + (b - a) * 0.3, c + (e - c) * 0.24]; };
/**
 * Painted shape with outline. d must use absolute M L Q C Z only.
 * o: flat (no shade) · k size of the lit part · a [x,y] light point · s shade colour · in markup drawn under the outline · w outline width (0 none) · c outline colour
 */
export function P(d, fill, o = {}) {
  const w = o.w === undefined ? '' : o.w === 0 ? ' stroke="none"' : ` stroke-width="${o.w}"`, c = o.c ? ` stroke="${o.c}"` : '';
  if (o.flat && !o.in) return `<path d="${d}" fill="${fill}"${w}${c}/>`;
  const k = o.k ?? 0.85, [x, y] = o.a || light(d);
  return (o.flat ? `<path d="${d}" fill="${fill}" stroke="none"/>` : `<path d="${d}" fill="${o.s || dk(fill)}" stroke="none"/><path d="${d}" fill="${fill}" stroke="none" transform="translate(${n(x * (1 - k))} ${n(y * (1 - k))}) scale(${k})"/>`) + (o.in || '') + (o.w === 0 ? '' : `<path d="${d}"${w}${c}/>`);
}
export const O = (cx, cy, rx, ry, fill, o) => P(oval(cx, cy, rx, ry, o?.r), fill, o);
export const B = (pts, fill, o) => P(blob(pts), fill, o);
/** Plain line. */
export const L = (d, col = INK, w = 2.4) => `<path d="${d}" stroke="${col}" stroke-width="${w}"/>`;
/** Outlined line: stems, handles, ropes. */
export const LL = (d, col, w = 4, ow = 2.6) => `<path d="${d}" stroke-width="${n(w + ow * 2)}"/><path d="${d}" stroke="${col}" stroke-width="${w}"/>`;
/** Many small shapes sharing one silhouette outline, so fine detail stays light. list: [[d, fill], …] */
export const bunch = (list, ow = 2.4, sep = 0) => `<path d="${list.map((q) => q[0]).join('')}" stroke-width="${ow * 2}"/>` + list.map(([d, c]) => `<path d="${d}" fill="${c}" ${sep ? `stroke="${dk(c, 1.7)}" stroke-width="${sep}"` : 'stroke="none"'}/>`).join('');
/** Leaf shape as a path only. */
export const leafD = (x, y, l, a, wd = 0.32) => { const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), q = (u, v) => `${n(x + c * u * l - s * v * l)} ${n(y + s * u * l + c * v * l)}`; return `M${q(0, 0)}C${q(0.2, -wd * 1.2)} ${q(0.72, -wd * 1.15)} ${q(1, 0)}C${q(0.72, wd * 1.15)} ${q(0.2, wd * 1.2)} ${q(0, 0)}Z`; };
/** Flat fill without outline. */
export const F = (d, col, op) => `<path d="${d}" fill="${col}" stroke="none"${op ? ` opacity="${op}"` : ''}/>`;
export const dot = (x, y, r, col = INK) => `<circle cx="${n(x)}" cy="${n(y)}" r="${r}" fill="${col}" stroke="none"/>`;
/** White shine, top left. */
export const shine = (x, y, rx = 5, ry = 3, r = -35, op = 0.6) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff" stroke="none" opacity="${op}" transform="rotate(${r} ${x} ${y})"/>`;
/** A whole 64-board drawing placed with its centre at x,y, scaled and turned. Outlines stay readable. */
export const put = (s, x, y, k = 0.5, r = 0, w) => `<g transform="translate(${n(x)} ${n(y)})${r ? ` rotate(${r})` : ''} scale(${k}) translate(-32 -32)" stroke-width="${n(w ?? 2.3 / k)}">${s}</g>`;
export const turn = (s, r, x = 32, y = 32) => `<g transform="rotate(${r} ${x} ${y})">${s}</g>`;
export const flip = (s) => `<g transform="translate(64 0) scale(-1 1)">${s}</g>`;

// ---------- small shared props
/** Leaf from its foot at x,y, length l, pointing along angle a (degrees, -90 = up). */
export function leaf(x, y, l, a, col = LEAF, wd = 0.32, o = {}) {
  const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), q = (u, v) => `${n(x + c * u * l - s * v * l)} ${n(y + s * u * l + c * v * l)}`;
  return P(`M${q(0, 0)}C${q(0.2, -wd * 1.2)} ${q(0.72, -wd * 1.15)} ${q(1, 0)}C${q(0.72, wd * 1.15)} ${q(0.2, wd * 1.2)} ${q(0, 0)}Z`, col, { k: 0.8, ...o }) + (o.plain ? '' : L(`M${q(0.12, 0)}L${q(0.68, 0)}`, dk(col, 1.7), o.vw || 1.8));
}
export const berry = (x, y, r, col, o) => O(x, y, r, r, col, o) + shine(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.2);
export const steam = (xs = [22, 32, 42], y = 4, h = 13, col = '#C9AF98') => xs.map((x, i) => { const a = y + (i % 2 ? -1 : 2); return L(`M${x} ${a + h}C${x - 5} ${a + h * 0.66} ${x + 5} ${a + h * 0.4} ${x} ${a}`, col, 3); }).join('');
/** Four-point twinkle. */
export const spark = (x, y, r = 6, col = '#FFD75E', w = 2) => P(`M${x} ${n(y - r)}Q${n(x + r * 0.18)} ${n(y - r * 0.18)} ${n(x + r)} ${y}Q${n(x + r * 0.18)} ${n(y + r * 0.18)} ${x} ${n(y + r)}Q${n(x - r * 0.18)} ${n(y + r * 0.18)} ${n(x - r)} ${y}Q${n(x - r * 0.18)} ${n(y - r * 0.18)} ${x} ${n(y - r)}Z`, col, { flat: 1, w });
export const heart = (x, y, r, col = '#EE5D7E', o) => P(`M${x} ${n(y + r * 0.95)}C${n(x - r * 1.5)} ${n(y + r * 0.1)} ${n(x - r * 1.15)} ${n(y - r * 1.05)} ${n(x - r * 0.48)} ${n(y - r * 0.9)}C${n(x - r * 0.15)} ${n(y - r * 0.85)} ${x} ${n(y - r * 0.55)} ${x} ${n(y - r * 0.4)}C${x} ${n(y - r * 0.55)} ${n(x + r * 0.15)} ${n(y - r * 0.85)} ${n(x + r * 0.48)} ${n(y - r * 0.9)}C${n(x + r * 1.15)} ${n(y - r * 1.05)} ${n(x + r * 1.5)} ${n(y + r * 0.1)} ${x} ${n(y + r * 0.95)}Z`, col, o);
export const mushroom = (x, y, r, cap, stem = '#FBEBD0', o = {}) => P(`M${x - r * 0.38} ${n(y)}C${n(x - r * 0.3)} ${n(y + r * 0.5)} ${n(x - r * 0.55)} ${n(y + r * 0.9)} ${n(x - r * 0.45)} ${n(y + r * 1.1)}Q${x} ${n(y + r * 1.3)} ${n(x + r * 0.45)} ${n(y + r * 1.1)}C${n(x + r * 0.55)} ${n(y + r * 0.9)} ${n(x + r * 0.3)} ${n(y + r * 0.5)} ${n(x + r * 0.38)} ${n(y)}Z`, stem) + P(`M${n(x - r)} ${n(y + r * 0.1)}C${n(x - r * 1.1)} ${n(y - r * 1.15)} ${n(x + r * 1.1)} ${n(y - r * 1.15)} ${n(x + r)} ${n(y + r * 0.1)}Q${x} ${n(y + r * 0.45)} ${n(x - r)} ${n(y + r * 0.1)}Z`, cap, o) + shine(x - r * 0.4, y - r * 0.42, r * 0.24, r * 0.15);
export const pot = (col = '#D9835A') => P('M16 40L48 40L44.5 58Q44 61 41 61L23 61Q20 61 19.5 58Z', col) + P(box(13, 34, 38, 9, 3), lt(col, 0.15));
export const plate = (cy = 44, rx = 28, ry = 13, col = WHITE) => O(32, cy, rx, ry, col, { k: 0.93, s: '#E3D2C4' }) + `<path d="${oval(32, cy - 1, rx * 0.72, ry * 0.66)}" stroke="#D9C3AE" stroke-width="1.8"/>`;
/** Wrap a drawing as a finished icon. */
export const svg = (s, vb = 64) => `<svg class="ic" viewBox="0 0 ${vb} ${vb}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${s}</svg>`;
