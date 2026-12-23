// The sound workshop: every instrument note, effect, syllable and stretch of weather is calculated here as plain samples.
// makeLab() must stay ONE self-contained function with no imports: audio.js turns it into text and runs it in a worker,
// so that working out a sound never makes a frame late. It also runs in the page (fallback) and in Node (tests).
//   lab.render('sfx', 'tap', 0)       effect, variant 0..
//   lab.render('inst', 'guitar', 64)  one instrument note by MIDI number
//   lab.render('say', 'bear', 3)      one babble syllable
//   lab.render('loop', 'rain', 0)     seamless loop
// → { d: Float32Array, sr, loop }
export function makeLab() {
  const TAU = Math.PI * 2, SR = 32000, LO = 24000;
  let seed = 1;
  const R = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * R(), pick = (l) => l[Math.floor(R() * l.length)], cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12), db = (d) => Math.pow(10, d / 20);
  const mk = (s, sr = SR) => new Float32Array(Math.ceil(s * sr));

  // ------------------------------------------------------------ building blocks
  /** Filter: lp hp bp pk ls hs. Returns x → y with .set(f, q). */
  const bq = (type, f, q = 0.707, g = 0, sr = SR) => {
    let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    const F = (x) => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
    F.set = (fr, Q = q) => {
      const w = TAU * cl(fr, 10, sr * 0.47) / sr, c = Math.cos(w), s = Math.sin(w), al = s / (2 * Q), A = Math.pow(10, g / 40); let a0;
      if (type === 'lp') { b1 = 1 - c; b0 = b2 = b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
      else if (type === 'hp') { b1 = -(1 + c); b0 = b2 = -b1 / 2; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
      else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; }
      else if (type === 'pk') { b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; }
      else { const k = 2 * Math.sqrt(A) * al, S = type === 'hs' ? 1 : -1; b0 = A * (A + 1 + S * (A - 1) * c + k); b1 = -2 * S * A * (A - 1 + S * (A + 1) * c); b2 = A * (A + 1 + S * (A - 1) * c - k); a0 = A + 1 - S * (A - 1) * c + k; a1 = 2 * S * (A - 1 - S * (A + 1) * c); a2 = A + 1 - S * (A - 1) * c - k; }
      b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
    };
    F.set(f, q); return F;
  };
  /** Follows points [[time, value], …]; geo glides by ratio, right for pitch. A plain number stays put. */
  const line = (p, geo) => {
    if (typeof p === 'number') return () => p; let i = 0;
    return (t) => { while (i < p.length - 2 && t >= p[i + 1][0]) i++; const a = p[i], b = p[i + 1] || a; if (t <= a[0]) return a[1]; if (t >= b[0]) return b[1]; const k = (t - a[0]) / (b[0] - a[0]); return geo ? a[1] * Math.pow(b[1] / a[1], k) : a[1] + (b[1] - a[1]) * k; };
  };
  /** A struck partial: a sine that dies away. d = seconds to fall by 60 dB. */
  const mode = (o, t0, f, a, d, sr = SR, att = 0.0015) => {
    if (f > sr * 0.45) return; const i0 = Math.max(0, Math.round(t0 * sr)), n = Math.min(o.length - i0, Math.ceil(d * 1.1 * sr)), k = Math.exp(-6.9 / (d * sr)), w = TAU * f / sr, c = 2 * Math.cos(w), at = Math.max(1, att * sr);
    let s1 = 0, s0 = Math.sin(w), e = a; for (let i = 0; i < n; i++) { o[i0 + i] += s1 * e * (i < at ? i / at : 1); e *= k; const s2 = c * s0 - s1; s1 = s0; s0 = s2; }
  };
  const modal = (o, t0, list, a = 1, sr = SR, att) => { for (const [f, g, d] of list) mode(o, t0, f, g * a, d, sr, att); };
  /** An oscillator with drawn pitch and loudness (times 0..1 of dur). h = strengths of its harmonics. */
  const tone = (o, t0, dur, f, a, { h = [1], vib = 0, vibHz = 5.5, vibIn = 0.2, am = 0, amHz = 8, sr = SR } = {}) => {
    const F = line(f, true), A = line(a), i0 = Math.round(t0 * sr), n = Math.min(o.length - i0, Math.ceil(dur * sr)), H = h.length; let ph = 0, hzNow = F(0);
    for (let i = 0; i < n; i++) { const u = i / (dur * sr), t = i / sr; if (!(i & 7)) hzNow = F(u) * (vib ? 1 + vib * Math.sin(TAU * vibHz * t) * Math.min(1, t / vibIn) : 1); ph += hzNow / sr; if (ph > 1) ph -= 1; let s = 0; for (let k = 0; k < H; k++) s += h[k] * Math.sin(TAU * ph * (k + 1)); if (i0 + i >= 0) o[i0 + i] += s * A(u) * (am ? 1 - am * (0.5 + 0.5 * Math.sin(TAU * amHz * t)) : 1); }
  };
  /** Shaped noise: f = drawn band centre, q = width. type bp | lp | hp. */
  const hiss = (o, t0, dur, f, a, { q = 1, type = 'bp', sr = SR, two = false } = {}) => {
    const F = line(f, true), A = line(a), i0 = Math.round(t0 * sr), n = Math.min(o.length - i0, Math.ceil(dur * sr)), b = bq(type, F(0), q, 0, sr), c = two && bq(type, F(0), q, 0, sr);
    for (let i = 0; i < n; i++) { const u = i / (dur * sr); if (!(i & 31)) { b.set(F(u)); c && c.set(F(u)); } let x = b(R() * 2 - 1); if (c) x = c(x); if (i0 + i >= 0) o[i0 + i] += x * A(u); }
  };
  /** A handful of tiny knocks scattered over time: gravel, crackle, crumbs, leaves. */
  const grains = (o, t0, dur, n, f0, f1, d0, d1, a, sr = SR, bias = 1) => { for (let i = 0; i < n; i++) mode(o, t0 + Math.pow(R(), bias) * dur, f0 * Math.pow(f1 / f0, R()), a * rr(0.3, 1), rr(d0, d1), sr, 0.0006); };
  /** One bubble: a rounded blip that slides upward. */
  const bub = (o, t, f, d, a, up = 1.7, sr = SR) => tone(o, t, d, [[0, f], [1, f * up]], [[0, 0], [0.08, a], [0.4, a * 0.45], [1, 0]], { sr });
  /** An animal or toy throat: buzzy source through three moving mouth shapes. F rows: [time, f1, f2, f3]. */
  const voice = (o, t0, dur, { f, a, F, g = [1, 0.6, 0.25], q = [5, 8, 9], breath = 0.05, am = 0, amHz = 9, vib = 0, vibHz = 6, rough = 0, tilt = 1800, amp = 1, sr = SR }) => {
    const pf = line(f, true), pa = line(a), fs = [1, 2, 3].map((k) => line(F.map((r) => [r[0], r[k]]), true)), bs = fs.map((x, k) => bq('bp', x(0), q[k], 0, sr)), lp = bq('lp', tilt, 0.6, 0, sr), i0 = Math.round(t0 * sr), n = Math.min(o.length - i0, Math.ceil(dur * sr));
    let ph = 0, fr = pf(0), jit = 0;
    for (let i = 0; i < n; i++) {
      const u = i / (dur * sr), t = i / sr; if (!(i & 31)) { jit = jit * 0.8 + (R() - 0.5) * rough; fr = pf(u) * (1 + vib * Math.sin(TAU * vibHz * t) + jit); for (let k = 0; k < 3; k++) bs[k].set(fs[k](u), q[k]); }
      const dp = fr / sr; ph += dp; if (ph >= 1) ph -= 1; let s = 1 - 2 * ph; if (ph < dp) { const x = ph / dp; s += x + x - x * x - 1; } else if (ph > 1 - dp) { const x = (ph - 1) / dp; s += x * x + x + x + 1; }
      s = lp(s) + (R() * 2 - 1) * breath; const e = pa(u) * amp * (am ? 1 - am * (0.5 + 0.5 * Math.sin(TAU * amHz * t)) : 1);
      if (i0 + i >= 0) o[i0 + i] += (bs[0](s) * g[0] + bs[1](s) * g[1] + bs[2](s) * g[2] + s * 0.05) * e * 2.2;
    }
  };
  /** Karplus-Strong plucked string, tuned exactly, on a small wooden body. */
  const string = (f, dur, { sr = LO, soft = 0.5, t60 = 3, pos = 0.2, warm = 2600 } = {}) => {
    const n = Math.ceil(dur * sr), o = new Float32Array(n), w = TAU * f / sr, s = soft; const mag = Math.sqrt((1 - s) * (1 - s) + s * s + 2 * s * (1 - s) * Math.cos(w)), pd = Math.atan2(s * Math.sin(w), 1 - s + s * Math.cos(w)) / w, P = sr / f - pd, N = Math.floor(P - 0.3), fr = P - N, ap = (1 - fr) / (1 + fr), g = Math.min(0.9996, Math.pow(10, (-3 * P) / sr / t60) / mag);
    const L = new Float32Array(N), lp = bq('lp', warm, 0.6, 0, sr); let m = 0; for (let k = 0; k < 40; k++) lp(R() * 2 - 1); for (let i = 0; i < N; i++) { L[i] = lp(R() * 2 - 1); m += L[i]; } m /= N; const c = L.slice(), off = Math.max(1, Math.round(N * pos)); for (let i = 0; i < N; i++) L[i] = c[i] - m - (c[(i + off) % N] - m) * 0.9;
    let i = 0, x1 = 0, ax = 0, ay = 0; const res = [bq('pk', 118, 2.5, 5, sr), bq('pk', 235, 3, 4, sr), bq('pk', 420, 2.5, 2.5, sr), bq('hs', 3200, 0.7, -5, sr)];
    for (let k = 0; k < n; k++) { const x = L[i], l = (1 - s) * x + s * x1; x1 = x; const y = ap * l + ax - ap * ay; ax = l; ay = y; L[i] = y * g; i = i + 1 === N ? 0 : i + 1; let v = x; for (const r of res) v = r(v); o[k] = v; }
    return o;
  };
  /** Loudness of the loudest 60 ms, roughly as an ear (and a small tablet speaker) hears it. */
  const loud = (o, sr) => { const h = bq('hp', 150, 0.6, 0, sr), s = bq('hs', 1600, 0.7, 4, sr), W = Math.round(sr * 0.06), n = o.length; let best = 0, sum = 0; const q = new Float32Array(W); for (let i = 0; i < n; i++) { let x = s(h(o[i])); x *= x; const j = i % W; sum += x - q[j]; q[j] = x; if (sum > best) best = sum; } return Math.sqrt(best / Math.min(W, n)) || 1e-9; };
  /** Finish: no rumble or DC, no glassy top, even loudness (lvl in dB round a common level), clean ends. */
  const fin = (o, lvl = 0, { lp = 8500, hp = 70, sr = SR, cap = 0.72, tail = 0.02 } = {}) => {
    const a = bq('hp', hp, 0.7, 0, sr), b = bq('lp', lp, 0.7, 0, sr), n = o.length; for (let i = 0; i < n; i++) o[i] = b(a(o[i])); const g0 = db(-17 + lvl) / loud(o, sr); let pk = 0; for (let i = 0; i < n; i++) pk = Math.max(pk, Math.abs(o[i])); const g = Math.min(g0, cap / (pk || 1)), T = Math.min(n, Math.round(tail * sr)); for (let i = 0; i < n; i++) o[i] *= g; for (let i = 0; i < T; i++) o[n - 1 - i] *= i / T; for (let i = 0; i < 24 && i < n; i++) o[i] *= i / 24; return o;
  };
  /** Make a stretch of sound loop without a seam: its last x seconds melt into its first. */
  const seam = (o, x, sr) => { const X = Math.round(x * sr), n = o.length - X, r = o.slice(0, n); for (let i = 0; i < X; i++) { const k = i / X; r[i] = o[i] * Math.sin(k * Math.PI / 2) + o[n + i] * Math.cos(k * Math.PI / 2); } return r; };
  const rms = (o, target) => { let s = 0, m = 0; for (let i = 0; i < o.length; i++) m += o[i]; m /= o.length; for (let i = 0; i < o.length; i++) o[i] -= m; for (let i = 0; i < o.length; i++) s += o[i] * o[i]; const g = target / (Math.sqrt(s / o.length) || 1); let pk = 0; for (let i = 0; i < o.length; i++) { o[i] *= g; pk = Math.max(pk, Math.abs(o[i])); } if (pk > 0.85) for (let i = 0; i < o.length; i++) o[i] = 0.85 * Math.tanh(o[i] / 0.85); return o; };

  // ------------------------------------------------------------ little instruments used inside effects
  const mar = (o, t, m, a = 1, d = 0.45, sr = SR) => { const f = hz(m); modal(o, t, [[f, 1, d], [f * 3.93, 0.16, d * 0.28], [f * 9.6, 0.03, 0.03]], a, sr); };
  const glk = (o, t, m, a = 1, d = 1.1, sr = SR) => { const f = hz(m); modal(o, t, [[f, 1, d], [f * 2.0, 0.12, d * 0.6], [f * 2.756, 0.1, d * 0.3]], a, sr, 0.002); };
  const box = (o, t, m, a = 1, d = 0.9, sr = SR) => { const f = hz(m); modal(o, t, [[f, 1, d], [f * 2, 0.22, d * 0.5], [f * 3.01, 0.07, d * 0.3]], a, sr); };
  const gtr = (o, t, m, a = 1, d = 1.2) => { const s = string(hz(m), d, { sr: SR, soft: 0.5, t60: d * 1.6 }), i0 = Math.round(t * SR); let p = 0; for (let i = 0; i < s.length; i++) p = Math.max(p, Math.abs(s[i])); for (let i = 0; i < s.length && i0 + i < o.length; i++) o[i0 + i] += s[i] / p * a * Math.min(1, (s.length - i) / 2000); };
  const wood = (o, t, f, a = 1, d = 0.09) => modal(o, t, [[f, 1, d], [f * 2.42, 0.55, d * 0.6], [f * 4.6, 0.22, d * 0.35]], a, SR, 0.0008);
  const thud = (o, t, f, a = 1, d = 0.14) => tone(o, t, d, [[0, f * 1.8], [0.25, f], [1, f * 0.85]], [[0, 0], [0.04, a], [0.3, a * 0.5], [1, 0]], { h: [1, 0.35, 0.12] });
  const click = (o, t, f, a = 1, d = 0.012) => { modal(o, t, [[f, 1, d], [f * 1.7, 0.5, d * 0.7]], a, SR, 0.0004); };
  const rustle = (o, t, dur, f, a, n = 14) => { hiss(o, t, dur, [[0, f * 0.8], [0.4, f * 1.25], [1, f * 0.7]], [[0, 0], [0.2, a], [0.45, a * 0.5], [0.6, a * 0.8], [1, 0]], { q: 0.9 }); grains(o, t, dur * 0.9, n, f * 0.7, f * 2, 0.004, 0.012, a * 0.5); };

  // ------------------------------------------------------------ effects. Each returns [samples, level in dB, finish options]
  const S = {
    // buttons and paper
    tap: () => { const o = mk(0.09); wood(o, 0, rr(600, 680), 1, 0.05); thud(o, 0, 260, 0.16, 0.05); return [o, -7]; },
    open: () => { const o = mk(0.42); rustle(o, 0, 0.16, 1500, 0.35, 8); mar(o, 0.03, 72, 0.7, 0.3); mar(o, 0.1, 79, 0.75, 0.32); return [o, -5]; },
    close: () => { const o = mk(0.38); rustle(o, 0, 0.13, 1200, 0.3, 6); mar(o, 0.02, 76, 0.65, 0.26); mar(o, 0.09, 69, 0.7, 0.28); return [o, -7]; },
    page: () => { const o = mk(0.3); hiss(o, 0, 0.26, [[0, 1100], [0.5, 2600], [1, 1500]], [[0, 0], [0.25, 0.5], [0.5, 0.28], [0.72, 0.6], [1, 0]], { q: 0.8 }); grains(o, 0.02, 0.2, 16, 1400, 4200, 0.003, 0.01, 0.35); return [o, -9, { lp: 6000 }]; },
    pickup: (v) => { const o = mk(0.34); bub(o, 0, 400, 0.08, 0.7, 2.1); mar(o, 0.05, [79, 81, 84][v % 3], 0.8, 0.28); return [o, -5]; },
    pay: () => { const o = mk(0.5); for (let i = 0; i < 3; i++) { const t = i * 0.075, f = rr(1500, 1900) * (1 - i * 0.08); modal(o, t, [[f, 0.6, 0.06], [f * 2.3, 0.25, 0.03], [f * 0.42, 0.5, 0.05]]); } mar(o, 0.24, 67, 0.8, 0.26); return [o, -5]; },
    coins: () => { const o = mk(0.72); for (let i = 0; i < 6; i++) { const t = i * 0.055 + rr(0, 0.02), f = rr(1500, 2300); modal(o, t, [[f, 0.5, 0.07], [f * 2.31, 0.2, 0.035], [f * 0.4, 0.4, 0.05]]); } glk(o, 0.2, 84, 0.5, 0.4); glk(o, 0.3, 88, 0.55, 0.5); return [o, -4]; },
    nope: () => { const o = mk(0.42); for (const [t, m] of [[0, 57], [0.15, 53]]) { mar(o, t, m, 1, 0.24); thud(o, t, hz(m), 0.3, 0.12); } return [o, -6, { lp: 2600 }]; },
    fanfare: () => { const o = mk(2.3); [[0, 67], [0.13, 72], [0.26, 74], [0.39, 76]].forEach(([t, m]) => { gtr(o, t, m, 0.6, 1.1); glk(o, t, m + 12, 0.28, 0.6); }); for (const m of [48, 55, 60, 64, 67, 72]) gtr(o, 0.62 + (m - 48) * 0.004, m, 0.5, 1.6); glk(o, 0.62, 84, 0.3, 1.4); glk(o, 0.74, 88, 0.26, 1.3); glk(o, 0.86, 91, 0.24, 1.2); for (const m of [60, 64, 67, 72]) tone(o, 0.6, 1.5, hz(m), [[0, 0], [0.12, 0.1], [0.5, 0.07], [1, 0]], { h: [1, 0.4, 0.2, 0.08], vib: 0.004 }); return [o, 0]; },
    sparkle: (v) => { const o = mk(1.2), a = [79, 81, 84, 86, 88, 91, 93]; for (let i = 0; i < 7; i++) glk(o, i * 0.06 + rr(0, 0.012), a[i] + (v % 2 ? 0 : -5), 0.5 - i * 0.04, 0.75); return [o, -7, { lp: 7000 }]; },
    pop: (v) => { const o = mk(0.12); bub(o, 0, 330 + v * 60, 0.07, 1, 2.6); click(o, 0.045, 1500, 0.25, 0.01); return [o, -6]; },
    tick: () => { const o = mk(0.06); wood(o, 0, 1050, 0.7, 0.028); return [o, -15]; },
    ribbon: () => { const o = mk(0.8); hiss(o, 0, 0.28, [[0, 1400], [0.6, 3300], [1, 2200]], [[0, 0], [0.5, 0.35], [1, 0]], { q: 1.1 }); glk(o, 0.12, 76, 0.5, 0.6); glk(o, 0.22, 80, 0.5, 0.6); glk(o, 0.32, 83, 0.45, 0.6); return [o, -6, { lp: 6500 }]; },
    letter: () => { const o = mk(0.75); hiss(o, 0, 0.2, [[0, 900], [1, 2400]], [[0, 0], [0.4, 0.45], [0.7, 0.2], [1, 0]], { q: 0.9 }); grains(o, 0.02, 0.16, 8, 1200, 3400, 0.004, 0.01, 0.3); thud(o, 0.2, 170, 0.35, 0.07); box(o, 0.24, 79, 0.55, 0.5); box(o, 0.34, 84, 0.5, 0.5); return [o, -5]; },
    camera: () => { const o = mk(0.3); click(o, 0, 1700, 0.8, 0.02); wood(o, 0.004, 700, 0.6, 0.03); hiss(o, 0.03, 0.12, 1700, [[0, 0.12], [1, 0]], { q: 2 }); click(o, 0.13, 1300, 0.7, 0.02); wood(o, 0.134, 560, 0.6, 0.035); return [o, -6]; },
    whoosh: () => { const o = mk(0.42); hiss(o, 0, 0.4, [[0, 350], [0.45, 1300], [1, 420]], [[0, 0], [0.4, 0.8], [1, 0]], { q: 1.1, two: true }); return [o, -8, { lp: 4500 }]; },
    // footsteps
    step_grass: (v) => { const o = mk(0.17); hiss(o, 0, 0.13, [[0, 1300 + v * 130], [0.5, 2300], [1, 1500]], [[0, 0], [0.12, 0.55], [0.35, 0.18], [0.55, 0.34], [1, 0]], { q: 0.8 }); grains(o, 0, 0.1, 7, 1500, 3600, 0.003, 0.008, 0.25); thud(o, 0, 105 + v * 6, 0.5, 0.07); return [o, -14, { lp: 5000 }]; },
    step_path: (v) => { const o = mk(0.15); thud(o, 0, 135 + v * 9, 0.7, 0.06); grains(o, 0.002, 0.08, 16, 900, 3800, 0.003, 0.012, 0.35, SR, 1.5); return [o, -13, { lp: 5500 }]; },
    step_wood: (v) => { const o = mk(0.17); const f = 232 + v * 15; modal(o, 0, [[f, 0.8, 0.1], [f * 1.73, 0.7, 0.07], [f * 3.1, 0.4, 0.04], [f * 5.2, 0.12, 0.02]]); return [o, -12, { lp: 3000 }]; },
    step_snow: (v) => { const o = mk(0.24); hiss(o, 0, 0.19, [[0, 700], [0.4, 1250 + v * 80], [1, 900]], [[0, 0], [0.15, 0.4], [0.4, 0.55], [1, 0]], { q: 1.4 }); grains(o, 0.01, 0.15, 26, 700, 2300, 0.004, 0.013, 0.3); thud(o, 0, 110, 0.35, 0.09); return [o, -12, { lp: 4200 }]; },
    step_sand: (v) => { const o = mk(0.22); hiss(o, 0, 0.19, [[0, 1900], [0.35, 2700 + v * 90], [1, 1600]], [[0, 0], [0.2, 0.5], [0.5, 0.25], [1, 0]], { q: 0.7 }); thud(o, 0, 95, 0.35, 0.08); return [o, -15, { lp: 5000 }]; },
    // tools and farm work
    hoe: (v) => { const o = mk(0.34); thud(o, 0, 118 + v * 9, 0.6, 0.12); hiss(o, 0.005, 0.2, [[0, 1500], [0.3, 800], [1, 500]], [[0, 0.8], [0.3, 0.5], [1, 0]], { q: 0.8 }); grains(o, 0.03, 0.24, 18, 500, 2200, 0.005, 0.016, 0.3, SR, 1.4); return [o, -4, { lp: 4500 }]; },
    water: () => { const o = mk(1.05); hiss(o, 0, 0.95, [[0, 2100], [0.5, 2700], [1, 2000]], [[0, 0], [0.15, 0.2], [0.75, 0.16], [1, 0]], { q: 0.6 }); for (let i = 0; i < 34; i++) bub(o, rr(0.02, 0.9), rr(700, 1900), rr(0.02, 0.05), rr(0.1, 0.32), 1.5); return [o, -8, { lp: 6000 }]; },
    plant: () => { const o = mk(0.5); thud(o, 0, 150, 0.8, 0.08); hiss(o, 0, 0.08, 900, [[0, 0.4], [1, 0]], { q: 1 }); thud(o, 0.12, 170, 0.7, 0.08); hiss(o, 0.12, 0.08, 1000, [[0, 0.35], [1, 0]], { q: 1 }); mar(o, 0.2, 76, 0.5, 0.28); return [o, -6, { lp: 4500 }]; },
    harvest: (v) => { const o = mk(0.5); rustle(o, 0, 0.15, 1700, 0.45, 10); bub(o, 0.12, 260, 0.07, 1, 2.8); mar(o, 0.17, [72, 74, 76][v % 3], 0.55, 0.3); mar(o, 0.24, [79, 81, 84][v % 3], 0.5, 0.26); return [o, -4]; },
    sickle: (v) => { const o = mk(0.34); hiss(o, 0, 0.24, [[0, 1200], [0.45, 3300 + v * 150], [1, 1800]], [[0, 0], [0.4, 0.55], [1, 0]], { q: 1.6 }); grains(o, 0.1, 0.16, 18, 1500, 4500, 0.003, 0.01, 0.4); return [o, -6, { lp: 6000 }]; },
    axe: (v) => { const o = mk(0.32); wood(o, 0, 205 + v * 14, 1, 0.13); wood(o, 0.002, 530, 0.5, 0.05); hiss(o, 0, 0.03, 1900, [[0, 0.7], [1, 0]], { q: 0.8 }); thud(o, 0, 125, 0.35, 0.1); grains(o, 0.05, 0.2, 7, 900, 2600, 0.006, 0.015, 0.22); return [o, -2, { lp: 5000 }]; },
    hammer: (v) => { const o = mk(0.18); wood(o, 0, 350 + v * 22, 1, 0.08); modal(o, 0, [[1240, 0.3, 0.05], [2050, 0.12, 0.03]]); thud(o, 0, 165, 0.22, 0.06); return [o, -4, { lp: 5500 }]; },
    treefall: () => { const o = mk(2.5); for (let i = 0; i < 22; i++) wood(o, 0.05 + Math.pow(i / 22, 0.7) * 0.85 + rr(0, 0.02), rr(260, 420), 0.12 + i * 0.012, 0.05); hiss(o, 0.5, 1, [[0, 500], [0.8, 1500], [1, 900]], [[0, 0], [0.8, 0.45], [1, 0.1]], { q: 0.8 }); thud(o, 1.42, 62, 1.3, 0.35); thud(o, 1.43, 130, 0.8, 0.18); hiss(o, 1.42, 0.5, [[0, 1200], [1, 500]], [[0, 0.6], [0.3, 0.3], [1, 0]], { q: 0.7 }); grains(o, 1.45, 0.8, 50, 1100, 3800, 0.004, 0.012, 0.25, SR, 1.7); return [o, 0, { lp: 5000 }]; },
    rockbreak: () => { const o = mk(1.05); thud(o, 0, 120, 1, 0.16); modal(o, 0, [[640, 0.8, 0.05], [1130, 0.5, 0.035], [1870, 0.3, 0.02]]); hiss(o, 0, 0.12, [[0, 2200], [1, 800]], [[0, 0.7], [1, 0]], { q: 0.7 }); for (let i = 0; i < 26; i++) { const t = 0.05 + Math.pow(R(), 1.5) * 0.8, f = rr(420, 1500); modal(o, t, [[f, 0.4 * (1 - t), 0.03], [f * 1.9, 0.2 * (1 - t), 0.015]]); } return [o, -2, { lp: 5000 }]; },
    chop: (v) => { const o = mk(0.16); wood(o, 0, 430 + v * 25, 1, 0.055); hiss(o, 0, 0.035, 2200, [[0, 0.6], [1, 0]], { q: 0.9 }); thud(o, 0, 215, 0.2, 0.05); return [o, -7, { lp: 5000 }]; },
    build: () => { const o = mk(1.5); for (const [t, f] of [[0, 340], [0.16, 360], [0.32, 400]]) { wood(o, t, f, 0.8, 0.08); thud(o, t, 150, 0.4, 0.06); } hiss(o, 0.42, 0.3, [[0, 500], [0.4, 1100], [1, 500]], [[0, 0], [0.3, 0.35], [1, 0]], { q: 0.9 }); [72, 76, 79, 84].forEach((m, i) => { mar(o, 0.55 + i * 0.075, m, 0.6, 0.4); glk(o, 0.55 + i * 0.075, m + 12, 0.2, 0.6); }); return [o, -2]; },
    dig: (v) => S.hoe(v),
    snip: (v) => { const o = mk(0.2); for (const t of [0, 0.075]) { modal(o, t, [[2100 + v * 80, 0.4, 0.03], [3300, 0.18, 0.02]]); hiss(o, t, 0.03, 2600, [[0, 0.35], [1, 0]], { q: 1.2 }); } return [o, -9, { lp: 5500 }]; },
    // water
    splash: () => { const o = mk(0.9); hiss(o, 0, 0.55, [[0, 700], [0.15, 2100], [1, 900]], [[0, 0], [0.06, 0.8], [0.3, 0.35], [1, 0]], { q: 0.6 }); thud(o, 0, 120, 0.7, 0.14); for (let i = 0; i < 16; i++) bub(o, 0.1 + Math.pow(R(), 1.4) * 0.65, rr(500, 1500), rr(0.03, 0.06), rr(0.12, 0.35), 1.6); return [o, -4, { lp: 5000 }]; },
    plop: (v) => { const o = mk(0.36); tone(o, 0, 0.13, [[0, 420 + v * 40], [0.3, 260 + v * 25], [1, 820 + v * 60]], [[0, 0], [0.06, 1], [0.5, 0.5], [1, 0]]); hiss(o, 0, 0.09, 1500, [[0, 0.25], [1, 0]], { q: 0.8 }); bub(o, 0.15, 620, 0.05, 0.3); bub(o, 0.21, 830, 0.04, 0.2); return [o, -5, { lp: 5000 }]; },
    pour: () => { const o = mk(1.4); hiss(o, 0, 1.3, [[0, 420], [1, 980]], [[0, 0], [0.08, 0.5], [0.85, 0.42], [1, 0]], { q: 3 }); hiss(o, 0, 1.3, 2200, [[0, 0], [0.1, 0.08], [0.85, 0.06], [1, 0]], { q: 0.7 }); for (let i = 0; i < 26; i++) { const u = R(); bub(o, u * 1.2, (380 + u * 460) * rr(0.85, 1.2), rr(0.03, 0.06), rr(0.15, 0.4), 1.35); } return [o, -8, { lp: 4500 }]; },
    bubble: () => { const o = mk(0.9); for (let i = 0; i < 9; i++) bub(o, rr(0, 0.78), rr(260, 620), rr(0.05, 0.1), rr(0.4, 0.9), 1.6); return [o, -8, { lp: 3500 }]; },
    reel: () => { const o = mk(0.6); for (let i = 0; i < 12; i++) { const t = i * 0.045 + rr(0, 0.004); wood(o, t, 1150, 0.5, 0.02); click(o, t, 1900, 0.2, 0.008); } return [o, -11, { lp: 5000 }]; },
    // kitchen
    sizzle: () => { const o = mk(1.3); hiss(o, 0, 1.25, [[0, 3600], [0.3, 3000], [1, 2600]], [[0, 0], [0.06, 0.4], [0.35, 0.22], [1, 0]], { q: 0.6 }); grains(o, 0, 1.15, 70, 1500, 4800, 0.003, 0.01, 0.35); return [o, -10, { lp: 6000 }]; },
    stir: (v) => { const o = mk(0.5); hiss(o, 0, 0.44, [[0, 500], [0.5, 900], [1, 520]], [[0, 0], [0.3, 0.45], [0.7, 0.3], [1, 0]], { q: 1.4 }); const f = 1250 + v * 90; for (const t of [0.09, 0.3]) modal(o, t, [[f, 0.3, 0.09], [f * 2.1, 0.12, 0.05]]); return [o, -10, { lp: 4500 }]; },
    eat: (v) => { const o = mk(0.52); for (const t of [0, 0.17, 0.34]) { hiss(o, t, 0.1, [[0, 1500 + v * 100], [1, 800]], [[0, 0], [0.2, 0.45], [1, 0]], { q: 1.1 }); grains(o, t, 0.07, 8, 900, 2600, 0.004, 0.012, 0.35); thud(o, t, 170, 0.35, 0.05); } return [o, -8, { lp: 4500 }]; },
    sip: () => { const o = mk(0.55); hiss(o, 0, 0.3, [[0, 900], [1, 1900]], [[0, 0], [0.5, 0.3], [0.9, 0.4], [1, 0]], { q: 3.5 }); bub(o, 0.36, 230, 0.1, 0.8, 0.6); return [o, -11, { lp: 4000 }]; },
    // doors
    bell: () => { const o = mk(1.7); for (const [t, a] of [[0, 1], [0.16, 0.5]]) modal(o, t, [[1175, 0.6, 1.3], [1177.5, 0.4, 1.4], [2352, 0.22, 0.8], [3240, 0.12, 0.4], [587, 0.15, 0.5]], a, SR, 0.002); return [o, -6, { lp: 6000 }]; },
    knock: () => { const o = mk(0.62); for (const [t, a] of [[0, 0.8], [0.17, 0.7], [0.34, 1]]) { modal(o, t, [[210, 1, 0.09], [395, 0.7, 0.06], [820, 0.3, 0.03]], a); } return [o, -4, { lp: 3000 }]; },
    door: () => { const o = mk(0.75); click(o, 0, 1300, 0.5, 0.02); wood(o, 0.01, 480, 0.4, 0.04); tone(o, 0.06, 0.34, [[0, 330], [0.5, 410], [1, 360]], [[0, 0], [0.3, 0.05], [0.7, 0.07], [1, 0]], { h: [1, 0.6, 0.4, 0.3, 0.2], am: 0.8, amHz: 37 }); modal(o, 0.46, [[120, 1, 0.14], [235, 0.7, 0.09], [420, 0.4, 0.05]]); return [o, -6, { lp: 3500 }]; },
    gate: () => { const o = mk(0.85); tone(o, 0, 0.4, [[0, 520], [0.6, 700], [1, 610]], [[0, 0], [0.3, 0.05], [0.8, 0.06], [1, 0]], { h: [1, 0.5, 0.3, 0.2], am: 0.85, amHz: 29 }); wood(o, 0.46, 300, 0.9, 0.1); wood(o, 0.56, 340, 0.45, 0.08); click(o, 0.47, 1500, 0.25, 0.02); return [o, -7, { lp: 3800 }]; },
    // bears
    snore: () => { const o = mk(2.2); hiss(o, 0, 0.95, [[0, 330], [0.6, 480], [1, 420]], [[0, 0], [0.4, 0.4], [0.9, 0.55], [1, 0]], { q: 3 }); voice(o, 0.1, 0.85, { f: [[0, 62], [1, 74]], a: [[0, 0], [0.5, 0.35], [1, 0]], F: [[0, 380, 800, 1800], [1, 460, 900, 1900]], rough: 0.05, breath: 0.2 }); hiss(o, 1.12, 0.95, [[0, 620], [1, 380]], [[0, 0], [0.15, 0.35], [1, 0]], { q: 4 }); tone(o, 1.12, 0.8, [[0, 480], [1, 390]], [[0, 0], [0.2, 0.1], [1, 0]]); return [o, -10, { lp: 2600 }]; },
    yawn: () => { const o = mk(1.4); voice(o, 0, 1.3, { f: [[0, 230], [0.25, 330], [0.6, 280], [1, 165]], a: [[0, 0], [0.2, 0.6], [0.6, 0.7], [1, 0]], F: [[0, 420, 1300, 2500], [0.35, 780, 1250, 2500], [0.75, 600, 950, 2400], [1, 330, 750, 2300]], breath: 0.18, tilt: 1100 }); return [o, -8, { lp: 3200 }]; },
    hug: () => { const o = mk(0.95); hiss(o, 0, 0.3, [[0, 300], [0.4, 700], [1, 350]], [[0, 0], [0.3, 0.6], [1, 0]], { q: 0.9 }); thud(o, 0.05, 120, 0.5, 0.18); voice(o, 0.16, 0.7, { f: [[0, 235], [0.3, 285], [1, 215]], a: [[0, 0], [0.25, 0.5], [0.7, 0.4], [1, 0]], F: [[0, 280, 900, 2200], [1, 270, 850, 2200]], g: [1, 0.2, 0.05], breath: 0.03, tilt: 900 }); return [o, -7, { lp: 2400 }]; },
    boop: () => { const o = mk(0.26); tone(o, 0, 0.2, [[0, 480], [0.25, 720], [1, 660]], [[0, 0], [0.08, 1], [0.5, 0.4], [1, 0]], { h: [1, 0.18, 0.05] }); return [o, -6]; },
    kiss: () => { const o = mk(0.24); hiss(o, 0, 0.09, [[0, 1100], [1, 2300]], [[0, 0], [0.8, 0.4], [1, 0]], { q: 4 }); bub(o, 0.09, 620, 0.06, 0.9, 2); return [o, -8]; },
    clap: () => { const o = mk(0.42); for (const t of [0, 0.17]) hiss(o, t, 0.09, [[0, 1250], [1, 800]], [[0, 0], [0.05, 0.9], [0.3, 0.25], [1, 0]], { q: 1.3 }); return [o, -8, { lp: 4000 }]; },
    cheer: () => { const o = mk(1.9); for (let i = 0; i < 9; i++) { const p = pick([0.8, 1, 1.25, 1.5, 1.8]), t = rr(0, 0.28), d = rr(0.6, 1), f = 225 * p; voice(o, t, d, { f: [[0, f], [0.3, f * 1.4], [1, f * 1.12]], a: [[0, 0], [0.15, 0.4], [0.6, 0.3], [1, 0]], F: [[0, 330 * p ** 0.4, 2000, 2800], [0.25, 720 * p ** 0.4, 1500, 2600], [1, 520 * p ** 0.4, 1700, 2600]], breath: 0.08, tilt: 1300 }); } for (let i = 0; i < 26; i++) hiss(o, rr(0.15, 1.6), 0.05, rr(900, 1500), [[0, 0], [0.1, rr(0.1, 0.3)], [1, 0]], { q: 1.4 }); return [o, -4, { lp: 4500 }]; },
    // sky and stage
    thunder: (v) => { const o = mk(3.8); hiss(o, 0, 3.7, [[0, 260], [0.1, 190], [1, 80]], [[0, 0], [0.06, 0.7], [0.16, 0.35], [0.26, 0.65 + v * 0.1], [0.5, 0.35], [0.62, 0.42], [1, 0]], { type: 'lp', q: 0.6 }); hiss(o, 0, 2.6, [[0, 500], [1, 170]], [[0, 0], [0.08, 0.3], [0.2, 0.1], [0.35, 0.22], [1, 0]], { q: 0.8 }); return [o, -4, { lp: 1200, hp: 45, tail: 0.4 }]; },
    drum: (v) => { const o = mk(0.5); const f = 132 + v * 14; tone(o, 0, 0.42, [[0, f * 1.6], [0.12, f], [1, f * 0.94]], [[0, 0], [0.012, 1], [0.25, 0.42], [1, 0]], { h: [1, 0.3, 0.12] }); modal(o, 0, [[f * 2.3, 0.3, 0.1], [f * 3.6, 0.14, 0.05]]); hiss(o, 0, 0.03, 900, [[0, 0.4], [1, 0]], { q: 0.8 }); return [o, -3, { lp: 3000 }]; },
    // animals
    hen: (v) => { const o = mk(1); const n = 2 + (v % 2); let t = 0; for (let i = 0; i < n; i++) { voice(o, t, 0.075, { f: [[0, 430], [1, 330]], a: [[0, 0], [0.2, 0.6], [1, 0]], F: [[0, 850, 1900, 3000], [1, 700, 1700, 2900]], rough: 0.06, breath: 0.1 }); t += rr(0.13, 0.17); } voice(o, t, 0.3, { f: [[0, 400], [0.35, 610], [1, 450]], a: [[0, 0], [0.15, 0.8], [0.7, 0.5], [1, 0]], F: [[0, 800, 1700, 2900], [0.4, 1050, 2100, 3100], [1, 800, 1800, 2900]], rough: 0.08, breath: 0.1 }); return [o, -8, { lp: 4500 }]; },
    duck: (v) => { const o = mk(0.75); for (let i = 0; i < 3; i++) voice(o, i * 0.2 + rr(0, 0.02), 0.14, { f: [[0, 235 - i * 8 + v * 8], [0.3, 255 - i * 10], [1, 205]], a: [[0, 0], [0.12, 0.85 - i * 0.18], [0.6, 0.5 - i * 0.1], [1, 0]], F: [[0, 700, 1500, 2700], [0.35, 980, 1750, 2800], [1, 760, 1500, 2600]], g: [0.9, 0.8, 0.3], rough: 0.05, breath: 0.12, tilt: 2600 }); return [o, -9, { lp: 4200 }]; },
    goat: (v) => { const o = mk(0.95); voice(o, 0, 0.85, { f: [[0, 330 + v * 15], [0.2, 400 + v * 15], [0.8, 375], [1, 320]], a: [[0, 0], [0.1, 0.8], [0.7, 0.6], [1, 0]], F: [[0, 420, 1500, 2700], [0.15, 760, 1650, 2800], [1, 640, 1550, 2700]], am: 0.6, amHz: 12.5, vib: 0.025, vibHz: 12.5, breath: 0.08, tilt: 2000 }); return [o, -9, { lp: 4200 }]; },
    sheep: (v) => { const o = mk(0.95); voice(o, 0, 0.85, { f: [[0, 225 + v * 10], [0.2, 262 + v * 10], [0.8, 246], [1, 215]], a: [[0, 0], [0.12, 0.8], [0.7, 0.6], [1, 0]], F: [[0, 320, 1100, 2400], [0.18, 680, 1300, 2500], [1, 560, 1250, 2400]], am: 0.5, amHz: 8.5, vib: 0.018, vibHz: 8.5, breath: 0.07, tilt: 1700 }); return [o, -9, { lp: 3800 }]; },
    cow: (v) => { const o = mk(1.8); voice(o, 0, 1.65, { f: [[0, 112 + v * 6], [0.3, 158 + v * 6], [0.7, 148], [1, 104]], a: [[0, 0], [0.18, 0.5], [0.45, 0.9], [0.8, 0.65], [1, 0]], F: [[0, 260, 700, 2100], [0.25, 330, 780, 2100], [0.5, 520, 930, 2200], [0.85, 430, 850, 2100], [1, 280, 700, 2100]], g: [1, 0.55, 0.12], breath: 0.05, tilt: 1200 }); return [o, -8, { lp: 2600 }]; },
    pony: () => { const o = mk(1.35); voice(o, 0, 0.95, { f: [[0, 330], [0.25, 430], [1, 215]], a: [[0, 0], [0.15, 0.7], [0.7, 0.5], [1, 0]], F: [[0, 520, 1250, 2400], [0.3, 720, 1500, 2500], [1, 480, 1150, 2300]], am: 0.75, amHz: 15, breath: 0.15, tilt: 1700 }); hiss(o, 0.95, 0.33, [[0, 900], [1, 420]], [[0, 0], [0.2, 0.3], [1, 0]], { q: 0.9 }); return [o, -10, { lp: 3600 }]; },
    rabbit: () => { const o = mk(0.55); for (const t of [0, 0.1, 0.2]) hiss(o, t, 0.06, 2100, [[0, 0], [0.4, 0.3], [1, 0]], { q: 1.6 }); tone(o, 0.32, 0.1, [[0, 1250], [0.5, 1650], [1, 1450]], [[0, 0], [0.3, 0.35], [1, 0]], { h: [1, 0.15] }); return [o, -13, { lp: 4500 }]; },
    cat: (v) => { const o = mk(0.72); voice(o, 0, 0.62, { f: [[0, 470 + v * 30], [0.3, 690 + v * 40], [0.65, 640], [1, 440]], a: [[0, 0], [0.18, 0.7], [0.6, 0.6], [1, 0]], F: [[0, 380, 2100, 2900], [0.35, 820, 1600, 2800], [0.7, 640, 1100, 2700], [1, 400, 850, 2600]], breath: 0.05, tilt: 1700 }); return [o, -9, { lp: 4500 }]; },
    dog: (v) => { const o = mk(0.55); for (const [t, a] of [[0, 1], [0.24, 0.75]]) voice(o, t, 0.17, { f: [[0, 255 + v * 20], [0.25, 340 + v * 20], [1, 175]], a: [[0, 0], [0.1, a], [0.5, a * 0.5], [1, 0]], F: [[0, 430, 950, 2400], [0.3, 760, 1250, 2500], [1, 420, 900, 2300]], breath: 0.3, rough: 0.05, tilt: 1500 }); return [o, -8, { lp: 3400 }]; },
    frog: (v) => { const o = mk(0.42), p = 1 + v * 0.09; for (let i = 0; i < 7; i++) modal(o, i * 0.0145, [[560 * p, 0.6, 0.02], [1250 * p, 0.35, 0.012]], 0.35 + i * 0.08); for (let i = 0; i < 9; i++) modal(o, 0.17 + i * 0.0125, [[690 * p, 0.7, 0.02], [1480 * p, 0.4, 0.012]], 1 - Math.abs(i - 4) * 0.12); return [o, -10, { lp: 3800 }]; },
    owl: () => { const o = mk(2.4); const hoo = (t, d, f, a, vib) => { tone(o, t, d, [[0, f * 0.94], [0.2, f], [1, f * 0.95]], [[0, 0], [0.2, a], [0.75, a * 0.8], [1, 0]], { h: [1, 0.1, 0.05], vib, vibHz: 7, vibIn: 0.1 }); hiss(o, t, d, f, [[0, 0], [0.3, a * 0.25], [1, 0]], { q: 6 }); }; hoo(0, 0.5, 392, 0.8, 0); hoo(0.98, 0.14, 370, 0.4, 0); hoo(1.24, 0.95, 392, 0.9, 0.018); return [o, -12, { lp: 2000 }]; },
    bird: (v) => B[['robin', 'sparrow', 'tit', 'wren'][v % 4]](v),
    bee: () => { const o = mk(1.2); tone(o, 0, 1.15, [[0, 190], [0.4, 225], [0.7, 205], [1, 185]], [[0, 0], [0.4, 0.5], [0.6, 0.4], [1, 0]], { h: [1, 0.7, 0.45, 0.25, 0.12], vib: 0.02, vibHz: 11, am: 0.3, amHz: 23 }); return [o, -15, { lp: 1800 }]; },
    purr: () => { const o = mk(1.7); purrTo(o, 0, 0.75, 1, SR); purrTo(o, 0.85, 0.75, 0.75, SR); return [o, -13, { lp: 1300 }]; },
  };
  function purrTo(o, t0, d, a, sr) { for (let t = 0, i = 0; t < d; i++, t += 1 / rr(24, 26)) { const e = Math.sin(Math.PI * t / d) * a; modal(o, t0 + t, [[128, 0.8, 0.045], [245, 0.6, 0.03], [470, 0.3, 0.018], [760, 0.12, 0.01]], e * rr(0.8, 1), sr, 0.002); } }

  // ------------------------------------------------------------ birds and distant creatures, for the air around you
  const wh = (o, t, d, pts, a, h2 = 0.04) => tone(o, t, d, pts, [[0, 0], [0.12, a], [0.7, a * 0.75], [1, 0]], { h: [1, h2] });
  const B = {
    blackbird: () => { const o = mk(2.3); const f = [1900, 2250, 1700, 2500, 2050, 1600, 2350]; let t = 0; for (let i = 0; i < 6; i++) { const a = pick(f), d = rr(0.13, 0.3); wh(o, t, d, [[0, a * rr(0.94, 1.03)], [0.5, a], [1, a * rr(0.86, 1.1)]], 0.8); t += d + rr(0.02, 0.09); } for (let i = 0; i < 5; i++) wh(o, t + i * 0.055, 0.045, [[0, rr(2800, 3500)], [1, rr(2600, 3300)]], 0.18); return [o, -16, { lp: 5000 }]; },
    robin: () => { const o = mk(1.9); let t = 0; for (let i = 0; i < 11; i++) { const a = rr(2300, 3900) * (1 - i * 0.02), d = rr(0.05, 0.15); wh(o, t, d, [[0, a], [0.5, a * rr(0.85, 1.2)], [1, a * rr(0.8, 1.05)]], rr(0.3, 0.7), 0.02); t += d + rr(0.01, 0.05); } return [o, -18, { lp: 5000 }]; },
    tit: () => { const o = mk(1.7); for (let i = 0; i < 4; i++) { wh(o, i * 0.36, 0.12, [[0, 3250], [1, 3100]], 0.6, 0.02); wh(o, i * 0.36 + 0.16, 0.15, [[0, 2550], [1, 2480]], 0.7, 0.03); } return [o, -18, { lp: 5000 }]; },
    wren: () => { const o = mk(1.6); let t = 0; for (let i = 0; i < 5; i++) { const a = rr(2700, 3600); wh(o, t, 0.08, [[0, a], [1, a * 0.85]], 0.5, 0.02); t += 0.1; } for (let i = 0; i < 14; i++) wh(o, t + i * 0.045, 0.036, [[0, 3300], [1, 2850]], 0.45 - i * 0.02, 0.02); return [o, -19, { lp: 5000 }]; },
    chaffinch: () => { const o = mk(1.9); let t = 0, f = 3700; for (let i = 0; i < 11; i++) { wh(o, t, 0.07, [[0, f * 1.08], [1, f * 0.88]], 0.35 + i * 0.03, 0.02); t += 0.125 - i * 0.005; f *= 0.955; } wh(o, t, 0.1, [[0, 2100], [1, 3000]], 0.6, 0.02); wh(o, t + 0.11, 0.16, [[0, 3100], [1, 2100]], 0.6, 0.02); return [o, -18, { lp: 5200 }]; },
    sparrow: () => { const o = mk(1.1); const n = 2 + Math.floor(R() * 3); for (let i = 0; i < n; i++) { const a = rr(2600, 3300); wh(o, i * rr(0.2, 0.26), 0.09, [[0, a * 0.8], [0.35, a * 1.12], [1, a * 0.85]], 0.6, 0.12); } return [o, -19, { lp: 5000 }]; },
    cuckoo: () => { const o = mk(1.1); tone(o, 0, 0.2, [[0, 660], [1, 650]], [[0, 0], [0.2, 0.7], [0.8, 0.6], [1, 0]], { h: [1, 0.1, 0.03] }); tone(o, 0.42, 0.34, [[0, 530], [1, 518]], [[0, 0], [0.12, 0.7], [0.7, 0.5], [1, 0]], { h: [1, 0.1, 0.03] }); return [o, -20, { lp: 2400 }]; },
    pigeon: () => { const o = mk(2.4); for (const [t, d, f, a] of [[0, 0.2, 440, 0.4], [0.32, 0.46, 480, 0.8], [0.92, 0.36, 450, 0.6], [1.5, 0.18, 455, 0.45], [1.78, 0.36, 430, 0.5]]) tone(o, t, d, [[0, f * 0.92], [0.3, f], [1, f * 0.93]], [[0, 0], [0.25, a], [0.75, a * 0.8], [1, 0]], { h: [1, 0.16, 0.06], am: 0.25, amHz: 26 }); return [o, -18, { lp: 1900 }]; },
    gull: () => { const o = mk(1.9); for (let i = 0; i < 3; i++) voice(o, i * 0.52, 0.42 - i * 0.05, { f: [[0, 640], [0.25, 960 - i * 40], [1, 700 - i * 30]], a: [[0, 0], [0.2, 0.7 - i * 0.12], [0.7, 0.45], [1, 0]], F: [[0, 900, 1900, 2900], [0.3, 1250, 2300, 3100], [1, 950, 1900, 2900]], breath: 0.06, tilt: 1800 }); return [o, -20, { lp: 3600 }]; },
    goose: () => { const o = mk(1.6); for (let i = 0; i < 4; i++) voice(o, i * 0.34 + rr(0, 0.06), 0.2, { f: [[0, 300], [0.4, 410], [1, 330]], a: [[0, 0], [0.2, 0.5], [1, 0]], F: [[0, 700, 1300, 2300], [1, 800, 1400, 2300]], breath: 0.05, tilt: 1500 }); return [o, -22, { lp: 2400 }]; },
    owlet: () => { const o = mk(0.9); tone(o, 0, 0.5, [[0, 700], [0.4, 980], [1, 820]], [[0, 0], [0.4, 0.5], [1, 0]], { h: [1, 0.12], vib: 0.02, vibHz: 14 }); return [o, -21, { lp: 2600 }]; },
    drip: (v) => { const o = mk(0.16); bub(o, 0, 750 + v * 130, 0.055, 0.8, 1.5); bub(o, 0.07, 1050 + v * 90, 0.03, 0.25, 1.4); return [o, -22, { lp: 4000 }]; },
    crackle: (v) => { const o = mk(0.3); grains(o, 0, 0.2, 4 + v * 2, 700, 2600, 0.006, 0.02, 0.7); wood(o, rr(0, 0.1), rr(300, 480), 0.4, 0.03); return [o, -20, { lp: 4000 }]; },
    clock: (v) => { const o = mk(0.12); wood(o, 0, v ? 640 : 760, 0.7, 0.035); modal(o, 0, [[1650, 0.12, 0.03]]); return [o, -27, { lp: 3000 }]; },
  };

  // ------------------------------------------------------------ babble. Four throats, twelve syllables each
  const V = { a: [760, 1220, 2450], e: [520, 1720, 2450], i: [340, 2150, 2900], o: [500, 880, 2350], u: [350, 760, 2250] };
  const FAM = {
    big: { f: 128, size: 0.82, len: 0.2, breath: 0.07, tilt: 1000, syl: ['bo', 'mu', 'wo', 'ho', 'bu', 'na', 'mo', 'wa', 'do', 'hu', 'ba', 'lo'] },
    bear: { f: 205, size: 1, len: 0.17, breath: 0.05, tilt: 1150, syl: ['ba', 'mo', 'bu', 'wa', 'bo', 'na', 'mu', 'we', 'ma', 'do', 'la', 'wo'] },
    mid: { f: 222, size: 1.05, len: 0.155, breath: 0.05, tilt: 1450, syl: ['da', 'ne', 'ro', 'ta', 'mi', 'be', 'lo', 'na', 'we', 'du', 'ha', 'le'] },
    tiny: { f: 370, size: 1.28, len: 0.125, breath: 0.04, tilt: 1700, syl: ['pi', 'ti', 'mi', 'ne', 'pe', 'wi', 'ta', 'ni', 'bi', 'le', 'ti', 'yu'] },
    frog: { f: 250, size: 0.95, len: 0.16, breath: 0.03, tilt: 1300, croak: 0.45, syl: ['wa', 'bo', 'gu', 'wo', 'ga', 'bu', 'wa', 'mo', 'go', 'we', 'ba', 'wu'] },
  };
  const say = (fam, i) => {
    const c = FAM[fam], s = c.syl[i % c.syl.length], d = c.len * rr(0.92, 1.1), o = mk(d + 0.02, LO), k = s[0], v = V[s[1]].map((x) => x * c.size * rr(0.97, 1.03)), low = [250 * c.size, 800 * c.size, 2100 * c.size], f = c.f * rr(0.98, 1.02), F = [], nas = 'mnl'.includes(k), stop = 'bdptg'.includes(k);
    const from = { m: low, n: [260 * c.size, 1300 * c.size, 2200 * c.size], b: [300 * c.size, 750 * c.size, 2100 * c.size], p: [320 * c.size, 800 * c.size, 2200 * c.size], d: [330 * c.size, 1500 * c.size, 2500 * c.size], t: [330 * c.size, 1600 * c.size, 2600 * c.size], g: [320 * c.size, 1500 * c.size, 2100 * c.size], w: [310 * c.size, 650 * c.size, 2100 * c.size], y: [300 * c.size, 2000 * c.size, 2700 * c.size], l: [340 * c.size, 1100 * c.size, 2500 * c.size], r: [380 * c.size, 1000 * c.size, 1500 * c.size], h: v }[k];
    F.push([0, ...from], [nas ? 0.26 : 0.06, ...from], [nas ? 0.36 : 0.32, ...v], [1, v[0] * 0.93, v[1] * 0.97, v[2]]);
    const A = nas ? [[0, 0], [0.1, 0.35], [0.28, 0.4], [0.4, 1], [0.7, 0.75], [1, 0]] : stop ? [[0, 0], [0.05, 0.05], [0.12, 0.9], [0.35, 1], [0.7, 0.7], [1, 0]] : [[0, 0], [0.22, 0.65], [0.42, 1], [0.72, 0.7], [1, 0]];
    voice(o, 0, d, { f: [[0, f * 0.96], [0.35, f * 1.05], [1, f * 0.95]], a: A, F, g: [1, 0.5, 0.14], q: [4, 7, 8], breath: k === 'h' ? 0.14 : c.breath, tilt: c.tilt, am: c.croak || 0, amHz: 46, sr: LO });
    if ('pt'.includes(k)) hiss(o, 0.004, 0.022, k === 'p' ? 900 : 2300, [[0, 0.35], [1, 0]], { q: 1.2, sr: LO });
    return fin(o, -3, { sr: LO, lp: 3600, hp: 110, tail: 0.012 });
  };

  // ------------------------------------------------------------ loops
  const pink = () => { let a = 0, b = 0, c = 0; return () => { const w = R() * 2 - 1; a = 0.997 * a + w * 0.03; b = 0.96 * b + w * 0.09; c = 0.7 * c + w * 0.2; return a * 1.6 + b + c * 0.6; }; };
  /** Noise shaped by a few bands [type, f, q, gain] and a slow loudness curve. */
  const air = (s, bands, curve, sr = LO) => { const o = mk(s, sr), src = pink(), cut = bq('hp', 90, 0.7, 0, sr), fs = bands.map(([t, f, q, g]) => [bq(t, f, q, 0, sr), g]); for (let i = 0; i < o.length; i++) { const x = src(); let y = 0; for (const [f, g] of fs) y += f(x) * g; o[i] = cut(y) * (curve ? curve(i / sr) : 1); } return o; };
  const L = {
    rain: () => { const o = air(7, [['bp', 1700, 0.5, 1], ['bp', 3200, 0.7, 0.55], ['lp', 500, 0.7, 0.25]], (t) => 1 + 0.1 * Math.sin(t * 1.9)); for (let i = 0; i < 260; i++) mode(o, rr(0, 6.9), rr(900, 3400), rr(0.05, 0.22), rr(0.006, 0.02), LO, 0.0008); return [seam(o, 1, LO), 0.075]; },
    roof: () => { const o = air(7, [['bp', 520, 0.7, 1], ['bp', 1100, 0.9, 0.5], ['lp', 240, 0.7, 0.5]]); for (let i = 0; i < 330; i++) { const t = rr(0, 6.8), f = rr(320, 900); modal(o, t, [[f, 1, 0.03], [f * 2.3, 0.35, 0.015]], rr(0.04, 0.24), LO, 0.0008); } return [seam(o, 1, LO), 0.07]; },
    wind: () => { const o = mk(13, LO), src = pink(), b1 = bq('bp', 320, 0.8, 0, LO), b2 = bq('bp', 700, 3.2, 0, LO); for (let i = 0; i < o.length; i++) { const t = i / LO, g = 0.5 + 0.3 * Math.sin(t * TAU / 6.3) + 0.2 * Math.sin(t * TAU / 3.1 + 1.3); if (!(i & 63)) { b1.set(260 + g * 220); b2.set(520 + g * 420); } const x = src(); o[i] = (b1(x) * 1 + b2(x) * 0.35 * g) * (0.35 + g * 0.8); } return [seam(o, 1.5, LO), 0.075]; },
    brook: () => { const o = air(8, [['bp', 800, 0.7, 0.5], ['bp', 1900, 0.8, 0.22], ['lp', 300, 0.7, 0.3]]); for (let i = 0; i < 420; i++) bub(o, rr(0, 7.85), rr(380, 1500), rr(0.03, 0.09), rr(0.05, 0.24), rr(1.2, 1.7), LO); return [seam(o, 1, LO), 0.07]; },
    sea: () => { const P = 6.5, o = air(P * 2 + 1.5, [['bp', 420, 0.5, 1], ['bp', 1500, 0.6, 0.35], ['lp', 200, 0.7, 0.6]], (t) => { const u = (t % P) / P, w = Math.floor(t / P) % 2 ? 0.8 : 1; const e = u < 0.32 ? u / 0.32 : Math.pow(1 - (u - 0.32) / 0.68, 1.6); return 0.14 + e * e * (3 - 2 * e) * w; }); return [seam(o, 1.5, LO), 0.075]; },
    crickets: () => { const o = mk(7, LO); for (const [f, gap, n, a, t0] of [[3350, 0.92, 3, 0.5, 0.1], [3720, 1.27, 4, 0.28, 0.5], [3080, 1.55, 2, 0.34, 0.8]]) for (let t = t0; t < 5.9; t += gap) for (let k = 0; k < n; k++) tone(o, t + k * 0.052, 0.036, f, [[0, 0], [0.3, a], [0.7, a * 0.8], [1, 0]], { sr: LO }); return [seam(o, 0.9, LO), 0.03]; },
    stove: () => { const o = air(9, [['bp', 210, 0.7, 0.55], ['bp', 480, 0.7, 0.22]], (t) => 1 + 0.18 * Math.sin(t * 2.3) + 0.1 * Math.sin(t * 5.1)); for (let i = 0; i < 46; i++) { const t = rr(0, 8.7); modal(o, t, [[rr(500, 1700), 1, rr(0.008, 0.025)], [rr(1500, 3000), 0.4, 0.008]], Math.pow(R(), 2) * 0.7 + 0.06, LO, 0.0006); } return [seam(o, 1, LO), 0.06]; },
    murmur: () => { const o = mk(11, LO); for (let i = 0; i < 46; i++) { const fam = pick(['big', 'bear', 'mid', 'tiny']), c = FAM[fam], t = rr(0, 10.2), f = c.f * rr(0.85, 1.2), n = 2 + Math.floor(R() * 4); for (let k = 0; k < n; k++) { const a = V[pick(['a', 'o', 'u', 'e'])]; voice(o, t + k * 0.17, 0.16, { f: [[0, f * rr(0.9, 1.15)], [1, f * rr(0.85, 1.05)]], a: [[0, 0], [0.3, rr(0.1, 0.4)], [1, 0]], F: [[0, a[0] * 0.8, a[1] * 0.9, a[2]], [1, a[0], a[1], a[2]]], g: [1, 0.3, 0.05], breath: 0.05, tilt: 700, sr: LO }); } } const f = bq('lp', 900, 0.6, 0, LO); for (let i = 0; i < o.length; i++) o[i] = f(o[i]); return [seam(o, 1.2, LO), 0.05]; },
    sizzle: () => { const o = air(4.6, [['bp', 3000, 0.6, 1], ['bp', 1700, 0.8, 0.3]], (t) => 1 + 0.16 * Math.sin(t * 7.1) + 0.12 * Math.sin(t * 11.7 + 1)); grains(o, 0, 4.5, 190, 1500, 4600, 0.003, 0.01, 0.4, LO); return [seam(o, 0.6, LO), 0.05]; },
    bubble: () => { const o = air(4.6, [['lp', 300, 0.7, 0.18]]); for (let i = 0; i < 52; i++) bub(o, rr(0, 4.45), rr(230, 620), rr(0.05, 0.11), rr(0.2, 0.8), 1.6, LO); return [seam(o, 0.5, LO), 0.06]; },
    reel: () => { const o = mk(2, LO); for (let i = 0; i < 38; i++) { const t = i * 0.05 + rr(0, 0.003); modal(o, t, [[1080, 0.5, 0.018], [2350, 0.2, 0.01], [430, 0.25, 0.02]], rr(0.8, 1), LO, 0.0006); } return [o.slice(0, Math.round(1.9 * LO)), 0.045]; },
    purr: () => { const o = mk(3.6, LO); purrTo(o, 0, 1.6, 1, LO); purrTo(o, 1.75, 1.6, 0.75, LO); return [o, 0.05]; },
    hum: () => { const o = air(6, [['lp', 170, 0.7, 1], ['bp', 330, 1, 0.1]]); return [seam(o, 1, LO), 0.05]; },
  };

  // ------------------------------------------------------------ instruments, one note at a time
  /** One cycle of a waveform from harmonic strengths, for steady-toned instruments. */
  const cycle = (h) => { const n = 2048, t = new Float32Array(n + 1); for (let k = 0; k < h.length; k++) if (h[k]) { const p = k * k * 1.7; for (let i = 0; i <= n; i++) t[i] += h[k] * Math.sin(TAU * (k + 1) * i / n + p); } return t; };
  /** Several slightly mistuned copies of one waveform played together. heads: [cents, gain, vibrato offset] */
  const reedy = (o, f, tab, heads, sr, { vib = 0, vibHz = 5.2, vibIn = 0.35, drift = 0 } = {}) => { for (const [c, g, po] of heads) { const base = f * Math.pow(2, c / 1200); let ph = R(), dr = 0, inc = base / sr; for (let i = 0; i < o.length; i++) { if (!(i & 15)) { const t = i / sr; dr = dr * 0.999 + (R() - 0.5) * drift; inc = base * (1 + vib * Math.sin(TAU * vibHz * t + po) * cl((t - 0.12) / vibIn, 0, 1) + dr) / sr; } ph += inc; if (ph >= 1) ph -= 1; const x = ph * 2048, j = x | 0; o[i] += (tab[j] + (tab[j + 1] - tab[j]) * (x - j)) * g; } } };
  const harm = (f, sr, top, fn) => { const h = []; for (let k = 1; k * f < Math.min(top, sr * 0.45) && k < 40; k++) h.push(fn(k, k * f)); return h; };
  const bump = (f, c, w, g) => g * Math.exp(-Math.pow(Math.log2(f / c) / w, 2));
  const fade = (o, sr, a, r) => { const A = Math.max(1, a * sr), Z = r * sr, n = o.length; for (let i = 0; i < A && i < n; i++) o[i] *= 0.5 - 0.5 * Math.cos(Math.PI * i / A); for (let i = 0; i < Z && i < n; i++) o[n - 1 - i] *= i / Z; return o; };
  /** Even loudness for all notes of an instrument: g = wanted RMS of its strongest quarter second. */
  const level = (o, sr, g) => { const h = bq('hp', 120, 0.6, 0, sr), W = Math.round(sr * 0.25); let s = 0, best = 0; const e = new Float32Array(o.length); for (let i = 0; i < o.length; i++) { const x = h(o[i]); e[i] = x * x; s += e[i] - (i >= W ? e[i - W] : 0); if (s > best) best = s; } const k = g / (Math.sqrt(best / W) || 1); let pk = 0; for (let i = 0; i < o.length; i++) { o[i] *= k; pk = Math.max(pk, Math.abs(o[i])); } if (pk > 0.9) for (let i = 0; i < o.length; i++) o[i] *= 0.9 / pk; return o; };
  const I = {
    guitar: (m) => { const f = hz(m), d = m < 55 ? 3 : m < 67 ? 2.6 : 2, o = string(f, d, { sr: LO, soft: m > 70 ? 0.28 : 0.42, t60: cl(4.6 - (m - 40) * 0.055, 1.5, 4.6), pos: 0.23, warm: 1500 + (m - 40) * 35 }); const n = mk(0.03, LO); hiss(n, 0, 0.028, 700, [[0, 0.35], [1, 0]], { q: 0.8, sr: LO }); let p = 0; for (let i = 0; i < o.length; i++) p = Math.max(p, Math.abs(o[i])); for (let i = 0; i < n.length; i++) o[i] += n[i] * p * 0.35; return level(fade(o, LO, 0.0015, 0.25), LO, 0.13); },
    piano: (m) => { const f = hz(m), d = cl(4.2 - (m - 36) * 0.045, 1.6, 4), o = mk(d, LO), T = cl(9 - (m - 36) * 0.13, 2.2, 9); for (let k = 1; k <= 12; k++) { const fk = f * k * Math.sqrt(1 + 0.00035 * k * k); if (fk > 6500) break; const a = Math.exp(-fk / 1500) / Math.pow(k, 0.85), t = T / (1 + 0.32 * (k - 1)); mode(o, 0, fk * 0.99985, a * 0.55, t, LO, 0.006); mode(o, 0, fk * 1.00022, a * 0.45, t * 0.8, LO, 0.006); } hiss(o, 0, 0.05, 260, [[0, 0], [0.1, 0.5], [1, 0]], { q: 0.8, sr: LO }); hiss(o, 0, 0.022, 1500, [[0, 0.05], [1, 0]], { q: 0.8, sr: LO }); return level(fade(o, LO, 0.002, 0.4), LO, 0.13); },
    glock: (m) => { const o = mk(1.7, SR), f = hz(m); modal(o, 0, [[f, 1, 1.7], [f * 1.0015, 0.3, 1.5], [f * 2.756, 0.11, 0.45], [f * 5.4, 0.02, 0.1]], 1, SR, 0.0022); return level(fade(o, SR, 0.001, 0.3), SR, 0.1); },
    musicbox: (m) => { const o = mk(1.6, SR), f = hz(m); modal(o, 0, [[f, 1, 1.4], [f * 2.001, 0.24, 0.8], [f * 3.02, 0.1, 0.4], [f * 5.1, 0.03, 0.1]], 1, SR, 0.0012); click(o, 0, 2100, 0.05, 0.006); return level(fade(o, SR, 0.0008, 0.3), SR, 0.1); },
    marimba: (m) => { const d = cl(1.3 - (m - 48) * 0.017, 0.4, 1.3), o = mk(d, LO), f = hz(m); modal(o, 0, [[f, 1, d * 0.95], [f * 3.94, 0.17, d * 0.22], [f * 9.7, 0.03, 0.03]], 1, LO, 0.002); hiss(o, 0, 0.018, 900, [[0, 0.22], [1, 0]], { q: 0.8, sr: LO }); return level(fade(o, LO, 0.001, 0.1), LO, 0.12); },
    xylophone: (m) => { const d = cl(0.75 - (m - 60) * 0.01, 0.3, 0.8), o = mk(d, SR), f = hz(m); modal(o, 0, [[f, 1, d * 0.9], [f * 3.0, 0.3, d * 0.3], [f * 6.1, 0.06, 0.04]], 1, SR, 0.0012); click(o, 0, 1300, 0.16, 0.01); return level(fade(o, SR, 0.0008, 0.08), SR, 0.12); },
    bass: (m) => { const o = mk(1.9, LO), f = hz(m); for (const [k, a, t] of [[1, 0.8, 1.7], [2, 0.75, 1.3], [3, 0.42, 0.9], [4, 0.24, 0.6], [5, 0.12, 0.4], [6, 0.07, 0.3], [8, 0.03, 0.2]]) mode(o, 0, f * k * (1 + 0.0002 * k * k), a, t, LO, 0.005); hiss(o, 0, 0.04, 420, [[0, 0.3], [1, 0]], { q: 0.8, sr: LO }); return level(fade(o, LO, 0.002, 0.3), LO, 0.13); },
    flute: (m) => { const f = hz(m), o = mk(4.4, LO), h = harm(f, LO, 5200, (k, x) => [0, 1, 0.38, 0.16, 0.05, 0.022, 0.01][k] || 0.004), tab = cycle(h); reedy(o, f, tab, [[0, 1, 0]], LO, { vib: 0.0045, vibHz: 4.9, vibIn: 0.6, drift: 0.0002 }); const br = mk(4.4, LO); hiss(br, 0, 4.4, f * 1.0, [[0, 1], [0.02, 0.5], [1, 0.4]], { q: 6, sr: LO }); hiss(br, 0, 4.4, 2100, [[0, 0.35], [0.015, 0.12], [1, 0.08]], { q: 0.8, sr: LO }); for (let i = 0; i < o.length; i++) { const t = i / LO; o[i] = o[i] * (1 + 0.07 * Math.sin(TAU * 4.9 * t + 0.6) * cl((t - 0.2) / 0.6, 0, 1)) + br[i] * 0.16; } return level(fade(o, LO, 0.055, 0.3), LO, 0.12); },
    fiddle: (m) => { const f = hz(m), o = mk(3.6, LO), body = (x) => 0.35 + bump(x, 290, 0.35, 0.8) + bump(x, 470, 0.35, 0.9) + bump(x, 1050, 0.7, 0.55) + bump(x, 2300, 0.6, 0.35), h = harm(f, LO, 5200, (k, x) => body(x) / k * Math.exp(-x / 3000)); reedy(o, f, cycle(h), [[0, 1, 0], [3, 0.25, 0.4]], LO, { vib: 0.0042, vibHz: 5.4, vibIn: 0.4, drift: 0.0004 }); hiss(o, 0, 0.09, 1700, [[0, 0.1], [1, 0]], { q: 0.9, sr: LO }); hiss(o, 0, 3.6, 2300, [[0, 0.02], [1, 0.012]], { q: 0.8, sr: LO }); return level(fade(o, LO, 0.05, 0.25), LO, 0.11); },
    squeeze: (m) => { const f = hz(m), o = mk(3.4, LO), h = harm(f, LO, 4200, (k, x) => (k % 2 ? 1 : 0.62) / Math.pow(k, 0.9) * Math.exp(-x / 1500)); reedy(o, f, cycle(h), [[-4, 1, 0], [5, 0.8, 0]], LO, { drift: 0.0001 }); return level(fade(o, LO, 0.045, 0.25), LO, 0.1); },
    pad: (m) => { const f = hz(m), o = mk(6, LO), h = harm(f, LO, 3200, (k, x) => 1 / k * Math.exp(-x / 900)), t = cycle(h); reedy(o, f, t, [[-9, 1, 0], [-4, 1, 1.3], [1, 1, 2.6], [5, 1, 3.9], [10, 1, 5.2]], LO, { vib: 0.0016, vibHz: 4.6, drift: 0.0003 }); return level(seam(o, 1.4, LO), LO, 0.1); },
    choir: (m) => { const f = hz(m), o = mk(6, LO), h = harm(f, LO, 3000, (k, x) => (0.12 + bump(x, 380, 0.55, 1.2) + bump(x, 820, 0.4, 0.45) + bump(x, 2500, 0.3, 0.05)) / Math.sqrt(k)), t = cycle(h); reedy(o, f, t, [[-11, 1, 0], [-5, 1, 1.1], [2, 1, 2.3], [7, 1, 3.4], [12, 0.8, 4.6]], LO, { vib: 0.004, vibHz: 4.9, drift: 0.0006 }); const b = mk(6, LO); hiss(b, 0, 6, 900, [[0, 0.05], [1, 0.05]], { q: 0.8, sr: LO }); for (let i = 0; i < o.length; i++) o[i] += b[i]; return level(seam(o, 1.4, LO), LO, 0.1); },
    drum: (m) => { const f = hz(m), o = mk(0.7, LO); tone(o, 0, 0.6, [[0, f * 1.35], [0.08, f], [1, f * 0.97]], [[0, 0], [0.01, 1], [0.25, 0.35], [1, 0]], { h: [1, 0.22, 0.08], sr: LO }); modal(o, 0, [[f * 1.59, 0.35, 0.18], [f * 2.14, 0.25, 0.12], [f * 2.9, 0.12, 0.07]], 1, LO); hiss(o, 0, 0.025, 1000, [[0, 0.35], [1, 0]], { q: 0.8, sr: LO }); return level(o, LO, 0.14); },
    // Percussion: the number chooses the piece, see KIT in score.js
    kit: (n) => {
      const o = mk([0.3, 0.16, 0.42, 0.12, 0.1, 0.9, 0.2, 0.3, 0.16, 0.5][n] || 0.3, SR);
      if (n === 0) { tone(o, 0, 0.26, [[0, 120], [0.2, 66], [1, 54]], [[0, 0], [0.03, 1], [0.4, 0.4], [1, 0]], { h: [1, 0.4, 0.2, 0.1] }); hiss(o, 0, 0.02, 700, [[0, 0.3], [1, 0]], { q: 0.8 }); return fin(o, -5, { lp: 1600, hp: 45 }); } // soft kick, foot on a wooden box
      if (n === 1) { hiss(o, 0, 0.13, [[0, 2500], [1, 1700]], [[0, 0], [0.03, 0.7], [0.3, 0.25], [1, 0]], { q: 0.7 }); mode(o, 0, 235, 0.25, 0.05); return fin(o, -9, { lp: 5500 }); } // brush tap
      if (n === 2) { hiss(o, 0, 0.4, [[0, 1900], [0.5, 2900], [1, 2100]], [[0, 0], [0.45, 0.4], [1, 0]], { q: 0.8 }); return fin(o, -17, { lp: 5000 }); } // brush swish
      if (n === 3) { hiss(o, 0, 0.08, 4100, [[0, 0], [0.35, 0.5], [1, 0]], { q: 1.3 }); return fin(o, -18, { lp: 6000 }); } // shaker
      if (n === 4) { wood(o, 0, 880, 0.8, 0.05); return fin(o, -11, { lp: 5000 }); } // wood block
      if (n === 5) { modal(o, 0, [[2100, 0.5, 0.8], [3390, 0.25, 0.5], [4720, 0.1, 0.3]], 1, SR, 0.002); return fin(o, -21, { lp: 5500 }); } // triangle
      if (n === 6) { hiss(o, 0, 0.14, 3400, [[0, 0], [0.04, 0.45], [0.3, 0.2], [1, 0]], { q: 0.9 }); grains(o, 0, 0.12, 14, 2600, 5000, 0.01, 0.03, 0.2); return fin(o, -16, { lp: 6000 }); } // tambourine
      if (n === 7) { for (let i = 0; i < 12; i++) mode(o, rr(0, 0.05), rr(2500, 4700), rr(0.1, 0.4), rr(0.08, 0.2)); return fin(o, -19, { lp: 6000 }); } // sleigh bells
      if (n === 8) { for (const t of [0, 0.008, 0.017]) hiss(o, t, 0.08, 1250, [[0, 0], [0.04, 0.6], [0.3, 0.2], [1, 0]], { q: 1.2 }); return fin(o, -12, { lp: 4000 }); } // paw clap
      tone(o, 0, 0.42, [[0, 190], [0.1, 128], [1, 118]], [[0, 0], [0.012, 1], [0.3, 0.4], [1, 0]], { h: [1, 0.3, 0.12] }); hiss(o, 0, 0.03, 800, [[0, 0.3], [1, 0]], { q: 0.8 }); return fin(o, -7, { lp: 2400 }); // hand drum
    },
  };
  const RATE = { glock: SR, musicbox: SR, xylophone: SR, kit: SR };
  return {
    SR, LO, sfx: Object.keys(S), birds: Object.keys(B), loops: Object.keys(L), insts: Object.keys(I), fams: Object.keys(FAM),
    render(kind, name, v = 0) {
      seed = hash(`${kind}/${name}/${v}`);
      if (kind === 'inst') return { d: I[name](v), sr: RATE[name] || LO, loop: name === 'pad' || name === 'choir' };
      if (kind === 'say') return { d: say(name, v), sr: LO };
      if (kind === 'loop') { const [d, g] = L[name](v); return { d: rms(d, g), sr: LO, loop: true }; }
      const f = kind === 'bird' ? B[name] : S[name], [d, l, o] = f(v); return { d: fin(d, l, o), sr: SR };
    },
  };
}
