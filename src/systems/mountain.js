// The Snowy Mountain. In winter the river freezes, and bears can skate right up it to the foot of the mountain. There is the Tumble Run
// (mountain/course.js), an old mine to dig in with the hoe, and a pond deep in the cave where fish live that nobody has ever seen in the valley.
import * as THREE from 'three';
import { addCSS, clamp, lerp, rand } from '../core/util.js';
import { U } from '../gfx/kit.js';
import { item, MINED } from '../data/items.js';
import { Shape, TOWN } from '../world/buildings/shape.js';
import { sign, lantern } from '../world/buildings/parts.js';
import { LIGHTS } from './festivals/stage.js';
import { Foot, SOUTH, MINE, GATE, FIRE, mid } from './mountain/foot.js';
import { Cave, DOOR, KINDS, pondDist } from './mountain/cave.js';
import { run } from './mountain/course.js';

addCSS(`.tr-n{display:inline-flex;align-items:center;gap:6px;vertical-align:middle}.tr-n svg,.tr-n .ico{width:34px;height:34px}.tr-n b{font-size:26px;min-width:32px;text-align:left}.tr-bar{display:inline-block;position:relative;width:190px;height:16px;border-radius:9px;background:var(--cream3);margin:0 26px 0 16px;vertical-align:middle}.tr-bar i{display:block;height:100%;border-radius:9px;background:var(--leaf)}.tr-bar em{position:absolute;right:-24px;top:-13px;width:40px;height:40px}.tr-bar em svg{width:40px;height:40px}`);
const NORTH = { x: -55.35, z: 1.7 }, BITES = 8, _a = new THREE.Color(), _b = new THREE.Color();
/** The light through a winter's day: [minute, name of a stage light]. */
const HOURS = [[0, 'night'], [330, 'night'], [400, 'gold'], [510, 'winter'], [930, 'winter'], [1040, 'gold'], [1120, 'dusk'], [1230, 'night'], [1560, 'night']];
const CAVE = { sun: '#ffe2bd', si: 1.15, dir: [5, 16, 9], sky: '#c9c2ff', ground: '#7a6a9c', hi: 1.75, fog: '#1d1830', near: 26, far: 70, night: 1 };

export default {
  id: 'mountain', defaults: () => ({ told: {}, day: 0, got: [], fish: { day: 0, n: 0 }, run: { day: 0, n: 0 }, best: 0, wins: 0 }),
  init(G) {
    G.mountain = this; this.G = G; this.s = G.state.mountain; this.t = 0; const F = (this.foot = new Foot(G)), C = (this.cave = new Cave(G)), W = G.world, out = () => { U.uSnow.value = G.land.snowOn(G.time.day); };
    W.addLocation('mountain', { group: F.group, grid: F.grid, height: (x, z) => F.height(x, z), surface: (x, z) => F.surface(x, z), y: 0, ownLight: true, air: 0.35, camera: { min: 4, max: 15, dist: 10, pitch: 0.42, pmin: 0.1, pmax: 1.2 }, onEnter: () => { F.build(); this.light(); }, onExit: out });
    W.addLocation('mine', { group: C.group, grid: C.grid, height: (x, z) => C.height(x, z), surface: () => 'path', y: 0, ownLight: true, air: 0.06, camera: { min: 6, max: 13, dist: 10.5, pitch: 0.82, pmin: 0.6, pmax: 1.15, yaw: [-0.55, 0.55] }, onEnter: () => { C.build(); C.show(); this.light(); }, onExit: out });
  },
  start(G) {
    const W = G.world, F = this.foot, C = this.cave, open = () => G.open('mountain') && !!G.land?.river; F.build(); F.group.visible = G.world.loc === 'mountain';
    W.addSpot({ id: 'mt_up', x: NORTH.x, z: NORTH.z, r: 3, h: 1.7, priority: 2, icon: 'mountain', label: 'Skate up the river', when: open, act: () => this.up() });
    W.addSpot({ id: 'mt_home', loc: 'mountain', x: mid(SOUTH - 2.5), z: SOUTH - 2.5, r: 3, h: 1.6, priority: 2, icon: 'home', label: 'Back to the wood', act: () => this.down() });
    W.addSpot({ id: 'mt_mine', loc: 'mountain', x: MINE.x + 0.5, z: MINE.z + 1.5, r: 2.4, h: 2, icon: 'mine', label: 'Into the mine', act: () => W.enter('mine', DOOR.x, DOOR.z - 1, Math.PI) });
    W.addSpot({ id: 'mt_run', loc: 'mountain', x: GATE.x, z: GATE.z + 1.3, r: 2.6, h: 2, icon: 'treasure', label: 'The Tumble Run', act: () => this.gate() });
    W.addSpot({ id: 'mt_fire', loc: 'mountain', x: FIRE.x, z: FIRE.z - 1.2, r: 1.6, h: 1.4, icon: 'fire', label: 'Warm your paws', act: () => this.warm() });
    W.addSpot({ id: 'mine_out', loc: 'mine', x: DOOR.x, z: DOOR.z, r: 1.8, h: 1.6, icon: 'mountain', label: 'Outside', act: () => W.enter('mountain', MINE.x + 0.8, MINE.z + 2.4, 0.3) });
    W.addSpot({ id: 'mine_pond', loc: 'mine', x: C.pool.spot.x, z: C.pool.spot.z, r: 2.4, h: 1.4, priority: 1, icon: 'rod', label: () => (this.bites() ? 'Fish' : 'All quiet'), act: () => (this.bites() ? G.fishing.cast('cave') : G.player.say('[think] The fish have gone down deep. They’ll be back tomorrow.')) });
    G.bus.on('shared', (p) => { if (!p.some((q) => q.startsWith('mountain.'))) return; if (p.some((q) => q.startsWith('mountain.day'))) this.fresh(); else for (const n of C.nodes) if (this.s.got.includes(n.id)) this._gone(n); });
    G.bus.on('day', () => { this.fresh(); this._home(); this._board(); }); this._board(); G.bus.on('awake', () => this._call()); G.bus.on('loc', () => { this.asked = 0; }); this.fresh(); G.sched.after(4, () => this._call());
  },
  morning(G, news, { newSeason } = {}) { if (newSeason && G.time.season === 3) news?.push?.({ icon: 'mountain', text: 'The river has frozen all the way up to the Snowy Mountain.' }); },
  /** A board by the bridge in the wood, only there while the river is frozen. */
  _board() { const G = this.G, on = G.time.season === 3 && G.open('mountain'), g = G.world.grid, at = { x: -52.3, z: 26.6 }; if (!this.board) { const k = new Shape(); k.beam([0, 0, -0.05], [0, 2.3, -0.05], 0.17, { color: '#7a5232' }); sign(k, 'to_mountain', { y: 1.35, w: 2.5, back: true }); lantern(k, { x: 0, y: 2.3, z: -0.05 }); this.board = k.mesh(); this.board.position.set(at.x, G.world.height(at.x, at.z, 'out'), at.z); this.board.rotation.y = 0.25; G.world.out.add(this.board); } if (on !== this.board.up) { this.board.up = this.board.visible = on; if (on) g.block('mt_board', { x: at.x, z: at.z, r: 0.4 }); else g.unblock('mt_board'); } },
  /** The saved home always finds the bears down in the valley. */
  beforeSave(G) { for (const id of ['bo', 'ba']) { const b = G.state.bears[id]; if (b.loc === 'mountain' || b.loc === 'mine') Object.assign(b, { x: NORTH.x, z: NORTH.z + 1, face: 0, loc: 'out' }); } },
  // ------------------------------------------------------------ there and back
  async up() {
    const G = this.G; if (this.moving || G.world.loc !== 'out') return; this.moving = true; try { await G.world.enter('mountain', mid(SOUTH - 4), SOUTH - 4, Math.PI); if (this.looked !== G.time.day) { this.looked = G.time.day; G.lock('peak'); try { await G.cam.shot({ x: 2, y: 13, z: 6, yaw: 0, pitch: 0.06, dist: 44 }, 2.4); await G.sched.wait(1.6); } finally { G.cam.release(); G.unlock('peak'); G.cam.limits(G.world.locs.mountain.camera); } } G.ui.tip('mountain', 'Follow the lamps up the river. The mountain is straight ahead!'); } finally { this.moving = false; }
  },
  async down() { const G = this.G; if (this.moving || G.world.loc !== 'mountain') return; this.moving = true; try { await G.world.enter('out', NORTH.x, NORTH.z + 1.6, 0); } finally { this.moving = false; } },
  /** When the ice melts, nobody is left up there. */
  _home() { const G = this.G; if (G.time.season === 3 || !['mountain', 'mine'].includes(G.world.loc)) return; G.world.enter('out', -50, 14, 0, { fade: false }); },
  warm() { const G = this.G, P = G.player; P.faceTo(FIRE.x, FIRE.z); P.play('sit', { dur: 3 }); P.say(rand.pick(['[happy] Ooh, that’s lovely. My paws were icicles.', '[love] A warm fire, a big mountain, and you.', '[happy] I can feel my toes again! All of them!'])); G.stat('warmed'); },
  // ------------------------------------------------------------ light and weather
  light() {
    const G = this.G, loc = G.world.loc, l = G.light; if (!l || (loc !== 'mountain' && loc !== 'mine')) return; const mine = loc === 'mine', m = G.time.min; let i = 0; while (i < HOURS.length - 2 && HOURS[i + 1][0] < m) i++; const A = mine ? CAVE : LIGHTS[HOURS[i][1]], B = mine ? CAVE : LIGHTS[HOURS[i + 1][1]], k = mine ? 0 : clamp((m - HOURS[i][0]) / (HOURS[i + 1][0] - HOURS[i][0])), n = (q) => lerp(A[q], B[q], k), c = (o, q) => o.copy(_a.set(A[q]).lerp(_b.set(B[q]), k)), P = G.cam.taken || G.cam.pos;
    l.sun.visible = true; c(l.sun.color, 'sun'); l.sun.intensity = n('si'); c(l.hemi.color, 'sky'); c(l.hemi.groundColor, 'ground'); l.hemi.intensity = n('hi') * (mine ? 1 : 1.06); const d = [0, 1, 2].map((j) => lerp(A.dir[j], B.dir[j], k)), L = Math.hypot(...d); const tx = Math.round(P.x), tz = Math.round(P.z - 3); l.sun.target.position.set(tx, 0, tz); l.sun.position.set(tx + (d[0] / L) * 40, (d[1] / L) * 40, tz + (d[2] / L) * 40); l.sun.target.updateMatrixWorld(); l.sun.shadow.intensity = 0.8;
    const s = G.scene; c((this.bg ??= new THREE.Color()), 'fog'); s.background = this.bg; if (s.fog) { s.fog.color.copy(this.bg); s.fog.near = mine ? 26 : 38; s.fog.far = mine ? 70 : 190; } U.uNight.value = n('night'); U.uSnow.value = mine ? 0 : 1; U.uWet.value = 0; U.uWind.value = 0.3; this.dark = n('night');
  },
  // ------------------------------------------------------------ the mine
  fresh() { const s = this.s, T = this.G.time; if (s.day !== T.day) { s.day = T.day; s.got = []; } const W = this.G.world; for (const n of this.cave.nodes) W.removeSpot('mt_' + n.id); this.cave.fill(s.got); for (const n of this.cave.nodes) if (!n.gone) W.addSpot({ id: 'mt_' + n.id, loc: 'mine', x: n.x, z: n.z, r: 1.7, h: 1.3, icon: KINDS[n.kind].icon, label: KINDS[n.kind].label, when: () => !this.digging, act: () => this.dig(n) }); },
  _gone(n) { this.cave.gone(n); this.G.world.removeSpot('mt_' + n.id); },
  /** What comes out: settled by the day and the place, so nobody can be unlucky twice by trying again. */
  loot(n) {
    const r = this.G.dayRng('loot' + n.id), more = this.G.farm.toolLevel('hoe') >= 2 ? 1 : 0; if (n.kind === 'rock') return [['stone', 2 + r.int(0, 2) + more], ...(r() < 0.35 ? [['ore', 1]] : []), ...(r() < 0.12 ? [['fossil', 1]] : [])]; if (n.kind === 'ore') return [['ore', 2 + r.int(0, 1) + more], ...(r() < 0.35 ? [['silverore', 1]] : [])];
    if (n.kind === 'crystal') return [[r.pick(['crystal', 'crystal', 'rosequartz', 'amethyst']), 1 + (r() < 0.35 ? 1 : 0) + (more && r() < 0.5 ? 1 : 0)]]; if (n.kind === 'mound') return [r() < 0.62 ? ['oldcoin', 1 + r.int(0, 2)] : ['fossil', 1], ['stone', 1]]; const q = r(); return [[q < 0.2 ? 'icediamond' : q < 0.6 ? 'moonstone' : 'sunstone', 1]];
  },
  async dig(n) {
    const G = this.G, P = G.player, s = this.s; if (this.digging || n.gone || s.got.includes(n.id)) return; this.digging = true; G.lock('dig'); try {
      await P.faceTo(n.x, n.z, 0.15); const hits = Math.max(1, 3 - Math.floor((G.farm.toolLevel('hoe') + 1) / 2)); for (let i = 0; i < hits; i++) { P.play('hoe', { dur: 0.62 }); await G.sched.wait(0.36); if (n.gone) { P.say(`[laugh] Oh! ${G.partner.name} got there first.`); return; } G.audio.sfx(i === hits - 1 ? 'rockbreak' : 'dig', { vol: 0.8, rate: 0.95 + i * 0.12 }); this._chips(n); const m = n.mesh; if (m) G.sched.tween(0.22, (e, k) => { m.scale.set(1 + 0.08 * Math.sin(k * 3.14), 1 - 0.14 * Math.sin(k * 3.14), 1 + 0.08 * Math.sin(k * 3.14)); }); await G.sched.wait(0.3); }
      if (s.got.includes(n.id)) return; s.got.push(n.id); this._gone(n); let first = null; for (const [id, k] of this.loot(n)) { G.add(id, k); if (id === 'ore' || id === 'crystal' || MINED.includes(id)) { if (G.stamp('mine', id)) first = id; } } G.stat('mined'); G.audio.sfx('pickup'); G.bus.emit('mine', n.kind); if (first || n.kind === 'glimmer') { G.audio.sfx('sparkle'); P.play('cheer', { dur: 1.1 }); if (first) P.say(`[excited] ${item(first).name}! Look how it shines!`); } if (s.got.length >= this.cave.nodes.length) G.sched.after(1.2, () => G.ui.toast('You’ve dug up everything! There will be more tomorrow', 'mine')); G.save();
    } finally { P.idle(); G.unlock('dig'); this.digging = false; }
  },
  _chips(n) { const G = this.G, N = 12, g = new THREE.BufferGeometry(), A = new Float32Array(N * 3), V = []; for (let i = 0; i < N; i++) { A.set([n.x, 0.7, n.z], i * 3); const a = rand() * 6.28; V.push([Math.cos(a) * (0.6 + rand() * 1.6), 2 + rand() * 2.4, Math.sin(a) * (0.6 + rand() * 1.6)]); } g.setAttribute('position', new THREE.BufferAttribute(A, 3)); const m = new THREE.Points(g, new THREE.PointsMaterial({ color: { rock: '#b9b3cc', ore: '#ffb46a', crystal: '#e6c9ff', mound: '#c9a17c', glimmer: '#fff0b0' }[n.kind], size: 0.13 })); m.frustumCulled = false; this.cave.group.add(m); let t = 0; G.sched.tween(0.9, (k) => { const dt = k * 0.9 - t; t = k * 0.9; for (let i = 0; i < N; i++) { V[i][1] -= 9 * dt; A[i * 3] += V[i][0] * dt; A[i * 3 + 1] = Math.max(0.04, A[i * 3 + 1] + V[i][1] * dt); A[i * 3 + 2] += V[i][2] * dt; } g.attributes.position.needsUpdate = true; }, (k) => k).then(() => { m.removeFromParent(); g.dispose(); m.material.dispose(); }); },
  // ------------------------------------------------------------ the cave pond (see fishing.js)
  get pool() { return this.cave.pool; },
  waterAt(x, z) { return this.G.world.loc === 'mine' && pondDist(x, z) < 0 ? 'cave' : null; },
  bites() { const f = this.s.fish; return f.day === this.G.time.day ? Math.max(0, BITES - f.n) : BITES; },
  bitten() { const f = this.s.fish; if (f.day !== this.G.time.day) { f.day = this.G.time.day; f.n = 0; } f.n++; if (!this.bites()) this.G.sched.after(2.5, () => this.G.ui.toast('The cave pond has gone quiet until tomorrow', 'mine')); },
  // ------------------------------------------------------------ the Tumble Run
  gate() {
    const G = this.G, s = this.s, n = s.run.day === G.time.day ? s.run.n : 0, w = G.ui.window({ title: 'The Tumble Run', icon: 'mountain', width: 660, body: (b) => { b.innerHTML = `<p style="font-size:20px;line-height:1.4;margin:0 0 10px">Run all the way up the mountain! Lean left and right to dodge, and jump over whatever is in the way. The track is different every single time, and there is always a treasure chest at the top.</p><p style="font-size:19px;margin:0;color:var(--cocoa2)">${n ? 'You have already found today’s big treasure. There is still a little something in the chest each time.' : 'Today’s big treasure is still waiting!'}${s.best ? ` Your best so far is ${s.best} stars.` : ''}</p>`; }, foot: Object.assign(document.createElement('button'), { className: 'btn', textContent: 'Off we go!', onclick: () => { w.close(); this.course(); } }) });
  },
  async course(q, joined) {
    const G = this.G; if (this.running) return; this.running = true; try {
      let both = !!joined, host = !joined; const d = q || { seed: 1 + Math.floor(rand() * 1e9) }; if (!joined && G.duo.near(40)) { const a = await G.mate.along('course', d, `${G.player.name} is off to run the Tumble Run. Will you come too?`, 'mountain', 14, { wait: `Is ${G.duo.name} coming too?`, alone: 'Go alone' }); both = !!a; }
      if (G.locked) return; const res = await run(G, { seed: d.seed, both }); if (!res) return; const s = this.s, n = s.run.day === G.time.day ? s.run.n : 0, first = !n, r = G.dayRng('chest' + n), stars = res.stars + (res.theirs || 0), base = first ? 150 : Math.max(20, 60 - n * 12), pay = base + Math.min(first ? 120 : 40, Math.round(stars * (first ? 2.5 : 0.8))) + (res.bumps ? 0 : first ? 30 : 10), gem = first ? (s.wins ? r.pick(['amethyst', 'rosequartz', 'moonstone', 'sunstone', 'silverore', 'pixiedust']) : 'icediamond') : r() < 0.3 ? 'crystal' : null;
      const best = res.stars > s.best; if (best) s.best = res.stars; if (host || !G.duo.live) { s.run = { day: G.time.day, n: n + 1 }; s.wins++; G.earn(pay, 'Treasure'); if (gem) G.add(gem, 1, { quiet: true }); } if (gem && MINED.includes(gem)) G.stamp('mine', gem); G.stat('climbs'); G.bus.emit('course', res); G.save();
      await G.ui.card({ icon: 'treasure', title: res.bumps ? res.name : 'Not a single bump!', text: `${pay} buttons were in the chest${gem ? `, and ${/^[AEIOU]/i.test(item(gem).name) ? 'an' : 'a'} ${item(gem).name.toLowerCase()}` : ''}! You caught ${res.stars} of ${res.all} stars${res.theirs ? `, and ${G.duo.name} caught ${res.theirs}` : ''}.${best ? ' That’s your best yet!' : ''}`, button: 'Hooray!' }); G.player.say(rand.pick(['[excited] Again! Can we do it again?', '[laugh] There is snow in my ears.', '[proud] We ran up a whole mountain!']), { dur: 3 });
    } finally { this.running = false; }
  },
  // ------------------------------------------------------------ the news
  /** On a winter morning Nori comes up to each player and tells them about the mountain. Said once on every device. */
  _call() { const G = this.G; this.due = G.time.season === 3 && G.open('mountain') && !this.s.told[G.who]; this.dueT = 0; },
  async _tell() {
    const G = this.G, P = G.player, p = G.partner, a = G.people?.actor?.('nori'); if (!a || this.telling) return; this.telling = true; this.due = false; const g = G.world.gridOf('out'), side = p.loc === 'out' && p.pos.x > P.pos.x && p.distTo(P) < 6 ? -1 : 1, from = g.nearestFree(P.pos.x + 6.5 * side, P.pos.z + 3.5, 6) || P.pos; let ok = false;
    try {
      a.stop(); a.busyStory = true; a.place(from.x, from.z, 0, 'out'); a.hidden = false; G.audio.sfx('frog'); a.say('[excited] Coo-ee! Bears! Wait for me!', { dur: 2.4 }); G.ui.emote(P, 'surprise', 1.2); for (let i = 0; i < 14 && a.distTo(P) > 1.9; i++) { a.walkTo(P.pos.x + 1.1 * side, P.pos.z + 0.6, { speed: 4.4, near: 0.5 }); await G.sched.wait(0.4); if (P.loc !== 'out') return; } a.stop(); let w = 0; while ((G.locked || G.ui.busy) && w < 20) { await G.sched.wait(0.3); w += 0.3; } if (P.loc !== 'out') return; if (a.distTo(P) > 3) { const n = g.nearestFree(P.pos.x + 1.4 * side, P.pos.z + 0.6, 3); if (n) a.place(n.x, n.z, 0, 'out'); }
      G.lock('nori'); G.time.hold('nori'); try { a.faceTo(P, 0.2); await P.faceTo(a, 0.2); if (!p.remote && p.loc === 'out' && p.distTo(P) < 8) p.faceTo(a); const lines = ['[excited] Have you seen? The river has frozen solid, all the way up through Whispering Wood!', '[happy] If you put your paws on the ice you can skate north, right up to the foot of the Snowy Mountain.', '[surprised] There’s a tumbling, bumbling track up there that’s never the same twice, with a treasure chest at the very top.', '[wink] And there’s an old mine, too. Take your hoe! Something new turns up in the rocks every single day.', '[love] They do say there’s a pond deep in the cave, with fish that nobody in the valley has ever caught. Not even me.', '[happy] The ice melts in spring, so don’t leave it too long. Off you hop!'];
        await a.talk(lines); ok = true; this.s.told[G.who] = G.time.day; G.save(); G.audio.sfx('sparkle'); G.ui.toast('The Snowy Mountain is open! Skate north along the river in Whispering Wood', 'mountain'); G.people.addFriend('nori', 10); G.story?.point?.({ x: -54.5, z: 24 }, 16); } finally { G.unlock('nori'); G.time.release('nori'); }
    } finally { this.telling = false; if (!ok) { this.due = true; this.dueT = -8; } if (ok) { a.busyStory = true; a.play('wave', { dur: 1.2 }); await G.sched.wait(1.2); await Promise.race([a.walkTo(from.x + 2 * side, from.z + 3, { speed: 3.4 }), G.sched.wait(4)]); a.stop(); } a.busyStory = false; G.people?.resume?.('nori'); }
  },
  update(G, dt) {
    const loc = G.world.loc, P = G.player; this.t += dt; if (loc === 'mountain') { this.light(); this.foot.update(dt, this.t, this.dark, G.camera.position.clone().lerp(P.pos, 0.6)); if (!this.moving && P.pos.z > SOUTH - 0.9 && P.vel > 1 && Math.cos(P.heading) > 0.5) this.down(); } else if (loc === 'mine') { this.light(); this.cave.update(dt, this.t); if (!this.minetip) { this.minetip = 1; G.ui.tip('mine', 'Stand by a lump of rock and dig it out with the hoe. Tomorrow there will be new ones.'); } }
    else if (loc === 'out' && P.pos.x < -50 && P.pos.z < 1.1 && P.vel > 1.5 && Math.cos(P.heading) < -0.5 && !this.moving && !G.locked && !G.skating?.cur && G.open('mountain') && G.land?.river && G.world.surface(P.pos.x, P.pos.z) === 'ice') this.up();
    if (this.due && loc === 'out' && !G.locked && !G.ui.busy && !G.ui.wins.length && !P.busy && G.story?.s.step === 'free' && !G.skating?.cur && !G.time.holds?.size) { if ((this.dueT += dt) > 2.2) this._tell(); } else if (this.due && loc !== 'out' && loc.startsWith('h_') && !G.locked && !this.knock) { this.knock = G.time.day; G.sched.after(5, () => { if (this.due && G.world.loc.startsWith('h_')) { G.audio.sfx('knock'); G.ui.toast('Somebody is waiting for you outside', 'nori'); } }); }
  },
};
