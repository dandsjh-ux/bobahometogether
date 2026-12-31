// The skating game. Whenever a bear stands on ice (the pond, or anywhere along the river) a small button offers a round:
// catch the snow stars that twinkle on the ice, throw in a twirl or two, and stop whenever you like. Two players skate for one score.
import * as THREE from 'three';
import { addCSS, el, rng, rand } from '../core/util.js';
import { ico } from '../ui/ui.js';
import { halo } from './festivals/stage.js';
import { O } from '../world/buildings/shape.js';

addCSS(`#skate{left:0;right:0;margin:0 auto;width:fit-content;top:calc(14px + var(--safeT));z-index:24;padding:9px 12px 9px 20px;display:flex;gap:18px;align-items:center;pointer-events:auto;font:700 22px/1 'Baloo 2';color:var(--cocoa);animation:pop .3s}#skate .ico{width:42px;height:42px;flex:none}#skate b{font-size:28px;color:var(--berry)}#skate .btn{min-height:56px;flex:none}#skate .t{display:flex;gap:8px;align-items:center;min-width:74px}#skate .t.low{color:var(--berry)}
#twirl{right:calc(32px + var(--safeR));bottom:calc(178px + var(--safeB));width:96px;height:96px;border-radius:50%;z-index:24;background:var(--cream);box-shadow:0 6px 0 #d8bf96,0 12px 24px rgba(60,35,25,.25);pointer-events:auto;display:grid;place-items:center;transition:opacity .2s}#twirl .ico{width:60px;height:60px}#twirl:active{transform:translateY(4px)}#twirl.rest{opacity:.45}body.left #twirl{right:auto;left:calc(32px + var(--safeL))}`);
const TIME = 60, SHOW = 6, STARS = [140, 260, 380];

export default {
  id: 'skating', defaults: () => ({ best: { pond: 0, river: 0 }, day: 0, n: 0 }),
  init(G) { G.skating = this; this.G = G; this.s = G.state.skating; this.cur = null; },
  start(G) {
    G.duo.hear('skate', (d) => { const c = this.cur; if (!c || c.seed !== d.seed) return; if (d.got !== undefined) this._got(d.got, true); if (d.twirl) this._add(d.twirl, G.partner); if (d.s === 'end') this._end(); });
    G.bus.on('day', () => this._end(true)); G.bus.on('loc', () => this._pill());
  },
  /** The ice this bear is standing on: 'pond' | 'river' | 'mountain' | null */
  ice() { const G = this.G, P = G.player; if (G.world.surface(P.pos.x, P.pos.z) !== 'ice') return null; return G.world.loc === 'mountain' ? 'mountain' : G.world.loc !== 'out' ? null : P.pos.x > 0 ? 'pond' : 'river'; },
  /** The next star, always on the same ice and always the same for both players. */
  _spot(c, r, last) {
    const G = this.G, W = G.world, g = W.gridOf(W.loc), good = (x, z) => W.surface(x, z) === 'ice' && [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([a, b]) => g.isFree(x + a, z + b)); for (let i = 0; i < 260; i++) { const a = r() * 6.283, d = 3.2 + r() * 7 + i * 0.03, x = last.x + Math.cos(a) * d, z = last.z + Math.sin(a) * d; if (good(x, z)) return { x, z }; } return { x: last.x, z: last.z };
  },
  /** Start a round. joined: the other player asked us. */
  async play(q, joined) {
    const G = this.G, P = G.player, D = G.duo; if (this.cur || this.asking || G.locked) return; let both = false, data = q;
    if (!joined) { const where = this.ice(); if (!where) return; data = { seed: 1 + Math.floor(rand() * 1e9), x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2), loc: G.world.loc, where }; if (D.near(26)) { this.asking = true; this._pill(); try { both = !!(await G.mate.along('skate', data, `${P.name} is starting a skating game. Will you skate too?`, 'iceskate', 9, { wait: `Is ${D.name} skating too?`, alone: 'Skate alone' })); } finally { this.asking = false; } if (this.cur) return; if (!this.ice()) return this._pill(); } } else both = true;
    if (data.loc !== G.world.loc) return; if (joined && G.world.surface(P.pos.x, P.pos.z) !== 'ice') { const s = G.world.gridOf(data.loc).nearestFree(data.x + 0.9, data.z + 0.3, 4) || data; P.place(s.x, s.z, P.heading, data.loc); }
    const c = (this.cur = { ...data, both, host: !joined, t: TIME, score: 0, stars: 0, twirls: 0, run: 0, off: 0, got: new Set(), list: [], r: rng(data.seed), last: { x: data.x, z: data.z }, meshes: new Map(), rest: 0 }); if (!this.geo) this._make(); this._fill(); this._pill(); G.audio.sfx('bell'); G.audio.music('festival');
    this.tw?.remove(); this.tw = el('button', { id: 'twirl', 'aria-label': 'Twirl', onpointerdown: (e) => { e.stopPropagation(); e.preventDefault(); this.twirl(); } }, ico('twirl')); G.ui.root.append(this.tw); this.key = G.input.capture({ key: (e) => { if (e.code !== 'Space' || !this.cur) return false; e.preventDefault(); this.twirl(); return true; } });
    P.say(c.both ? '[excited] Ready, steady, skate!' : '[excited] Let’s catch those snow stars!', { dur: 2.2 }); G.ui.tip('skategame', 'Glide over the twinkling stars to catch them. The golden ones are worth more, and so is a nice twirl!');
  },
  _make() {
    const k = (gold) => { const s = new THREE.Shape(); O.star(0.34).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }); g.translate(0, 0, -0.05); const m = new THREE.MeshLambertMaterial({ color: gold ? '#ffcf3f' : '#a9e1ff', emissive: gold ? '#c07a00' : '#2f8fd0', emissiveIntensity: 0.55 }); return { g, m }; }; this.geo = [k(false), k(true)];
  },
  _fill() {
    const G = this.G, c = this.cur, grp = G.world.locs[c.loc]?.group || G.world.out; while (c.list.length < c.got.size + SHOW) { const i = c.list.length, p = this._spot(c, c.r, c.last); c.last = p; c.list.push({ i, ...p, gold: c.r() < 0.17 }); }
    for (const s of c.list) if (!c.got.has(s.i) && !c.meshes.has(s.i)) { const k = this.geo[s.gold ? 1 : 0], m = new THREE.Mesh(k.g, k.m); m.position.set(s.x, G.world.height(s.x, s.z, c.loc) + 0.62, s.z); m.castShadow = true; m.add(halo(s.gold ? '#ffd76a' : '#aee6ff', 1.3, 0.5)); m.userData.t = -s.i * 0.05; m.scale.setScalar(0.01); grp.add(m); c.meshes.set(s.i, m); }
  },
  _got(i, theirs) { const c = this.cur, s = c?.list[i]; if (!s || c.got.has(i)) return; c.got.add(i); const m = c.meshes.get(i); c.meshes.delete(i); if (m) { const y = m.position.y; this.G.sched.tween(0.32, (k) => { m.position.y = y + k * 1.1; m.scale.setScalar(1 - k * 0.98); }).then(() => m.removeFromParent()); } c.stars++; c.run++; this.G.audio.sfx(s.gold ? 'sparkle' : 'pop', { rate: 1 + Math.min(8, c.run) * 0.05, vol: theirs ? 0.4 : 0.8 }); this._add(s.gold ? 30 : 10, theirs ? this.G.partner : this.G.player); this._fill(); },
  _add(n, who) { const c = this.cur; if (!c) return; c.score += n; if (this.num) { this.num.textContent = c.score; } if (who) { const v = this.G.input.screen(who.pos.x, who.pos.y + 1.5, who.pos.z); if (v.front !== false) { const f = el('div', { text: '+' + n, style: { position: 'fixed', left: v.x + 'px', top: v.y + 'px', font: "800 28px/1 'Baloo 2'", color: '#fff', textShadow: '0 2px 0 #4a7fb5,0 0 8px #4a7fb5', transition: 'transform .8s,opacity .8s', zIndex: 23, pointerEvents: 'none' } }); this.G.ui.root.append(f); requestAnimationFrame(() => { f.style.transform = 'translate(-50%,-60px)'; f.style.opacity = 0; }); setTimeout(() => f.remove(), 900); } } },
  /** Round and round on one skate. It counts when the bear is on the ice and has had its breath back. */
  twirl() {
    const G = this.G, c = this.cur, P = G.player; if (!c || c.rest > 0 || this.ice() === null || G.locked) return; c.rest = 3.2; c.twirls++; this.tw?.classList.add('rest'); const n = P.vel > 3 ? 20 : 12; G.audio.sfx('whoosh', { vol: 0.6 }); G.sched.tween(0.85, (k) => { P.spin = k * 12.566; }, (t) => 1 - (1 - t) ** 2).then(() => { P.spin = 0; }); this._add(n, P); if (c.both) G.duo.send('skate', { seed: c.seed, twirl: n }); if (!c.both && G.partner.loc === P.loc && G.partner.vel > 0.5) G.sched.after(0.3, () => G.sched.tween(0.85, (k) => { G.partner.spin = k * 12.566; }).then(() => { G.partner.spin = 0; }));
  },
  /** The strip at the top: the way in, and the way out again. */
  _pill() {
    const G = this.G, c = this.cur; this.pill?.remove(); this.pill = this.num = this.clock = null; if (!c) { this.tw?.remove(); this.tw = null; }
    if (c) this.pill = el('div.felt', { id: 'skate', onpointerdown: (e) => e.stopPropagation() }, ico('iceskate'), (this.num = el('b', { text: c.score })), (this.clock = el('span.t', { text: '' })), el('button.btn.plain', { text: 'Stop', onclick: () => { if (c.both) G.duo.send('skate', { seed: c.seed, s: 'end' }); this._end(); } }));
    else if (this.on && !this.asking) this.pill = el('div.felt', { id: 'skate', onpointerdown: (e) => e.stopPropagation() }, ico('iceskate'), el('span', { text: 'Skating game' }), el('button.btn', { text: 'Start', onclick: () => { G.audio.sfx('tap'); this.play(); } })); else return; G.ui.root.append(this.pill);
  },
  async _end(quiet) {
    const G = this.G, c = this.cur; if (!c) return; this.cur = null; for (const m of c.meshes.values()) m.removeFromParent(); this.key?.(); this.key = null; G.player.spin = 0; G.audio.music(null); this._pill(); if (quiet || c.score < 10) return;
    const n = STARS.filter((q) => c.score >= q * (c.both ? 1.35 : 1)).length, w = c.where === 'mountain' ? 'river' : c.where, best = c.score > (this.s.best[w] || 0); if (best) this.s.best[w] = c.score; let pay = 0;
    if (this.s.day !== G.time.day) { this.s.day = G.time.day; this.s.n = 0; } pay = Math.max(5, Math.round((10 + Math.min(60, c.score / 6) + n * 10) / (1 + this.s.n * 0.8))); if (c.host || !G.duo.live) { this.s.n++; G.earn(pay, 'Skating'); } G.stat('skategames'); G.player.play('cheer', { dur: 1.6 });
    await G.ui.card({ icon: 'iceskate', title: ['What a lovely glide!', 'Beautiful skating!', 'You two are flying!', 'Stars of the ice!'][n], text: `${c.score} points, with ${c.stars} snow stars and ${c.twirls} ${c.twirls === 1 ? 'twirl' : 'twirls'}. ${best ? 'That is your best ever here! ' : `Your best here is ${this.s.best[w]}. `}${pay} buttons for the jar.`, button: 'Wonderful!' }); G.save();
  },
  update(G, dt) {
    const c = this.cur; if ((this.t = (this.t || 0) + dt) > 0.25) { this.t = 0; const on = !!this.ice() && !G.locked && !G.ui.busy && !G.ui.wins.length && !G.player.busy && G.story?.s.step === 'free' && !G.fishing?.on; if (on !== this.on) { this.on = on; if (!c) this._pill(); } }
    if (!c) return; if (G.world.loc !== c.loc) return void this._end(); const P = G.player, busy = G.locked && !c.both; if (busy) return; const easy = G.state.settings.noTiming;
    c.rest = Math.max(0, c.rest - dt); if (!c.rest) this.tw?.classList.remove('rest'); if (!easy) c.t -= dt; const txt = easy ? `${c.stars} of 20` : `${Math.max(0, Math.ceil(c.t))} s`; if (this.clock && this.clock.textContent !== txt) { this.clock.textContent = txt; this.clock.classList.toggle('low', !easy && c.t < 10); }
    for (const [i, m] of c.meshes) { m.userData.t += dt; const k = Math.min(1, Math.max(0.01, m.userData.t * 3)); m.scale.setScalar(k); m.rotation.y += dt * 1.8; const s = c.list[i]; m.children[0].material.opacity = 0.42 + 0.14 * Math.sin(m.userData.t * 4); for (const a of c.both ? [P] : [P, G.partner]) if (a.loc === c.loc && Math.hypot(a.pos.x - s.x, a.pos.z - s.z) < 0.95) { this._got(i, a !== P); if (c.both) G.duo.send('skate', { seed: c.seed, got: i }); break; } }
    c.off = this.ice() ? 0 : c.off + dt; if (c.off > 7) return void this._end(); if (c.t <= 0 || (easy && c.stars >= 20)) { if (c.both && c.host) G.duo.send('skate', { seed: c.seed, s: 'end' }); this._end(); }
  },
};
