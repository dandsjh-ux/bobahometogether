// The kitten or puppy that turns up on day ten: follows, naps beside the resting bear, digs up small presents.
// There is only one of each, on both devices. rec.by says whose heels it is at: that bear's device moves it, and the other device shows what it is told (message 'pet').
import { el, rand, rng, plural } from '../../core/util.js';
import { Actor } from '../../core/actor.js';
import { COTTAGE } from '../../world/layout.js';
import { PETS, TEMPER_IDS, TEMPERS, lookOf } from './data.js';
import { portrait, clearPortraits } from './pics.js';
import { strayBox, mound } from './props.js';
const R = Math.random, GIFTS = [['wildseeds', 4], ['feather', 3], ['acorn', 3], ['cockle', 2], ['chanterelle', 2], ['ore', 1.5], ['penny', 1.2], ['crystal', 0.3]];
const STEP = { x: COTTAGE.door.x + 1.3, z: COTTAGE.door.z + 0.5 };
class Pal {
  constructor(sys, rec, n) { this.sys = sys; this.G = sys.G; this.rec = rec; this.n = n; this.K = PETS[rec.kind]; this.T = TEMPERS[rec.temper] || TEMPERS.cuddly; this.st = 'follow'; this.t = 2; this.held = null; this.fur = null; this.voiceT = 8 + R() * 14; this.make(); }
  make() {
    const G = this.G, r = this.rec, P = G.player, a = (this.actor = new Actor(G, { id: 'pet' + this.n, name: r.name, kind: r.kind, look: lookOf(r.kind, r.coat), voice: 1.7, colour: '#8a6239', x: P.pos.x - 1, z: P.pos.z + 0.8, face: 0, loc: P.loc, speed: this.K.speed, radius: 0.16, creatureOpts: { farm: true, pet: true, seed: 90 + this.n } }));
    G.world.addSpot({ id: 'pet' + this.n, actor: a, r: 1.15, h: 0.4, icon: 'em_heart', label: () => `Pet ${r.name}`, when: () => !this.held && !G.animals.riding && (this.actor.remote ? !this.actor.net?.b : this.st !== 'dig'), priority: -0.6, act: () => this.sys.care(this) }); this.settle();
  }
  settle() { const G = this.G, P = G.player, a = this.actor; a.stop(); const g = G.world.gridOf(P.loc), p = g?.nearestFree(P.pos.x - Math.sin(P.heading) * 1.2, P.pos.z - Math.cos(P.heading) * 1.2, 3) || P.pos; a.place(p.x, p.z, P.heading, P.loc); this.go('stand', 1.5); }
  hold(why) { this.held = why; this.actor.stop(); } release() { this.held = null; this.go('follow', 2); }
  go(st, t = 3) { this.st = st; this.t = t; }
  /** Is it at our own bear's heels? While somebody is stroking it, it stays with them. */
  get mine() { const D = this.G.duo; return !D?.live || !!this.held || this.rec.by === D.me; }
  /** From now on it follows this bear. */
  take(by) { const G = this.G, D = G.duo; if (this.rec.by !== by) { this.rec.by = by; G.dirty = true; if (D?.live) D.send('pet', { i: this.n, by }); } this.role(); }
  /** Who moves it just now: this device, or the other one? */
  role() {
    const G = this.G, D = G.duo, a = this.actor; if (!D?.on || D.down) return; const me = D.me, r = this.rec;
    if (!D.live) { if (!D.link.on[D.them] && r.by !== me) { r.by = me; G.dirty = true; } } else if (!['bo', 'ba'].includes(r.by)) { if (!D.lead) return; const far = (b) => (b.loc === a.loc ? a.distTo(b) : 99); return this.take(far(G.partner) < far(G.player) ? D.them : me); }
    const away = !this.mine; if (away === !!a.remote) return; a.stop(); a.net = null; a._an = null; a.remote = away; if (!away) { a.lift = 0; a.idle(); if (!this.held) this.go('stand', 1); }
  }
  /** Tell the other device where it is. */
  tell(dt) {
    const G = this.G, D = G.duo, a = this.actor; if (!D?.live || !this.mine || (this.pt = (this.pt || 0) + dt) < 0.11) return; this.pt = 0; const f = (v, n = 2) => +(v || 0).toFixed(n), m = { i: this.n, l: a.loc, x: f(a.pos.x), z: f(a.pos.z), h: f(a.heading), v: f(a.vel, 1), a: a.an }; if (a.hidden) m.q = 1; if (this.held || this.st === 'dig') m.b = 1;
    const k = JSON.stringify(m); if (k === this._pk && (this._pn = (this._pn || 0) + 0.11) < 1.5) return; this._pk = k; this._pn = 0; D.send('pet', m);
  }
  hear(m) { if (m.by) { this.rec.by = m.by; return this.role(); } if (m.say) return this.bark(m.say); if (m.l && this.actor.remote) this.actor.net = { ...m, age: 0 }; }
  bark(text) { const G = this.G; if (this.actor.loc !== G.player.loc || this.actor.hidden || G.locked) return; this.actor.say(text, { voice: false, dur: 1.3 }); G.audio.sfx(this.K.sound, { vol: 0.45 * this.sys.vol(this.actor), rate: 1.1 + this.n * 0.12 }); }
  remove() { this.G.world.removeSpot('pet' + this.n); this.actor.remove(); }
  /** The bear who is sitting or sleeping: a warm place for a nap. */
  lap() { const G = this.G, p = G.partner; return p.loc === G.player.loc && ['sit', 'sleep', 'lie', 'read'].includes(p.anim) && !p.walking ? p : null; }
  think() {
    const G = this.G, a = this.actor, P = G.player, d = a.distTo(P), w = this.T.w, lap = this.lap(); if (this.rec.gift && P.loc === 'out' && d < 9) return this.dig(); if (d > 4.5) return this.near(P, 1.3);
    if (lap && R() < 0.5) { return this.near(lap, 0.75, () => { a.play('sleep'); this.go('nap', 14 + R() * 16); if (R() < 0.5) a.emote('sleep'); }); }
    const q = R() * (w.nap + w.play + 1.6 + w.wander); if (q < w.nap) { a.play(R() < 0.5 ? 'sit' : 'sleep'); this.go('nap', 5 + R() * 7); } else if (q < w.nap + w.play) { a.play(rand.pick(['happy', 'play', 'jump']), { dur: 1.3 }); this.go('stand', 1.6); if (R() < 0.3) a.emote('heart'); } else if (q < w.nap + w.play + w.wander) { const g = G.world.gridOf(a.loc), p = g?.nearestFree(P.pos.x + (R() - 0.5) * 5, P.pos.z + (R() - 0.5) * 5, 2); this.go('walk', 4); if (p) a.walkTo(p.x, p.z, { speed: 1.6 }); } else { a.play('sit'); this.go('stand', 2 + R() * 3); }
  }
  near(t, k, then) { const G = this.G, a = this.actor, p0 = t.pos || t, dx = a.pos.x - p0.x, dz = a.pos.z - p0.z, d = Math.hypot(dx, dz) || 1, g = G.world.gridOf(a.loc), p = g?.nearestFree(p0.x + (dx / d) * k, p0.z + (dz / d) * k, 2); this.go('walk', 6); if (!p) return this.go('stand', 1); if (then || a.anim) a.idle(); a.walkTo(p.x, p.z, { speed: d > 7 ? 6.4 : d > 3 ? 4.2 : 2.2 }).then((ok) => { if (this.st === 'walk') { if (ok && then) then(); else this.go('stand', 0.8 + R()); } }); }
  async dig() {
    const G = this.G, a = this.actor, r = this.rec; this.go('dig', 9); const x = a.pos.x + Math.sin(a.heading) * 0.4, z = a.pos.z + Math.cos(a.heading) * 0.4; a.play('eat', { dur: 2.2 }); for (let i = 0; i < 4; i++) G.sched.after(0.3 + i * 0.45, () => { this.sys.puffs.burst(x, 0.08, z, { n: 5, col: '#8a6040', up: 1.4 }); G.audio.sfx('hoe', { vol: 0.35 * this.sys.vol(a), rate: 1.4 }); });
    await G.sched.wait(2.2); if (!r.gift) return this.go('stand', 1); const m = mound(); m.position.set(x, G.world.height(x, z), z); G.world.out.add(m); this.sys.pets.giveGift(r); a.play('happy', { dur: 1.2 }); this.go('stand', 2); G.sched.after(25, () => m.removeFromParent());
  }
  update(dt) {
    const G = this.G, a = this.actor, P = G.player; this.role(); if (this.held || a.remote) return;
    if (G.duo?.live && (a.loc !== P.loc || a.distTo(P) > 14) && G.partner.loc === a.loc && a.distTo(G.partner) < 5) { if ((this.left = (this.left || 0) + dt) > 0.8) { this.left = 0; this.take(G.duo.them); } return; } // its bear has gone off without it, and the other one is right here (not just a step behind in the same doorway)
    this.left = 0;
    if (a.loc !== P.loc || a.distTo(P) > 24) { if (!G.locked || a.loc !== P.loc) this.settle(); return; } a.hidden = !!G.world.locs?.[P.loc]?.ownLight || P.loc === 'festival'; if (a.hidden) return;
    const d = a.distTo(P); this.t -= dt; if ((this.st === 'nap' || this.st === 'stand') && d > 5.5 && P.vel > 0.5) { if (this.st === 'nap' && a.anim === 'sleep' && d < 9) return; this.near(P, 1.3); } else if (this.st === 'walk' && d > 7 && this.t < 4) this.near(P, 1.3); else if (this.t <= 0 && this.st !== 'dig') this.think();
    if ((this.voiceT -= dt) <= 0) { this.voiceT = 16 + R() * 26; if (d < 5 && this.st !== 'nap' && !G.locked) { const t = rand.pick(this.K.say); this.bark(t); if (G.duo?.live) G.duo.send('pet', { i: this.n, say: t }); } }
  }
}
export class Pets {
  constructor(sys) { this.sys = sys; this.G = sys.G; this.actors = []; this.box = null; }
  start() { const s = this.sys.s; this.G.duo?.hear?.('pet', (m) => this.actors[m.i]?.hear(m)); s.pets.forEach((r, i) => this.actors.push(new Pal(this.sys, r, i))); if (this.due()) this.visit(); }
  /** The other player has given a pet a home, a name or a stroke: match the list. */
  match() { const s = this.sys.s; while (this.actors.length > s.pets.length) this.actors.pop().remove(); s.pets.forEach((r, i) => { const p = this.actors[i]; if (!p) { this.actors.push(new Pal(this.sys, r, i)); this.box?.removeFromParent(); if (this.box) { this.box = null; this.G.world.removeSpot('stray'); this.G.world.grid.unblock('stray'); } this.G.ui.toast(`${r.name} has come to live with us!`, 'heart'); this.G.audio.sfx(this.actors[i].K.sound); } else { p.rec = r; p.actor.name = r.name; } }); }
  /** A visitor is waiting when the day has come and there is still a place by the fire. */
  due() { const s = this.sys.s, d = this.G.time.day; return (!s.pets.length && d >= 10) || (s.pets.length === 1 && d >= 48 && d - (s.stray.first || 10) >= 38); }
  visit() {
    if (this.box) return; const G = this.G, y = G.world.height(STEP.x, STEP.z), b = (this.box = strayBox()); b.position.set(STEP.x, y, STEP.z); b.rotation.y = -0.4; b.scale.setScalar(1.25); G.world.out.add(b); G.world.grid.block('stray', { x: STEP.x, z: STEP.z, r: 0.42 });
    G.world.addSpot({ id: 'stray', x: STEP.x, z: STEP.z, r: 2, h: 0.7, priority: 2, icon: 'question', label: 'Something is squeaking', act: () => this.meet() });
  }
  async meet() {
    const G = this.G, P = G.player, B = G.partner; G.companion.busy = true; G.lock('stray'); await P.faceTo(STEP); if (B.loc === 'out') await Promise.race([B.walkTo(STEP.x + 0.9, STEP.z + 1.1), G.sched.wait(3)]); B.faceTo(STEP); G.audio.sfx('cat', { vol: 0.6, rate: 1.2 }); await B.talk(['[surprised] Something in the box is squeaking!', '[excited] Two tiny noses peep out! One says “mew” and one says “wuff”.']); G.audio.sfx('dog', { vol: 0.6, rate: 1.3 }); await P.talk('[think] Alder is looking for homes for these two. We can give one of them a home.'); G.unlock('stray'); const rec = await this.choose(); G.companion.busy = false; if (!rec) return; if (!this.box) return G.ui.toast(`${B.name} has just given one of them a home!`, 'heart');
    this.box.removeFromParent(); this.box = null; G.world.removeSpot('stray'); G.world.grid.unblock('stray'); const s = this.sys.s; rec.by = G.state.who; s.pets.push(rec); if (!s.stray.first) s.stray.first = G.time.day; else s.stray.second = G.time.day; const p = new Pal(this.sys, rec, this.actors.length); this.actors.push(p); p.actor.place(STEP.x, STEP.z + 0.9, 0, 'out'); p.actor.play('happy', { dur: 2 }); p.go('stand', 2.4); G.audio.sfx('fanfare'); G.stamp('animals', rec.kind); G.stamp('story', 'pet'); G.bus.emit('animal', rec.kind); G.bus.emit('petcame', rec); G.save(true);
    const other = rec.kind === 'kitten' ? 'puppy' : 'kitten'; await G.sched.wait(1); await B.say(`[love] Welcome home, ${rec.name}. We’re so happy you’re here.`); G.ui.toast(`The ${other} has gone to live happily with Alder`, 'heart');
  }
  /** Kitten or puppy, which coat, what name. Resolves to the new record, or null if they would rather think about it. */
  choose() {
    const G = this.G, r = rng(G.state.seed + G.time.day), have = this.sys.s.pets[0]?.kind; let kind = have === 'kitten' ? 'puppy' : 'kitten', coat = PETS[kind].coats[0].id, name = PETS[kind].names[0], done = null;
    return new Promise((res) => { const w = G.ui.window({ title: 'Who is coming home?', icon: 'heart', width: 760, onClose: () => { clearPortraits(); res(done); }, body: (b) => {
      const input = el('input', { type: 'text', maxLength: 14, value: name, 'aria-label': 'Name', oninput: () => (name = input.value) }); const top = el('div.an-kinds.two'), coats = el('div.an-coats'), names = el('div.an-names');
      const draw = () => { top.replaceChildren(...Object.entries(PETS).map(([id, K]) => { const pic = el('span.pic'); pic.append(portrait(G, id, id === kind ? coat : K.coats[0].id, 170)); return el('button.an-kind' + (id === kind ? '.on' : ''), { onclick: () => { if (kind !== id) { kind = id; coat = K.coats[0].id; name = input.value = rand.pick(K.names); } G.audio.sfx(K.sound); draw(); } }, pic, el('b', { text: K.name })); })); coats.replaceChildren(...PETS[kind].coats.map((c) => el('button' + (c.id === coat ? '.on' : ''), { 'aria-label': c.name, onclick: () => { coat = c.id; G.audio.sfx('tap'); draw(); } }, el('i', { style: { background: `linear-gradient(135deg,${c.main} 55%,${c.tip} 55%)` } }), el('span', { text: c.name })))); names.replaceChildren(...PETS[kind].names.slice(0, 5).map((n) => el('button.btn.plain.small', { text: n, onclick: () => (name = input.value = n) }))); };
      b.append(top, coats, el('p', { text: 'What would you like to call this little one?' }), input, names); draw();
    }, foot: el('button.btn.berry', { text: 'Come home with us', onclick: () => { const K = PETS[kind], n = (name || '').trim() || K.names[0]; done = { id: 900 + this.actors.length, kind, name: n.slice(0, 14), coat, temper: TEMPER_IDS[Math.floor(r() * 4)], treat: K.treats[Math.floor(r() * K.treats.length)], treatKnown: false, happy: 74, goods: [] }; w.close(); } }) }); });
  }
  rename(rec) { const p = this.actors.find((q) => q.rec === rec); if (p) p.actor.name = rec.name; }
  giveGift(rec) { if (!rec.gift) return; const G = this.G, k = rec.gift; rec.gift = null; G.add(k, 1); G.audio.sfx('pickup'); G.ui.toast(`Look! ${rec.name} has found you a present`, k); G.dirty = true; }
  morning(news) { const G = this.G; for (const r of this.sys.s.pets) { r.happy = Math.max(45, r.happy - 2); const q = G.dayRng('pet' + r.id); if (!r.gift && q() < 0.34) { let t = q() * GIFTS.reduce((a, g) => a + g[1], 0); r.gift = GIFTS.find((g) => (t -= g[1]) <= 0)?.[0] || 'wildseeds'; } } if (this.due() && !this.box) { this.visit(); news.push({ icon: 'question', text: 'Something small is squeaking beside the front step.' }); } }
  beforeSave() {}
  update(dt) { for (const p of this.actors) { p.update(dt); p.tell(dt); } }
}
void plural;
