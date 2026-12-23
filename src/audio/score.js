// Reads the written tunes in themes.js and arranges them: melody, chords, picking, bass, brushes → a list of notes.
// Melody bars:  "5e 6e 1'q 3'q" = scale step, then ' or , for an octave up or down, then length: w h q e s (4 2 1 ½ ¼ beats), t a third,
//               . dots it, letters add up (he = 2½), - is a rest, # and b bend a step. Bars are split by |.
// Chord bars:   "I | vi7 | IV:3 V:1"  big = major, small = minor, plus 7 M7 6 9 sus4 sus2 7sus4 o and /3 /5 for the bass. :beats is optional.
// Patterns:     one bar cut into equal steps. b = chord's bass, f = its fifth below, 1 2 3 4 5 = chord notes from low to high, together = 24, . = nothing.
import { rng, hashStr } from '../core/util.js';
export const KIT = { kick: 0, brush: 1, swish: 2, shaker: 3, block: 4, tri: 5, tamb: 6, bells: 7, clap: 8, tom: 9 };
const MODES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], mixolydian: [0, 2, 4, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11] };
const LEN = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25, t: 1 / 3 }, ROM = { i: 0, ii: 1, iii: 2, iv: 3, v: 4, vi: 5, vii: 6 };
const HELD = new Set(['flute', 'fiddle', 'squeeze', 'pad', 'choir']);
const FAR = { guitar: 84, piano: 88, glock: 99, musicbox: 97, marimba: 90, xylophone: 90, flute: 93, fiddle: 90, squeeze: 88 };
const bars = (s) => s.split('|').map((b) => b.trim().split(/\s+/).filter(Boolean));

export function parseNote(tok, th) {
  const m = /^([#b]?)([1-7]|-)([',]*)([whqest.]+)$/.exec(tok); if (!m) throw new Error('note ' + tok);
  let d = 0, last = 0; for (const c of m[4]) { if (c === '.') { d += last / 2; last /= 2; } else { last = LEN[c]; d += last; } }
  if (m[2] === '-') return { m: null, d }; let n = th.key + MODES[th.mode || 'major'][m[2] - 1] + (m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0); for (const c of m[3]) n += c === "'" ? 12 : -12; return { m: n, d };
}
export function parseChord(tok, th) {
  const m = /^([#b]?)(vii|vi|v|iv|iii|ii|i|VII|VI|V|IV|III|II|I)(o|M7|7sus4|sus4|sus2|7|6|9)?(?:\/([357]))?(?::([\d.]+))?$/.exec(tok); if (!m) throw new Error('chord ' + tok);
  const big = m[2] === m[2].toUpperCase(), root = th.key + MODES.major[ROM[m[2].toLowerCase()]] + (m[1] === '#' ? 1 : m[1] === 'b' ? -1 : 0), x = m[3] || ''; let t = big ? [0, 4, 7] : [0, 3, 7];
  if (x === 'o') t = [0, 3, 6]; if (x.includes('sus4')) t = [0, 5, 7]; if (x === 'sus2') t = [0, 2, 7]; if (x === 'M7') t.push(11); if (x.startsWith('7')) t.push(10); if (x === '6') t.push(9); if (x === '9') t.push(14);
  const bass = root + (m[4] === '3' ? t[1] : m[4] === '5' ? t[2] : m[4] === '7' ? t[3] ?? 10 : 0); return { pcs: t.map((s) => (root + s) % 12), bass: bass % 12, d: m[5] ? +m[5] : 0, name: tok };
}
/** The chord's notes in a comfortable place, moving as little as possible from the last chord. */
function voicing(c, lo, prev) {
  const pcs = [...new Set(c.pcs)].slice(0, 4); let best = null, score = 1e9;
  for (let inv = 0; inv < pcs.length; inv++) { const v = []; let n = lo + ((pcs[inv] - lo) % 12 + 12) % 12; v.push(n); for (let k = 1; k < pcs.length; k++) { const p = pcs[(inv + k) % pcs.length]; n += ((p - n) % 12 + 12) % 12 || 12; v.push(n); } const s = prev ? v.reduce((a, q) => a + Math.min(...prev.map((r) => Math.abs(r - q))), 0) + Math.abs(v[0] - prev[0]) * 0.5 : v[0] - lo; if (s < score) { score = s; best = v; } }
  return best;
}
const near = (pc, lo) => lo + ((pc - lo) % 12 + 12) % 12;

/** One section written out: {chords:[{t,d,…}], notes:[{t,d,m}], bars} in beats. Used by the arranger and by the tests. */
export function section(th, id, alt) {
  let src = th[id]; const patch = {}; while (!Array.isArray(src)) { for (const k in src) if (k !== 'of' && !(k in patch)) patch[k] = src[k]; src = th[src.of]; }
  const C = bars(src[0]), M = bars(src[1]); for (const k in patch) { if (Array.isArray(patch[k])) { C[k - 1] = patch[k][0].split(/\s+/); M[k - 1] = patch[k][1].split(/\s+/); } else M[k - 1] = patch[k].split(/\s+/); }
  if (alt) for (const k in alt) if (!(k in patch)) M[k - 1] = alt[k].split(/\s+/);
  const B = th.beats, chords = [], notes = [];
  if (C.length !== M.length) throw new Error(`${id}: ${C.length} chord bars, ${M.length} melody bars`);
  C.forEach((b, i) => { const cs = b.map((q) => parseChord(q, th)); let t = i * B; for (const c of cs) { c.d ||= B / cs.length; c.t = t; t += c.d; chords.push(c); } if (Math.abs(t - (i + 1) * B) > 1e-6) throw new Error(`${id} bar ${i + 1}: chords ${t - i * B}`); });
  M.forEach((b, i) => { let t = i * B; for (const q of b) { const n = parseNote(q, th); if (n.m !== null) notes.push({ t, d: n.d, m: n.m, bar: i, tok: q }); t += n.d; } if (Math.abs(t - (i + 1) * B) > 1e-6) throw new Error(`${id} bar ${i + 1}: melody ${t - i * B}`); });
  return { chords, notes, bars: C.length };
}

/** Arrange a theme. n = how many times it has been played: leads, ornaments and small turns differ each time. → {events:[{t,d,i,m,v,p}], dur} in seconds */
export function arrange(id, th, n = 0) {
  const r = rng(hashStr(id) + n * 7919), spb = 60 / th.bpm, B = th.beats, ev = [], cast = th.cast[n % th.cast.length], sw = th.swing || 0; let bar = 0, prevPick = null, prevPad = null;
  const time = (b) => { const w = Math.floor(b + 1e-6), f = b - w; return (w + (sw && f > 0.4 && f < 0.6 ? 0.5 + sw : f)) * spb; };
  const put = (i, b, d, m, v, p = 0, slop = 0.006) => { const t = Math.max(0, time(b) + (r() + r() - 1) * slop); ev.push({ t, d: d * spb, i, m, v: Math.min(1, v * r.range(0.93, 1.05)), p }); };
  const inRange = (i, m) => { while (m > (FAR[i] || 99)) m -= 12; return m; };
  const seen = {};
  for (const step of th.form) {
    const [sid, ...lay] = step.split(' '), has = (k) => lay.includes(k), at = bar * B, first = !seen[sid]; seen[sid] = (seen[sid] || 0) + 1; let S;
    if (sid === 'in' || sid === 'end') { const C = bars(th[sid] || (sid === 'in' ? 'I | I' : 'I')).map((b) => b.map((q) => parseChord(q, th))); let t = 0; const chords = []; C.forEach((b) => b.forEach((c) => { c.d ||= B / b.length; c.t = t; t += c.d; chords.push(c); })); S = { chords, notes: [], bars: C.length }; }
    else { const base = th[sid].of || sid, alts = th.alt?.[base], use = {}; if (alts && (n > 0 || !first || sid !== base)) for (const k in alts) if (r.chance(0.55)) use[k] = r.pick([].concat(alts[k])); S = section(th, sid, use); }
    const chordAt = (t) => { let c = S.chords[0]; for (const q of S.chords) if (q.t <= t + 1e-6) c = q; return c; }, end = sid === 'end', swell = (t) => 0.92 + 0.12 * Math.sin(Math.PI * Math.min(1, t / (S.bars * B)));
    // the tune
    if (S.notes.length) {
      const [lead, mate] = has('swap') ? [cast[1] || cast[0], cast[0]] : cast, oct = (i) => (th.oct?.[i] || 0), v0 = { flute: 0.72, fiddle: 0.62, squeeze: 0.62, piano: 0.86, guitar: 0.92, glock: 0.62, musicbox: 0.74, marimba: 0.84, choir: 0.6, xylophone: 0.8 };
      S.notes.forEach((q, k) => {
        const next = S.notes[k + 1], strong = q.t % B < 1e-6 ? 1 : q.t % 1 < 1e-6 ? 0.92 : 0.84, hi = 1 + (q.m - th.key - 9) * 0.008, v = strong * hi * swell(q.t), m = inRange(lead, q.m + oct(lead)), gap = next ? next.t - q.t : q.d, held = HELD.has(lead), d = held ? Math.min(q.d, gap) * 0.97 : Math.max(q.d * 1.35, 0.6 / spb);
        if ((held || lead === 'piano') && q.d >= 1 && (!first || n > 0) && r.chance(th.grace ?? 0.16)) { const up = [2, 1, 2, 1, 2, 2, 1][Math.floor(r() * 7)], g = MODES[th.mode || 'major'].includes(((m + up - th.key) % 12 + 12) % 12) ? up : 3 - up; put(lead, at + q.t - 0.09 / spb, 0.09 / spb, m + g, v0[lead] * v * 0.6, 0.06, 0); }
        put(lead, at + q.t, d, m, v0[lead] * v, 0.06, held ? 0.008 : 0.005);
        if (has('double') && mate) put(mate, at + q.t, HELD.has(mate) ? d : d * 1.2, inRange(mate, q.m + oct(mate)), v0[mate] * v * 0.5, -0.3, 0.008);
        if (has('harm') && q.d >= 0.5) { const c = chordAt(q.t); let h = null; for (let s = 3; s <= 9; s++) if (c.pcs.includes(((q.m - s) % 12 + 12) % 12)) { h = q.m - s; break; } if (h) { const w = mate || lead; put(w, at + q.t, HELD.has(w) ? Math.min(q.d, gap) * 0.97 : q.d * 1.3, inRange(w, h + oct(w)), v0[w] * v * 0.48, -0.32, 0.01); } }
      });
      // glints of glockenspiel where the tune rests
      if (has('glint')) for (const q of S.notes) if (q.d >= 2 - 1e-6 && r.chance(0.8)) { const c = chordAt(q.t + 1), g = th.glint || 'glock', base = 84, seq = r.pick([[0, 1, 2], [2, 1, 0], [0, 2, 1]]).map((k) => near(c.pcs[k % c.pcs.length], base + (k > 1 ? 5 : 0))); seq.slice(0, q.d >= 3 ? 3 : 2).forEach((m, k) => put(g, at + q.t + 1 + k * 0.5, 1, m, 0.3 - k * 0.04, 0.38)); }
    }
    // strings or choir under everything
    if (has('pad') || has('choir')) { const inst = has('choir') ? 'choir' : 'pad'; S.chords.forEach((c) => { const v = voicing({ pcs: c.pcs.slice(0, 4) }, th.padLo || 55, prevPad); prevPad = v; v.forEach((m, k) => put(inst, at + c.t, c.d + (end ? B * 0.6 : 0.15), m, (th.padV || 0.24) * swell(c.t), (k % 2 ? 0.45 : -0.45) * (k > 1 ? 0.6 : 1), 0.004)); }); }
    for (let b = 0; b < S.bars; b++) {
      const last = end && b === S.bars - 1, pats = th.pick && has('pick') ? [th.pick] : [], play = (P, inst, lo, vel, pan) => {
        const list = [].concat(P.pat), steps = (!first || n % 2) && list[1] && (b + n) % 2 ? list[1].split(' ') : list[0].split(' '), dt = B / steps.length; let pc = null;
        steps.forEach((s, k) => {
          const bt = b * B + k * dt, c = chordAt(bt), fresh = c !== pc; pc = c; if (last && k > 0) return; if (s === '.' && !(last && k === 0)) return; const v = voicing(c, lo, prevPick), acc = k === 0 ? 1.1 : bt % 1 < 1e-6 ? 1 : 0.86, low = near(c.bass, P.low || 40), toks = last ? ['b', '1', '2', '3'] : [...s]; prevPick = v; let j = 0;
          for (const x of toks) { let m; if (x === 'b' || (x === 'f' && fresh)) m = low; else if (x === 'f') { m = low + 7; const f = c.pcs[2]; m = near(f, low - 5); if (m < 36) m += 12; } else { const q = +x - 1; m = v[q % v.length] + 12 * Math.floor(q / v.length); } put(inst, at + bt + j * (last ? 0.12 : toks.length > 2 ? 0.02 / spb : 0), P.len ? P.len : dt * (inst === 'guitar' ? 2.6 : 1.6) * (last ? 4 : 1), m, vel * acc * (x === 'b' ? 1.05 : 0.95), pan, 0.005); j++; }
        });
      };
      for (const P of pats) play(P, P.inst || 'guitar', P.lo || 55, P.v || 0.5, P.pan ?? -0.24);
      if (th.comp && has('comp')) play(th.comp, th.comp.inst || 'piano', th.comp.lo || 57, th.comp.v || 0.36, th.comp.pan ?? 0.26);
      if (th.bass && has('bass')) { const st = th.bass.split(' '), dt = B / st.length; let pc = null; st.forEach((s, k) => { const bt = b * B + k * dt, c = chordAt(bt), fresh = c !== pc; pc = c; if (last && k) return; if (s === '.' && !fresh) return; const root = near(c.bass, 31), m = fresh || s === 'b' ? root : s === 'f' ? near(c.pcs[2], root > 38 ? 31 : root) : s === 't' ? near(c.pcs[1], 31) : near(chordAt((b + 1) * B).bass, 31) - 1; let hold = 1; while (k + hold < st.length && st[k + hold] === '.') hold++; put('bass', at + bt, hold * dt * 0.92, m, (k === 0 ? 0.62 : 0.52) * (th.bassV || 1), 0, 0.004); }); }
      if (th.kit && has('kit') && !last) for (const k in th.kit) { const s = th.kit[k], dt = B / s.length; [...s].forEach((c, j) => { if (c !== '.') put('kit', at + b * B + j * dt, 0.5, KIT[k], { x: 0.6, o: 0.36, X: 0.85 }[c] * (th.kitV || 1), k === 'shaker' ? 0.3 : k === 'tri' ? 0.4 : k === 'brush' ? 0.12 : 0, 0.004); }); }
    }
    bar += S.bars;
  }
  const total = bar * B * spb, t0 = total - B * spb * 2; for (const e of ev) if (e.t > t0) { const x = (e.t - t0) / spb; e.t += x * x * 0.018 * spb; } // ease off into the last chord
  ev.sort((a, b) => a.t - b.t); return { events: ev, dur: Math.max(...ev.map((e) => e.t + Math.min(e.d, 3))) + 0.4 };
}
