// Everything that stands round the animal homes: troughs, bells, nest boxes, hives, the riding ring. Appears when the home is built.
import * as THREE from 'three';
import { Kit, MAT, U } from '../../gfx/kit.js';
import { clamp, hash01 } from '../../core/util.js';
import { HOMES, HIVES, HIVE, JUMPS, KINDS } from './data.js';
import { trough, feedHeap, bellPost, bell, nestBox, NEST_SLOTS, EGG, hive, honeyJar, bee, jump, strawPatch } from './props.js';
import { Closeup, Pull, near } from './closeup.js';
import { PIC } from './pics.js';
const _o = new THREE.Object3D();

export class Yards {
  constructor(sys) { this.sys = sys; this.G = sys.G; this.made = {}; this.hives = []; }
  /** Add whatever has been built since last time. */
  refresh() {
    const G = this.G; for (const [id, H] of Object.entries(HOMES)) if (!this.made[id] && this.sys.built(id)) this._home(id, H);
    const n = this.sys.s.hives.length; while (this.hives.length < n) this._hive(this.hives.length); this.levels();
    if (n && !this.bees) this._bees();
  }
  _home(id, H) {
    const G = this.G, W = G.world, g = new THREE.Group(), k = new Kit(), t = H.trough, big = id === 'hutch' ? 1.0 : 1.7; g.name = 'yard-' + id; k.at({ x: t.x, z: t.z, ry: t.a }, () => k.parts.push(...trough(big).parts.map((p) => p.applyMatrix4(k.stack[k.stack.length - 1])))); k.at({ x: H.bell.x, z: H.bell.z }, (q) => bellPost(q)); if (H.nest) k.at({ x: H.nest.x, z: H.nest.z, ry: H.nest.a }, (q) => nestBox(q)); if (id === 'stable') JUMPS.forEach((j, i) => k.at({ x: j.x, z: j.z, ry: j.a }, (q) => jump(i, q)));
    g.add(k.mesh()); const heap = feedHeap(big - 0.16).mesh(MAT.indoor, { cast: false }); heap.position.set(t.x, 0.2, t.z); heap.rotation.y = t.a; g.add(heap); const b = bell(); b.position.set(H.bell.x + 0.4, 1.3, H.bell.z); g.add(b); const m = (this.made[id] = { g, heap, bell: b, ring: 9, swing: 0 }); W.out.add(g);
    W.grid.block('an-yard-' + id, [{ x: t.x, z: t.z, w: big, d: 0.7, a: t.a }, { x: H.bell.x, z: H.bell.z, r: 0.2 }, ...(H.nest ? [{ x: H.nest.x, z: H.nest.z, w: 2, d: 0.6, a: H.nest.a }] : [])]);
    G.farm?.reserve?.('an-' + id, { x: H.yard.x - H.yard.w / 2, z: H.yard.z - H.yard.d / 2, w: H.yard.w, d: H.yard.d });
    W.addSpot({ id: 'an-trough-' + id, x: t.x, z: t.z, r: 1.5, h: 0.6, icon: 'feed', priority: 0.1, when: () => !this.sys.riding && this.sys.at(id).length > 0 && this.sys.room(id) > 0, label: () => { const d = this.sys.daysLeft(id); return d < 1 ? 'Fill the trough' : `Top up the trough`; }, act: () => this.sys.fill(id) });
    W.addSpot({ id: 'an-bell-' + id, x: H.bell.x, z: H.bell.z, r: 1.4, h: 1.4, icon: 'bell', when: () => !this.sys.riding && this.sys.at(id).length > 0, label: () => (this.sys.isOut(id) ? 'Call them in' : 'Let them out'), act: () => this.sys.ring(id) });
    W.addSpot({ id: 'an-door-' + id, x: H.door.x, z: H.door.z + 0.1, r: 1.25, h: 1.3, icon: 'paw', priority: -0.3, when: () => !this.sys.riding, label: () => (this.sys.at(id).length ? 'Who is home?' : 'Look inside'), act: () => this.sys.openHome(id) });
    if (H.nest) { const slots = new THREE.Group(); slots.position.set(H.nest.x, 0, H.nest.z); slots.rotation.y = H.nest.a; g.add(slots); m.eggs = {}; for (const e of ['egg', 'duckegg']) { const im = new THREE.InstancedMesh(EGG[e]().geo(), MAT.gloss, NEST_SLOTS.length); im.castShadow = false; slots.add(im); m.eggs[e] = im; } m.slots = slots; W.addSpot({ id: 'an-nest', x: H.nest.x, z: H.nest.z + 0.1, r: 1.6, h: 0.7, icon: 'egg', priority: 0.35, when: () => !this.sys.riding && this.sys.eggs().length > 0, label: 'Collect eggs', act: () => this.collectEggs() }); }
  }
  /** Set the feed heaps and eggs to match the save. */
  levels() {
    for (const id in this.made) { const m = this.made[id], k = clamp((this.sys.s.trough[id] || 0) / Math.max(1, this.sys.max(id))); m.heap.visible = k > 0.01; m.heap.scale.set(0.72 + 0.28 * k, 0.35 + 0.9 * k, 0.8 + 0.2 * k); m.heap.position.y = 0.2 + 0.06 * k; }
    const c = this.made.coop; if (c?.eggs) { const list = this.sys.eggs(), n = { egg: 0, duckegg: 0 }; this.nest = list.slice(0, NEST_SLOTS.length).map((q, i) => { const id = q.key.split(':')[0], [x, z] = NEST_SLOTS[i]; const o = { ...q, x, y: 0.4, z, id, i: n[id]++ }; _o.position.set(x, 0.39, z); _o.rotation.set(0.35 * Math.sin(i * 3), i * 1.7, 0.4 * Math.cos(i * 2)); _o.scale.setScalar(q.key.includes(':') ? 1.18 : 1); _o.updateMatrix(); c.eggs[id].setMatrixAt(o.i, _o.matrix); return o; }); for (const e in n) { c.eggs[e].count = n[e]; c.eggs[e].instanceMatrix.needsUpdate = true; c.eggs[e].visible = n[e] > 0; } }
  }
  /** Lay a patch of straw for a doorstep visit; null takes it away. */
  straw(x, z) { if (x === null) { if (this.patch) this.patch.visible = false; return; } if (!this.patch) this.G.world.out.add((this.patch = strawPatch())); this.patch.visible = true; this.patch.position.set(x, 0.01, z); }
  swing(id) { const m = this.made[id]; if (m) m.ring = 0; }
  /** Bend down to the straw and gather by touch: tap an egg, or sweep a finger over them. */
  async collectEggs() {
    const G = this.G, m = this.made.coop, N = HOMES.coop.nest; if (!m || Closeup.open) return; this.levels(); const P = G.player, all = this.nest.slice(), got = {}; let left = all.length, ending = false;
    const grab = (p) => { for (const e of all) { if (e.done) continue; const c = Math.cos(N.a), s = Math.sin(N.a), wx = N.x + e.x * c + e.z * s, wz = N.z - e.x * s + e.z * c, q = near(G, p, wx, e.y + 0.08, wz); if (q.d > 52) continue; e.done = true; left--; got[e.key] = (got[e.key] || 0) + 1; _o.position.set(0, -9, 0); _o.scale.setScalar(0.001); _o.updateMatrix(); m.eggs[e.id].setMatrixAt(e.i, _o.matrix); m.eggs[e.id].instanceMatrix.needsUpdate = true; cu.fx(q.x, q.y, e.key, { size: 46, rise: 120, side: 8, dur: 0.8 }); G.audio.sfx('pop', { vol: 0.7, rate: 1 + (all.length - left) * 0.05 }); this.sys.takeEgg(e); if (left <= 0) end(); else cu.hint(left === 1 ? 'There’s one more, tucked in the corner.' : `${left} to go.`); break; } };
    const end = () => { if (ending) return; ending = true; cu.hint('They’re still warm. Thank you, ladies!'); G.sched.after(1.0, () => cu.close()); };
    const cu = new Closeup(G, { shot: { x: N.x, z: N.z + 0.1, y: 0.5, yaw: N.a, pitch: 0.72, dist: 2.35 }, dur: 0.8, onDown: grab, onMove: grab, onAction: () => { for (const e of all) if (!e.done) { const c = Math.cos(N.a), s = Math.sin(N.a), q = near(G, { x: 0, y: 0 }, N.x + e.x * c + e.z * s, e.y + 0.08, N.z - e.x * s + e.z * c); grab(q); break; } }, onClose: () => { P.hidden = false; this.levels(); G.save(); } });
    P.hidden = true; if (!(await cu.start())) return; cu.hint('Tap the eggs, or sweep your paw over them.'); cu.buttons([{ id: 'done', svg: PIC.done, label: 'All done', go: () => cu.close() }]); await cu.closed;
  }
  // ---------------------------------------------------------------- bees
  _hive(i) {
    const G = this.G, p = HIVES[i], k = hive(['#f3cf77', '#f0c06a', '#f7dc93', '#eec473'][i]), m = k.mesh(); m.position.set(p.x, 0, p.z); m.rotation.y = (i % 2 ? -1 : 1) * 0.08; G.world.out.add(m); G.world.grid.block('an-hive-' + i, { x: p.x, z: p.z, r: 0.45 }); if (i === 0) G.farm?.reserve?.('an-hives', { x: HIVES[0].x - 1, z: HIVES[0].z - 1.6, w: 7.6, d: 3 }); this.hives.push({ m, p }); const s = () => this.sys.s.hives[i];
    G.world.addSpot({ id: 'an-hive-' + i, x: p.x, z: p.z, r: 1.55, h: 0.9, icon: 'honey', when: () => !this.sys.riding && !!s(), priority: 0.05, label: () => (s().ready ? 'Take the honey' : 'Say hello to the bees'), act: () => (s().ready ? this.honey(i) : this.hello(i)) });
  }
  _bees() { const n = 14; const m = new THREE.InstancedMesh(bee(), MAT.indoor, n); m.frustumCulled = false; m.castShadow = false; this.bees = m; this.G.world.out.add(m); }
  async hello(i) { const G = this.G, h = this.sys.s.hives[i], left = Math.max(1, HIVE.every - h.since); G.audio.sfx('bee', { vol: 0.8 }); G.player.play('wave', { dur: 1.1 }); G.ui.bubble({ x: HIVES[i].x, y: 1.35, z: HIVES[i].z }, G.time.season === 3 ? 'Mmmmm. It’s lovely and warm in here.' : `Bzz. Honey ${left === 1 ? 'tomorrow' : `in ${left} days`}.`, { voice: false, dur: 2.4 }); G.stat('beechat'); }
  /** Turn the little brass tap: gentle pulls let the honey run. */
  async honey(i) {
    const G = this.G, H = HIVES[i], rec = this.sys.s.hives[i], P = G.player; if (Closeup.open || !rec.ready) return; const jar = honeyJar(); let pull = null, ending = false; { jar.position.set(H.x + 0.28, 0.2, H.z + 0.62); jar.scale.setScalar(0.9); G.world.out.add(jar); }
    const cu = new Closeup(G, { shot: { x: H.x + 0.1, z: H.z + 0.2, y: 0.66, yaw: 0.25, pitch: 0.24, dist: 2.5 }, dur: 0.85, onDown: (p) => pull?.down(p), onMove: (p) => pull?.move(p), onUp: () => pull?.up(), update: (dt) => pull?.tick(dt), onAction: () => { if (pull && !ending) pull.o.onPull(++pull.n), pull.n >= pull.o.need && pull.o.onDone(); }, onClose: () => { pull?.remove(); jar.removeFromParent(); P.hidden = false; G.save(); } });
    P.hidden = true; if (!(await cu.start())) return; const q = { x: 0, y: 0 }; G.audio.sfx('bee', { vol: 0.7 });
    pull = new Pull(cu, { need: 3, colour: '#F5AE35', at: () => { const c = G.input.screen(H.x + 0.28, 0.6, H.z + 0.5); q.x = c.x; q.y = c.y; return q; }, onPull: (n) => { G.audio.sfx('pour', { vol: 0.5, rate: 0.75 }); cu.fx(q.x, q.y + 60, 'honey', { size: 30, rise: -50 }); jar.scale.set(0.9 + n * 0.05, 0.9 + n * 0.09, 0.9 + n * 0.05); cu.hint(['Slow, sweet and golden.', 'Mmm, it smells of clover.', 'The jar is full to the brim.'][n - 1] || ''); }, onFast: () => { G.audio.sfx('bee'); cu.hint('Bzz! Go slowly. Honey is never in a hurry.'); },
      onDone: async () => { if (ending) return; ending = true; const n = rec.ready; rec.ready = 0; G.add('honey', n); G.stat('honey', n); G.audio.sfx('sparkle'); this.sys.stampBees(); cu.fx(q.x, q.y, 'em_heart', { size: 48 }); await G.sched.wait(1.3); cu.close(); } });
    cu.hint('Hold the drop and gently pull downwards.'); cu.buttons([{ id: 'done', svg: PIC.done, label: 'All done', go: () => cu.close() }]); await cu.closed;
  }
  update(dt) {
    const G = this.G, P = G.player.pos, out = G.world.loc === 'out'; if (!out) return;
    for (const id in this.made) { const m = this.made[id]; if (m.ring < 2.4) { m.ring += dt; m.bell.rotation.z = Math.sin(m.ring * 11) * 0.7 * Math.max(0, 1 - m.ring / 2.4); } }
    if (this.bees) { const on = G.time.season !== 3 && !G.time.wet && G.time.dark < 0.4 && Math.abs(P.x - HIVES[1].x) < 34 && P.z < 40; this.bees.visible = on; if (on) { const t = U.uTime.value, n = this.hives.length; for (let i = 0; i < 14; i++) { const h = HIVES[i % n], a = hash01('bee', i) * 6.28, sp = 0.7 + hash01('sp', i) * 0.8, r = 0.55 + hash01('r', i) * 1.9 * (0.6 + 0.4 * Math.sin(t * 0.3 + i)), q = t * sp + a, x = h.x + Math.cos(q) * r, z = h.z + 0.5 + Math.sin(q * 1.13) * r * 0.8, y = 0.85 + Math.sin(q * 2.3 + i) * 0.35; _o.position.set(x, y, z); _o.rotation.set(0, -q, Math.sin(t * 30 + i) * 0.25); _o.scale.setScalar(1.1); _o.updateMatrix(); this.bees.setMatrixAt(i, _o.matrix); } this.bees.instanceMatrix.needsUpdate = true; if (Math.random() < dt * 0.12 && Math.hypot(P.x - HIVES[1].x, P.z - HIVES[1].z) < 7) G.audio.sfx('bee', { vol: 0.35 }); } }
  }
}
