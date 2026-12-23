// Stargazing: join the bright stars to find twenty-four pictures, six for each season.
import { el, addCSS, clamp, rng } from '../core/util.js';
import css from './stars.css';
import { HOME } from '../world/layout.js';

addCSS(css);
// id | name | season | points x,y | lines | a word about it
const RAW = `teapot|The Teapot|0|25,45 70,45 78,70 62,88 33,88 18,70 95,48 47,28|0-1-2-3-4-5-0,1-6-2,0-7-1|It has been busy pouring out the Milky Way for ages and ages.
snail|The Snail|0|8,84 34,86 74,84 88,62 92,42 24,62 40,38 66,44 62,68 44,64|0-1-2-3-4,1-5-6-7-8-9,8-2|The slowest shape in the whole sky, but it always arrives.
umbrella|The Umbrella|0|10,52 28,24 50,12 72,24 90,52 50,52 50,86 64,90|0-1-2-3-4-5-0,2-5-6-7|When it opens up, the comets simply bounce off.
boot|The Lost Boot|0|34,10 62,10 62,54 90,68 90,88 34,88|0-1-2-3-4-5-0|Somebody up there is hopping about with one cold foot.
wren|The Wren|0|10,42 32,30 58,40 92,20 76,60 50,76 28,62|0-1-2-3-4-5-6-1,6-0|Tiny, very loud and always the first one out of bed.
key|The Brass Key|0|24,24 46,14 58,34 36,46 90,68 80,82 74,56 64,70|0-1-2-3-0,2-6-4-5,6-7|They say that this key opens the door to tomorrow.
boat|The Paper Boat|1|10,60 90,60 72,86 28,86 50,60 50,10 80,50|0-4-1-2-3-0,4-5-6-4|It sails all night long and has never once got wet.
fish|The Big Fish|1|8,50 34,28 64,34 80,50 64,66 34,72 97,30 97,70|0-1-2-3-4-5-0,3-6-7-3|Nori says that it was this big. It really was.
kite|The Kite|1|50,8 78,36 50,68 22,36 62,82 46,95|0-1-2-3-0,0-2,1-3,2-4-5|It dances up there, with nobody holding the string.
moth|The Moth|1|50,30 50,74 14,14 10,50 30,82 86,14 90,50 70,82|0-1,0-2-3-0,1-4-3,0-5-6-0,1-7-6|It flew all the way to the moon, and it is still very pleased.
honeypot|The Honeypot|1|28,26 72,26 88,54 74,86 26,86 12,54 50,8|0-1-2-3-4-5-0,0-6-1,5-2|On dark nights, every bear can find the way home by this one.
shell|The Shell|1|50,90 8,46 26,20 50,10 74,20 92,46|0-1-2-3-4-5-0,0-2,0-3,0-4|Hold it up to your ear and you can hear the quiet dark.
acorn|The Acorn|2|18,40 50,22 82,40 30,72 50,93 70,72 58,6|0-1-2-0,0-3-4-5-2,1-6|Pim buried it up there, and Pim forgot all about it.
mushroom|The Mushroom|2|8,50 28,20 72,20 92,50 40,50 34,88 66,88 60,50|0-1-2-3-7-4-0,4-5-6-7|This shy little mushroom only comes up at night.
barrow|The Wheelbarrow|2|16,34 74,34 64,64 32,64 96,22 14,86 36,90 72,90|0-1-2-3-0,1-4,3-5-6-3,2-7|By the look of it, it is full to the top with leaves.
ladle|The Soup Ladle|2|8,12 28,32 48,48 60,60 90,60 82,88 62,86|0-1-2-3-4-5-6-3|Grandpa Moss used to find his way north by this ladle.
fox|The Fox|2|18,12 38,32 62,32 82,12 84,52 50,90 16,52|0-1-2-3-4-5-6-0,6-1,4-2|Fig insists that it is a portrait, and a very good one.
lantern|The Lantern|2|50,6 28,28 72,28 76,70 24,70 50,90|0-1-2-0,1-4-3-2,4-5-3|It is left shining for anyone who is walking home late.
mitten|The Mitten|3|30,90 28,42 42,12 64,18 68,50 84,36 92,52 68,76 66,90|0-1-2-3-4-5-6-7-8-0|Its partner fell off and landed behind the moon.
bear|The Sleeping Bear|3|6,84 16,54 44,34 76,42 94,68 94,86 22,34|0-1-2-3-4-5-0,1-6-2|Shhh. It is having a lovely long sleep.
bell|The Night Bell|3|50,6 32,34 20,72 80,72 68,34 50,92|0-1-2-3-4-0,2-5-3|It rings just once a year, and you feel it more than you hear it.
candle|The Candle|3|50,4 62,20 50,34 38,20 36,40 64,40 64,92 36,92|0-1-2-3-0,2-5-6-7-4-2|It is the oldest night light that there has ever been.
cup|The Cup of Cocoa|3|14,30 68,30 62,82 22,82 92,38 88,62|0-1-2-3-0,1-4-5-2|A cosy cup of cocoa, with the marshmallows not shown.
heart|The Two Bears’ Heart|3|50,90 10,46 18,16 38,12 50,32 62,12 82,16 90,46|0-1-2-3-4-5-6-7-0|Two little stars met one night, and then there was this.`;
const LIST = RAW.split('\n').map((l) => { const [id, name, s, p, e, note] = l.split('|'); return { id, name, season: +s, note, p: p.split(' ').map((q) => q.split(',').map(Number)), e: e.split(',').flatMap((c) => { const n = c.split('-').map(Number); return n.slice(1).map((v, i) => [n[i], v]); }) }; });
const same = (a, b) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
/** The shape as a small picture. */
export const figure = (c) => `<svg class="fig" viewBox="-8 -8 116 116" xmlns="http://www.w3.org/2000/svg">${c.e.map(([a, b]) => `<path d="M${c.p[a]}L${c.p[b]}" stroke="#ffe7a0" stroke-width="4.5" stroke-linecap="round"/>`).join('')}${c.p.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="4.6" fill="#fff"/>`).join('')}</svg>`;
export default {
  id: 'stars', list: LIST, defaults: () => ({ found: {}, night: 0, n: 0 }),
  init(G) { G.stars = this; this.G = G; },
  start(G) {
    this.s = G.state.stars; const act = () => this.open();
    G.world.addSpot({ id: 'stargaze', x: 16.6, z: 28.6, r: 2, h: 1, priority: 2, icon: 'telescope', label: 'Watch the stars', when: () => this.night(), act }); (G.uses ??= {}).telescope = { icon: 'telescope', label: 'Look through it', act: () => (this.night() ? act() : G.player.say(G.time.hour > 5 && G.time.hour < 19.5 ? '[think] There’s only blue sky in there. Let’s try again after dark.' : '[sad] There are too many clouds to see anything tonight.')) };
  },
  night() { const T = this.G.time; return (T.hour >= 19.5 || T.hour < 3) && !['rain', 'storm', 'snow', 'fog', 'haze'].includes(T.weather); },
  left() { return LIST.filter((c) => c.season === this.G.time.season && !this.s.found[c.id]); },
  async open() {
    const G = this.G; if (this.box) return; const T = G.time; if (this.s.night !== T.day) { this.s.night = T.day; this.s.n = 0; } G.time.hold('stars'); G.lock('stars'); G.ui.mini?.(true); G.audio.music?.('lullaby');
    const cv = el('canvas'), top = el('div.sky-top.felt'), nm = el('div.sky-name'), more = el('button.btn', { text: 'Next shape' }), hint = el('button.btn.plain', { text: 'Show me one' }), bye = el('button.btn.plain', { text: 'Go home' }), box = (this.box = el('div.sky', {}, cv, nm, top, el('div.sky-btns', {}, hint, more, bye))); G.ui.root.append(box); requestAnimationFrame(() => box.classList.add('on')); let over = false, c = null, S = null; const g = cv.getContext('2d');
    const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; g.setTransform(d, 0, 0, d, 0, 0); if (c) lay(); }, W = () => innerWidth, H = () => innerHeight; const dust = Array.from({ length: 150 }, (_, i) => { const r = rng(i * 7 + 1); return [r(), r() * 0.86, 0.5 + r() * 1.1, r() * 6]; });
    const lay = () => { const k = Math.min(W() * 0.42, H() * 0.5) / 100, a = S.a, cx = W() * (0.5 + S.ox), cy = H() * 0.53, pt = ([x, y]) => { const u = (x - 50) * k, v = (y - 50) * k; return [cx + u * Math.cos(a) - v * Math.sin(a), cy + u * Math.sin(a) + v * Math.cos(a)]; }; S.pt = [...c.p, ...S.ex].map(pt); };
    const next = () => {
      const l = this.left(); more.style.display = 'none'; nm.classList.remove('on'); if (!l.length || this.s.n >= 3) { c = null; S = null; hint.style.display = 'none'; top.replaceChildren(el('div', {}, el('b', { text: l.length ? 'That’s plenty of sky for one night' : 'You’ve found every star picture for this season' }), el('span', { text: l.length ? 'You can find three a night. The others will happily wait for you.' : 'New ones will rise when the season changes.' }))); return; }
      hint.style.display = ''; c = l[0]; const r = rng(T.day * 31 + this.s.n * 7 + 5); S = { a: (r() - 0.5) * 0.5, ox: (r() - 0.5) * 0.12, ex: [], got: [], bad: [], from: null, at: null, tips: 0, glow: 0 }; for (let i = 0; i < 5; i++) for (let t = 0; t < 30; t++) { const q = [r() * 130 - 15, r() * 116 - 8]; if ([...c.p, ...S.ex].every((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 19)) { S.ex.push(q); break; } } lay(); S.fresh = performance.now(); top.innerHTML = figure(c); top.append(el('div', {}, el('b', { text: 'Find this shape' }), el('span', { text: 'Drag your paw from star to star to join them up.' })));
    };
    const near = (x, y, r = 46) => { let b = -1, bd = r; S.pt.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; b = i; } }); return b; };
    const join = (a, b) => { if (a === b || S.done) return false; const e = [a, b]; if (S.got.some((q) => same(q, e))) return true; if (c.e.some((q) => same(q, e))) { S.got.push(e); G.audio.note?.(S.got.length % 8, 'bells'); S.pulse = null; if (S.got.length === c.e.length) win(); return true; } S.bad.push({ e, t: 1 }); S.miss = (S.miss || 0) + 1; G.audio.sfx('boop', { vol: 0.5 }); if (S.miss % 3 === 0) help(); return false; };
    const help = () => { const e = c.e.find((q) => !S.got.some((z) => same(z, q))); if (e) S.pulse = e; };
    const win = () => { S.done = true; S.from = null; hint.style.display = 'none'; this.s.found[c.id] = T.day; this.s.n++; G.stamp('stars', c.id); G.stat('stars'); G.audio.sfx('sparkle'); nm.replaceChildren(c.name, el('small', { text: c.note })); nm.classList.add('on'); const l = this.left(); if (!l.length) { G.add('crystal', 1); G.sched.after(1.2, () => G.ui.toast('A little star has fallen into your pocket!', 'crystal')); } top.replaceChildren(el('div', {}, el('b', { text: 'You found it!' }), el('span', { text: `${LIST.filter((q) => this.s.found[q.id]).length} of 24 in our book` }))); more.style.display = ''; more.textContent = this.s.n < 3 && l.length ? 'Next shape' : 'Lovely'; };
    more.onclick = () => { G.audio.sfx('tap'); next(); }; hint.onclick = () => { G.audio.sfx('tap'); help(); }; const P = (e) => [e.clientX, e.clientY]; cv.addEventListener('pointerdown', (e) => { if (!S || S.done) return; const i = near(...P(e)); if (i >= 0) { if (S.tap !== undefined && S.tap !== null && S.tap !== i) { join(S.tap, i); S.tap = null; } S.from = i; S.at = P(e); S.mv = false; G.audio.sfx('tap', { vol: 0.4 }); } else S.tap = null; }); const mv = (e) => { if (!S || S.from === null || S.done) return; S.at = P(e); const i = near(...S.at, 34); if (i >= 0 && i !== S.from) { S.mv = true; if (join(S.from, i)) { if (S && !S.done) S.from = i; } else S.from = null; } }, up = () => { if (S) { if (S.from !== null && !S.mv) S.tap = S.from; S.from = null; } }; cv.addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('resize', size);
    this.test = { join, state: () => S, shape: () => c, next, close: () => bye.click() }; const line = (a, b, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); };
    const draw = () => {
      if (over) return; const w = W(), h = H(), t = performance.now() / 1000, q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#101a45'); q.addColorStop(0.62, '#2c3f86'); q.addColorStop(1, '#6a6fb4'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(190,205,255,.05)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(w * (i / 8), h * (0.62 - i * 0.055), w * 0.16, h * 0.1, -0.5, 0, 7); g.fill(); }
      for (const [x, y, r, a] of dust) { g.globalAlpha = 0.35 + 0.3 * Math.sin(t * 1.4 + a); g.fillStyle = '#dfe8ff'; g.beginPath(); g.arc(x * w, y * h, r, 0, 7); g.fill(); } g.globalAlpha = 1;
      if (S) { const k = S.done ? 1 : 0; S.glow += (k - S.glow) * 0.05; for (const e of S.got) { line(S.pt[e[0]], S.pt[e[1]], `rgba(255,217,138,${0.25 + S.glow * 0.3})`, 13); line(S.pt[e[0]], S.pt[e[1]], '#ffe7a0', 4); } for (const b of S.bad) { b.t -= 0.03; line(S.pt[b.e[0]], S.pt[b.e[1]], `rgba(160,175,230,${Math.max(0, b.t) * 0.7})`, 3); } S.bad = S.bad.filter((b) => b.t > 0); if (S.pulse) line(S.pt[S.pulse[0]], S.pt[S.pulse[1]], `rgba(255,240,190,${0.18 + 0.16 * Math.sin(t * 5)})`, 9); if (S.from !== null && S.at) line(S.pt[S.from], S.at, 'rgba(255,240,200,.6)', 3);
        S.pt.forEach(([x, y], i) => { const on = S.got.some((e) => e.includes(i)), r = 5.4 + Math.sin(t * 2 + i) * 0.8 + (S.from === i || S.tap === i ? 4 : 0) + (S.pulse?.includes(i) ? 2 + Math.sin(t * 6) * 2 : 0); const gl = g.createRadialGradient(x, y, 0, x, y, r * 4.5); gl.addColorStop(0, on ? 'rgba(255,226,150,.75)' : 'rgba(220,232,255,.55)'); gl.addColorStop(1, 'rgba(220,232,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 4.5, 0, 7); g.fill(); g.fillStyle = on ? '#fff3c4' : '#fff'; g.beginPath(); for (let j = 0; j < 10; j++) { const a = j * 0.628 - 1.57, q2 = j % 2 ? r * 0.48 : r * 1.25; g.lineTo(x + Math.cos(a) * q2, y + Math.sin(a) * q2); } g.closePath(); g.fill(); }); }
      // the hill, and two round heads looking up
      g.fillStyle = '#161d3f'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.9); g.quadraticCurveTo(w * 0.22, h * 0.76, w * 0.5, h * 0.9); g.quadraticCurveTo(w * 0.8, h * 0.99, w, h * 0.92); g.lineTo(w, h); g.fill(); const u = Math.min(w, h) * 0.05; for (const [bx, s, tl] of [[w * 0.19, 1.08, 0.1], [w * 0.19 + u * 2.5, 1, -0.12]]) { g.save(); g.translate(bx, h * 0.815); g.rotate(tl); g.scale(s, s); g.beginPath(); g.ellipse(0, u * 1.2, u * 1.25, u * 1.3, 0, 0, 7); g.fill(); g.beginPath(); g.arc(0, -u * 0.4, u, 0, 7); g.arc(-u * 0.75, -u * 1.15, u * 0.42, 0, 7); g.arc(u * 0.75, -u * 1.15, u * 0.42, 0, 7); g.fill(); g.restore(); } requestAnimationFrame(draw);
    };
    size(); next(); draw(); await new Promise((r) => { bye.onclick = () => { G.audio.sfx('close'); r(); }; }); over = true; removeEventListener('pointerup', up); removeEventListener('resize', size); box.remove(); this.box = null; this.test = null; G.audio.music?.(null); G.ui.mini?.(false); G.unlock('stars'); G.time.release('stars'); G.save();
  },
};
