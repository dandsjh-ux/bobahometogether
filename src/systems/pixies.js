// The little people of Whispering Wood. On some days one of them is about, floating between the trees, and has a present for whoever says hello.
import * as THREE from 'three';
import { Kit, MAT } from '../gfx/kit.js';
import { ZONES } from '../world/layout.js';
import { brookDist } from '../world/ground.js';
import { pathDist } from '../world/land/plan.js';
import { item } from '../data/items.js';
import { halo } from './festivals/stage.js';

/** hat, dress, wings, light; hello: the first time you meet; again: afterwards */
const LIST = [
  { id: 'blossom', name: 'Petal', season: 0, col: ['#f28fb0', '#fbc3d4', '#fff1f6', '#ffc2dc'], hello: ['Oh! You can see me? Hardly anybody ever looks up!', 'I am Petal. I paint the edges of the primroses. It takes ages.'], again: ['Hello again, big paws! Mind the bluebells.', 'I have been sitting on your head since the gate.'] },
  { id: 'dew', name: 'Dewdrop', season: 0, col: ['#7cc4a6', '#c9efdc', '#effff8', '#b8ffe0'], hello: ['Shh! I am hanging up the dew, and it falls off if you shout.', 'They call me Dewdrop. You two smell of toast. I like it.'], again: ['You came back! And you walked so quietly this time.', 'One drop on every leaf. Only nine thousand to go.'] },
  { id: 'glow', name: 'Ember', season: 1, col: ['#f5a93a', '#ffe07a', '#fff8d6', '#ffe89a'], hello: ['Look at me! No, wait, look at me now! I can do a loop!', 'I am Ember. I teach the fireflies how to switch on.'], again: ['Catch me! You very nearly did!', 'The new fireflies are terrible at it. They are so sweet, though.'] },
  { id: 'thistle', name: 'Thistledown', season: 1, col: ['#a583d6', '#d9c6f5', '#f8f0ff', '#dcc2ff'], hello: ['Oh, hello. I was only resting my wings on a bit of wind.', 'Thistledown is my name. I go wherever the breeze goes.'], again: ['The wind said that you were coming.', 'Hammocks. You bears had one very good idea.'] },
  { id: 'leaf', name: 'Russet', season: 2, col: ['#c4602f', '#f0a04b', '#ffe6c2', '#ffc27a'], hello: ['Whoops! I thought that you were a very large conker!', 'Russet, at your service. I choose which leaf falls next.'], again: ['This one next, I think. No. This one.', 'Kick the leaves about as much as you like. I will only drop more.'] },
  { id: 'acorn', name: 'Nutkin', season: 2, col: ['#8a6a3c', '#c9d17a', '#f8f6d0', '#eaf29a'], hello: ['Have you seen an acorn? About this big. It was my hat.', 'Oh! I am wearing it. I am Nutkin, by the way.'], again: ['Still got my hat, look!', 'I know where the squirrels hid theirs. They do not.'] },
  { id: 'frost', name: 'Flurry', season: 3, col: ['#8fbce8', '#cdebfb', '#f1faff', '#cfeaff'], hello: ['You are so warm! Can I hover near your ears for a bit?', 'I am Flurry. I cut out the snowflakes. No two alike, and that is a lot of work.'], again: ['I made one with a tiny bear in it. It landed in the river.', 'Your nose is all pink!'] },
  { id: 'star', name: 'Twinkle', season: 3, col: ['#4f5f9e', '#f6e29a', '#fffbe4', '#fff2b0'], hello: ['I fell off the sky a bit. Do not tell anybody.', 'They call me Twinkle. I come down when the snow makes it soft to land.'], again: ['I waved to you two last night. Did you see?', 'You look so small and cosy from up there.'] },
];
const CHARMS = ['glowlure', 'twinhook', 'moondust', 'starcompost', 'slowwatch', 'findersglass', 'fireflyfizz', 'dreamsachet', 'moonhay', 'cloverbell', 'kindribbon'], GEMS = ['rosequartz', 'amethyst', 'moonstone', 'crystal', 'pearl'];

export default {
  id: 'pixies', list: LIST, defaults: () => ({ met: {}, day: 0 }),
  init(G) { G.pixies = this; this.G = G; this.s = G.state.pixies; G.bus.on('day', () => this.plan()); G.bus.on('shared', (p) => { if (p.some((q) => q.startsWith('pixies.day')) && this.now && this.s.day === G.time.day && !this.busy) this._away(true); }); },
  start() { this.plan(); },
  /** Is somebody about today, who, and where? The same on both devices. */
  plan() {
    const G = this.G, T = G.time, r = G.dayRng('pixie'); this._clear(); this.today = null; if (!G.open('wood') || this.s.day === T.day) return; const first = !Object.keys(this.s.met).length; if (!first && r() > 0.6) return;
    const L = LIST.filter((q) => q.season === T.season), fresh = L.filter((q) => !this.s.met[q.id]), who = (fresh.length && r() < 0.8 ? fresh : L)[Math.floor(r() * (fresh.length || L.length))] || L[0], w = ZONES.find((q) => q.id === 'wood'), g = G.world.gridOf('out');
    for (let i = 0; i < 400; i++) { const x = w.x + 5 + r() * (w.w - 10), z = w.z + 5 + r() * (w.d - 10), p = pathDist(x, z); if (p < 0.6 || p > 2.6 || brookDist(x, z) < 3 || ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => g.isFree(x + a, z + b))) continue; this.today = { who, x, z, from: first ? 360 : 420 + Math.floor(r() * 420) }; return; }
  },
  _clear() { if (this.now) { this.now.group.removeFromParent(); this.now.group.traverse((o) => { if (o.geometry && o.geometry !== DOT) o.geometry.dispose(); }); this.now = null; } this.G.world.removeSpot('pixie'); },
  _show() {
    const G = this.G, t = this.today, p = make(t.who), y = G.world.height(t.x, t.z, 'out'); p.group.position.set(t.x, y + 1.35, t.z); G.world.out.add(p.group); this.now = { ...p, ...t, y, t: Math.random() * 9, k: 0 };
    G.world.addSpot({ id: 'pixie', x: t.x, z: t.z, y: y + 0.6, h: 1.5, r: 3, priority: 3, icon: 'pixie_' + t.who.id, label: this.s.met[t.who.id] ? t.who.name : 'Who is that?', when: () => !this.busy, act: () => this.meet() });
  },
  /** Say hello. A few words, a dance round both bears, and a present. */
  async meet() {
    const G = this.G, n = this.now, P = G.player, p = G.partner; if (!n || this.busy || this.s.day === G.time.day) return; this.busy = true; G.lock('pixie'); G.time.hold('pixie');
    try {
      const first = !this.s.met[n.who.id], gift = this._gift(first); this.s.day = G.time.day; this.s.met[n.who.id] = (this.s.met[n.who.id] || 0) + 1; G.duo.capture(); G.audio.sfx('sparkle'); P.faceTo(n.x, n.z); if (p.loc === 'out' && p.distTo(P) < 9) p.faceTo(n.x, n.z);
      const far = G.cam.want.dist; G.cam.focus = { x: n.x, z: n.z }; G.cam.want.dist = Math.min(far, 7); this.was = far; await G.sched.wait(0.6);
      for (const line of first ? n.who.hello : [n.who.again[this.s.met[n.who.id] % n.who.again.length]]) await G.ui.narrate([{ art: 'pixie_' + n.who.id, title: n.who.name, text: line }]);
      n.dance = 0; G.audio.sfx('sparkle'); P.play('cheer', { dur: 2 }); await G.sched.wait(2.2); G.stamp('pixies', n.who.id); G.stat('pixies'); for (const [id, k] of gift) G.add(id, k, { quiet: true }); G.audio.sfx('gift');
      const [id, k] = gift[0]; await G.ui.card({ icon: id, title: `A present from ${n.who.name}`, text: `${k > 1 ? `${k} times ` : ''}${item(id).name}${gift[1] ? `, and ${gift[1][1] > 1 ? gift[1][1] + ' times ' : ''}${item(gift[1][0]).name.toLowerCase()}` : ''}! ${item(id).desc || 'It is still warm from very small pockets.'}`, button: 'Thank you!' });
      G.bus.emit('pixie', n.who.id); P.say(first ? '[love] A real pixie! Nobody is ever going to believe us.' : `[happy] Bye bye, ${n.who.name}!`);
    } finally { G.cam.focus = null; if (this.was) G.cam.want.dist = this.was; this.was = 0; G.unlock('pixie'); G.time.release('pixie'); this.busy = false; this._away(); G.save(); }
  },
  /** What is in those small pockets: something that cannot be found lying about. */
  _gift(first) { const r = this.G.dayRng('pixiegift'), q = r(); if (first) return [['pixiedust', 1], [r.pick(CHARMS), 1]]; if (q < 0.34) return [['pixiedust', 1]]; if (q < 0.74) return [[r.pick(CHARMS), 1]]; return [[r.pick(GEMS), 1], ['wildseeds', 2]]; },
  _away(other) { const n = this.now; if (!n) return; this.G.world.removeSpot('pixie'); if (other && this.G.world.loc === 'out' && this.G.partner.distTo(this.G.player) < 30) this.G.ui.toast(`${this.G.partner.name} met ${n.who.name}!`, 'pixie_' + n.who.id); n.gone = 0; },
  update(G, dt) {
    const t = this.today, n = this.now; if (!n) { if (t && this.s.day !== G.time.day && G.time.min >= t.from && G.world.loc === 'out' && Math.hypot(G.player.pos.x - t.x, G.player.pos.z - t.z) < 34) this._show(); return; } if (G.world.loc !== 'out') return;
    n.t += dt; n.k = Math.min(1, n.k + dt); const P = G.player.pos, d = Math.hypot(P.x - n.x, P.z - n.z), calm = G.state.settings.calm ? 0.4 : 1; let x = n.x + Math.sin(n.t * 0.7) * 0.45 * calm, z = n.z + Math.cos(n.t * 0.53) * 0.4 * calm, y = n.y + 1.35 + Math.sin(n.t * 1.7) * 0.14 * calm, s = n.k;
    if (n.dance !== undefined) { n.dance += dt; const u = Math.min(1, n.dance / 2.2), a = u * 12.6, e = Math.sin(u * Math.PI); x += (P.x + Math.sin(a) * 1.3 - x) * e; z += (P.z + Math.cos(a) * 1.3 - z) * e; y += e * 0.5; }
    if (n.gone !== undefined) { n.gone += dt; y += n.gone * n.gone * 2.6; s = Math.max(0.01, 1 - n.gone / 1.8); if (n.gone > 1.8) return this._clear(); }
    const g = n.group; g.rotation.y = Math.atan2(P.x - g.position.x, P.z - g.position.z); g.position.set(x, y, z); g.scale.setScalar(s); const f = Math.sin(n.t * 26) * 0.55; n.wings[0].rotation.y = 0.35 + f; n.wings[1].rotation.y = -0.35 - f; n.glow.material.opacity = 0.34 + 0.1 * Math.sin(n.t * 3.1);
    const A = n.dust.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const q = (n.t * 0.35 + i / A.count) % 1, a = i * 2.4 + n.t * 0.5; A.setXYZ(i, Math.cos(a) * (0.16 + q * 0.42), 0.1 - q * 0.95, Math.sin(a) * (0.16 + q * 0.42)); } A.needsUpdate = true;
    if (d < 13 && !n.seen && !G.locked && n.gone === undefined) { n.seen = true; G.audio.sfx('sparkle', { vol: 0.6 }); G.ui.emote(G.player, 'surprise'); G.partner.say('[surprised] Did you see that? Something twinkled, just over there!'); G.ui.tip('pixie', 'Somebody very small is floating about in the wood. Go up close, and say hello.'); }
  },
};
const DOT = new THREE.BufferGeometry();
/** One pixie, as long as a bear’s paw. */
export function make(who) {
  const [hair, dress, wing, light] = who.col, group = new THREE.Group(), k = new Kit(); group.name = 'pixie';
  k.lathe([[0.001, 0], [0.13, 0.02], [0.17, 0.07], [0.12, 0.2], [0.055, 0.32], [0.001, 0.33]], { y: -0.12, color: dress, top: '#ffffff', seg: 14 }); for (let i = 0; i < 7; i++) k.ball(0.045, { center: true, x: Math.cos(i * 0.9) * 0.15, y: -0.08, z: Math.sin(i * 0.9) * 0.15, s: [1, 0.7, 1], color: dress, seg: 8 });
  for (const s of [-1, 1]) { k.tube([[s * 0.05, 0.14, 0], [s * 0.13, 0.12, 0.05], [s * 0.18, 0.19, 0.08]], 0.02, { color: '#f9d9bc', seg: 5, rad: 6 }); k.tube([[s * 0.05, -0.08, 0], [s * 0.06, -0.24, 0.02]], 0.02, { color: '#f9d9bc', seg: 4, rad: 6 }); k.ball(0.032, { center: true, x: s * 0.06, y: -0.25, z: 0.035, s: [1, 0.8, 1.5], color: hair, seg: 8 }); k.ball(0.022, { center: true, x: s * 0.062, y: 0.32, z: 0.148, s: [0.8, 1.25, 0.5], color: '#3d2a2a', seg: 8 }); k.ball(0.024, { center: true, x: s * 0.105, y: 0.27, z: 0.125, s: [1, 0.7, 0.4], color: '#f7a2a0', seg: 8 }); }
  k.ball(0.165, { center: true, y: 0.32, s: [1.05, 0.98, 1], color: '#fbe0c6', seg: 18 }); k.lathe([[0.185, 0], [0.19, 0.05], [0.13, 0.16], [0.05, 0.28], [0.001, 0.34]], { y: 0.36, z: -0.02, rx: -0.18, color: hair, seg: 14 }); k.ball(0.03, { center: true, y: 0.7, z: -0.085, color: light, seg: 8 }); k.tube([[-0.03, 0.262, 0.158], [0, 0.25, 0.163], [0.03, 0.262, 0.158]], 0.006, { color: '#a4553f', seg: 4, rad: 4 });
  const body = k.mesh(MAT.paint); body.castShadow = false; group.add(body);
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.12, 0.3, 0.42, 0.34, 0.4, 0.14); sh.bezierCurveTo(0.4, 0.04, 0.2, 0, 0.1, -0.01); sh.bezierCurveTo(0.3, -0.04, 0.3, -0.24, 0.16, -0.22); sh.bezierCurveTo(0.08, -0.2, 0.03, -0.1, 0, 0); const geo = new THREE.ShapeGeometry(sh, 8), wm = new THREE.MeshBasicMaterial({ color: wing, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false });
  const wings = [1, -1].map((s) => { const m = new THREE.Mesh(geo, wm); m.scale.x = s; m.position.set(s * 0.03, 0.13, -0.09); m.rotation.y = s * 0.35; m.renderOrder = 6; group.add(m); return m; });
  const glow = halo(light, 2.1, 0.36); glow.position.y = 0.12; group.add(glow);
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(16 * 3), 3)); const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: light, size: 0.07, transparent: true, opacity: 0.95, depthWrite: false })); dust.frustumCulled = false; dust.renderOrder = 6; group.add(dust); return { group, wings, glow, dust };
}
