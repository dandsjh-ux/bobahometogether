// The heart of playing together. The whole home is one JSON document. Each side works out what it changed (diff),
// sends the small list of changes (ops), and everybody applies the same ops in the same order (apply), so every copy ends up equal.
// This file is used by the browser and by the server, so it must stay free of anything that only exists in one of them.
//
// ops:  ['s', path, value]          set
//       ['n', path, value]          make it if it is missing, or fill in only the parts that are missing
//       ['d', path]                 delete
//       ['+', path, n]              add to a number, so that two people earning at once both count
//       ['m', path, n]              keep the larger number
//       ['c', path, [[i, 'text']]]  overwrite letters in a long string (the farm keeps one letter for each tile)
//       ['i', path, index, value, field?]   put into a list, unless one with the same key is already there
//       ['x', path, value]          take the first equal thing out of a list
//       ['X', path, field, key]     take the thing with this key out of a list
// path: a list of steps. A string is a key, a number is a place in a list, and [field, key] is the thing in a list whose field equals key.

/** These belong to one player and never leave the device. */
export const MINE = new Set(['who', 'settings', 'tips', 'played', 'last', 'v']);
/** Paths that are never compared: the clock's minutes travel by themselves, and the chosen seed is each player's own. */
const SKIP = new Set(['time.min', 'farm.seed', 'companion.act', 'companion.follow']);
const COUNT = /^(buttons|ribbons|inv\.[^.]+|seen\.[^.]+|stats\.[^.]+|house\.store\.[^.]+|farm\.crate\.[^.]+|larder\.[^.]+\.[^.]+|animals\.trough\.[^.]+|people\.p\.[^.]+\.pts|companion\.hugs|animals\.ring\.clears)$/;
const FLOOR = /^(buttons|ribbons|inv\.|house\.store\.|farm\.crate\.|larder\.|animals\.trough\.)/, GONE = /^(inv|house\.store|farm\.crate|larder\.[^.]+)\./;
const MAX = new Set(['house.nid', 'house.best', 'animals.next', 'skating.best.pond', 'skating.best.river', 'mountain.best']);
const BAD = new Set(['__proto__', 'constructor', 'prototype']);
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const norm = (v) => (typeof v === 'number' && !Number.isFinite(v) ? null : v);

export function same(a, b) {
  a = norm(a); b = norm(b); if (a === b) return true; if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return (a ?? null) === (b ?? null);
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) { if (a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (!same(a[i], b[i])) return false; return true; }
  for (const k in a) if (a[k] !== undefined && !same(a[k], b[k])) return false; for (const k in b) if (b[k] !== undefined && a[k] === undefined) return false; return true;
}
const dot = (path) => { let s = ''; for (const p of path) s += (s ? '.' : '') + (Array.isArray(p) ? '#' : p); return s; };
/** The field that names each thing in both lists, if there is one. */
function keyOf(a, b) {
  if (!a.length && !b.length) return null; for (const f of ['id', 'n', 'i']) { let ok = true; for (const l of [a, b]) { const seen = new Set(); for (const e of l) { const k = isObj(e) ? e[f] : undefined; if ((typeof k !== 'string' && typeof k !== 'number') || seen.has(k)) { ok = false; break; } seen.add(k); } if (!ok) break; } if (ok) return f; } return null;
}

/** What turns a into b? skip(path string) → true leaves a part out. */
export function diff(a, b, skip, path = [], out = []) {
  for (const k in b) {
    if (BAD.has(k)) continue; const p = [...path, k], s = path.length < 5 ? dot(p) : ''; if ((!path.length && MINE.has(k)) || SKIP.has(s) || skip?.(s)) continue;
    const v = norm(b[k]); if (v === undefined) { if (own(a, k) && a[k] !== undefined) out.push(['d', p]); continue; }
    if (a[k] === undefined) { if (typeof v === 'number' && COUNT.test(s) && Number.isInteger(v)) { if (v) out.push(['+', p, v]); else if (!GONE.test(s)) out.push(['n', p, 0]); } else out.push([v !== null && typeof v === 'object' ? 'n' : 's', p, clone(v)]); continue; }
    one(a[k], v, p, s, skip, out);
  }
  for (const k in a) if (b[k] === undefined && a[k] !== undefined && !own(b, k)) { const p = [...path, k], s = dot(p); if ((!path.length && MINE.has(k)) || SKIP.has(s) || skip?.(s)) continue; if (GONE.test(s) && Number.isInteger(a[k])) out.push(['+', p, -a[k]]); else out.push(['d', p]); }
  return out;
}
function one(x, y, p, s, skip, out) {
  x = norm(x); if (x === y) return; const tx = typeof x, ty = typeof y;
  if (tx === 'number' && ty === 'number') { if (Number.isInteger(x) && Number.isInteger(y) && COUNT.test(s)) out.push(['+', p, y - x]); else out.push([MAX.has(s) ? 'm' : 's', p, y]); return; }
  if (tx === 'string' && ty === 'string' && x.length === y.length && x.length >= 64) { const c = []; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) { const l = c[c.length - 1]; if (l && l[0] + l[1].length === i) l[1] += y[i]; else c.push([i, y[i]]); } out.push(['c', p, c]); return; }
  if (isObj(x) && isObj(y)) { diff(x, y, skip, p, out); return; }
  if (Array.isArray(x) && Array.isArray(y)) { list(x, y, p, skip, out); return; }
  out.push(['s', p, clone(y)]);
}
function list(x, y, p, skip, out) {
  if (same(x, y)) return; const f = keyOf(x, y);
  if (f) {
    const A = new Map(x.map((e) => [e[f], e])), B = new Map(y.map((e) => [e[f], e])), ka = x.filter((e) => B.has(e[f])).map((e) => e[f]), kb = y.filter((e) => A.has(e[f])).map((e) => e[f]); if (ka.some((k, i) => k !== kb[i])) { out.push(['s', p, clone(y)]); return; }
    for (const k of A.keys()) if (!B.has(k)) out.push(['X', p, f, k]); y.forEach((e, i) => { const was = A.get(e[f]); if (!was) out.push(['i', p, i, clone(e), f]); else diff(was, e, skip, [...p, [f, e[f]]], out); }); return;
  }
  if (x.length === y.length && x.every((e, i) => isObj(e) && isObj(y[i]))) { x.forEach((e, i) => diff(e, y[i], skip, [...p, i], out)); return; }
  if (x.length > 160 || y.length > 160) { out.push(['s', p, clone(y)]); return; }
  const n = x.length, m = y.length, X = x.map((e) => JSON.stringify(e ?? null)), Y = y.map((e) => JSON.stringify(e ?? null)), L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = X[i] === Y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const gone = [], add = []; for (let i = 0, j = 0; i < n || j < m;) { if (i < n && j < m && X[i] === Y[j]) { i++; j++; } else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) gone.push(i++); else add.push(j++); }
  // Taking out works by value, so it only gives the right answer when the first equal thing is the one that went.
  const test = [...X]; for (const i of gone) { const q = test.indexOf(X[i]); if (q >= 0) test.splice(q, 1); } for (const j of add) test.splice(j, 0, Y[j]); if (test.length !== m || test.some((e, i) => e !== Y[i])) { out.push(['s', p, clone(y)]); return; }
  for (const i of gone) out.push(['x', p, clone(x[i] ?? null)]); for (const j of add) out.push(['i', p, j, clone(y[j] ?? null)]);
}
const step = (o, q) => { if (o === null || typeof o !== 'object') return undefined; if (Array.isArray(q)) return Array.isArray(o) ? o.find((e) => isObj(e) && e[q[0]] === q[1]) : undefined; if (typeof q === 'number') return Array.isArray(o) ? o[q] : undefined; return typeof q === 'string' && !BAD.has(q) && own(o, q) ? o[q] : undefined; };
function fill(t, v) { for (const k in v) { if (BAD.has(k)) continue; if (t[k] === undefined) t[k] = v[k]; else if (isObj(t[k]) && isObj(v[k])) fill(t[k], v[k]); } }

/** Carry out ops on a document, in place. A change that no longer makes sense is left out, in the same way everywhere. */
export function apply(root, ops) {
  for (const op of ops) {
    if (!Array.isArray(op) || !Array.isArray(op[1]) || !op[1].length) continue; const [t, path] = op; let o = root; for (let i = 0; i < path.length - 1 && o !== undefined; i++) o = step(o, path[i]); if (o === null || typeof o !== 'object') continue;
    let k = path[path.length - 1]; if (Array.isArray(k)) { if (!Array.isArray(o)) continue; k = o.findIndex((e) => isObj(e) && e[k[0]] === k[1]); if (k < 0) continue; } if (BAD.has(k) || (typeof k !== 'string' && typeof k !== 'number') || (Array.isArray(o) && typeof k !== 'number')) continue; const cur = own(o, k) ? o[k] : undefined;
    switch (t) {
      case 's': o[k] = clone(op[2]); break;
      case 'n': if (cur === undefined) o[k] = clone(op[2]); else if (isObj(cur) && isObj(op[2])) fill(cur, clone(op[2])); break;
      case 'd': if (Array.isArray(o)) o.splice(k, 1); else delete o[k]; break;
      case '+': { if (typeof op[2] !== 'number') break; const s = dot(path); let v = (typeof cur === 'number' ? cur : 0) + op[2]; if (FLOOR.test(s)) v = Math.max(0, v); if (v <= 0 && GONE.test(s)) delete o[k]; else o[k] = v; break; }
      case 'm': if (typeof op[2] === 'number') o[k] = typeof cur === 'number' ? Math.max(cur, op[2]) : op[2]; break;
      case 'c': if (typeof cur !== 'string' || !Array.isArray(op[2])) break; { let v = cur; for (const [i, w] of op[2]) if (typeof w === 'string' && i >= 0 && i + w.length <= v.length) v = v.slice(0, i) + w + v.slice(i + w.length); o[k] = v; } break;
      case 'i': if (!Array.isArray(cur)) break; if (op[4] && isObj(op[3]) && cur.some((e) => isObj(e) && e[op[4]] === op[3][op[4]])) break; cur.splice(Math.min(cur.length, Math.max(0, op[2] | 0)), 0, clone(op[3])); break;
      case 'x': if (!Array.isArray(cur)) break; { const i = cur.findIndex((e) => same(e, op[2])); if (i >= 0) cur.splice(i, 1); } break;
      case 'X': if (!Array.isArray(cur)) break; { const i = cur.findIndex((e) => isObj(e) && e[op[2]] === op[3]); if (i >= 0) cur.splice(i, 1); } break;
    }
  }
  return root;
}
/** The part of a game's state that both players share. */
export function shared(state) { const o = {}; for (const k in state) if (!MINE.has(k)) o[k] = state[k]; return clone(o); }
/** The path of an op as text, for deciding which parts of the picture to refresh. */
export const where = (op) => dot(op[1]);
