// The care view: one animal, one bear, warm light. Stroke to brush, tap to feed or pat, pull gently to milk, shear in strokes.
import * as THREE from 'three';
import { el, clamp } from '../../core/util.js';
import { ico, icon } from '../../ui/ui.js';
import { item, itemName, baseId } from '../../data/items.js';
import { kindOf, KINDS, PETS, TEMPERS, MOODS, moodOf, eats } from './data.js';
import { Closeup, Pull, near } from './closeup.js';
import { PIC } from './pics.js';
import { pail } from './props.js';
const V = new THREE.Vector3(), pick = (l) => l[Math.floor(Math.random() * l.length)];

/** Open the close-up for one animal or pet. b: the living animal from the herd. Resolves when it closes. */
export async function care(sys, b) {
  const G = sys.G, rec = b.rec, K = kindOf(rec.kind), a = b.actor, P = G.player, isPet = !!PETS[rec.kind], s = K.size, day = G.time.day;
  if (Closeup.open || !a) return; b.hold('care'); a.stop(); a.vel = 0; a.play('idle');
  // where the camera and the bear stand: whichever side has the clearest view
  const grid = G.world.gridOf(a.loc), A = a.pos, ang = Math.atan2(P.pos.x - A.x, P.pos.z - A.z), dist = 1.95 + s.h * 1.75 + s.r * 0.75; let best = null;
  for (const side of [1, -1]) for (const o of [1.25, 0.95, 1.6, 0.6]) { const yaw = ang + side * o, cx = A.x + Math.sin(yaw) * dist, cz = A.z + Math.cos(yaw) * dist; let block = 0; for (let k = 0.3; k <= 1; k += 0.14) if (!grid.isFree(A.x + (cx - A.x) * k, A.z + (cz - A.z) * k)) block++; const turn = Math.abs(((yaw - G.cam.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI), score = block * 2 + turn * 0.7 + Math.abs(o - 1.25) * 0.5; if (!best || score < best.score) best = { score, yaw, side }; }
  const yaw = best.yaw, toP = -best.side, face0 = a.heading, face = yaw + toP * (rec.sulk ? 2.75 : 0.92), stand = { x: A.x + Math.sin(ang) * (s.r + 0.62), z: A.z + Math.cos(ang) * (s.r + 0.62) };
  const from = { x: P.pos.x, z: P.pos.z }; G.sched.tween(0.5, (k) => { a.heading = lerpA(face0, face, k); if (grid.isFree(stand.x, stand.z)) { P.pos.x = from.x + (stand.x - from.x) * k; P.pos.z = from.z + (stand.z - from.z) * k; } P.heading = lerpA(P.heading, Math.atan2(A.x - P.pos.x, A.z - P.pos.z), k); });
  const cam = { x: A.x + Math.sin(ang) * s.r * 0.42, z: A.z + Math.cos(ang) * s.r * 0.42, y: A.y + s.h * 0.52 + 0.06, yaw, pitch: s.h < 0.7 ? 0.42 : 0.27, dist };
  let mode = 'brush', stroke = 0, brushN = 0, hearts = 0, voice = 0.4, pull = null, pailObj = null, busy = false, calmT = 9, shorn = 0, forgave = !rec.sulk;
  const goods = () => rec.goods?.length || 0, ready = (k) => goods() > 0 && K.gives === k, milky = ready('milk') || ready('goatmilk'), brushedToday = () => rec.brushed === day;
  const centre = () => ({ x: A.x, y: A.y + s.h * 0.55, z: A.z }), over = (p, k = 1) => { const c = centre(), q = near(G, p, c.x, c.y, c.z); return q.d < Math.max(66, (s.h * 0.5 + s.r * 0.6) * q.m * k); };
  const sound = (vol = 0.8, rate) => G.audio.sfx(K.sound, { vol, rate }), speak = (t) => { a.say(t, { voice: false, dur: 1.8, name: rec.name }); sound(); };
  const cu = new Closeup(G, {
    shot: cam, dur: 0.85, cls: 'an-care',
    onDown(p) { if (busy) return; if (pull) { pull.down(p); return; } tool(p, true); },
    onMove(p, d) {
      if (busy) return; if (pull) { pull.move(p); return; } tool(p, true); if (!over(p, 1.15)) return; const n = Math.min(60, Math.hypot(p.dx, p.dy)); if (mode === 'shear') return shear(p, n); stroke += n; brushN += n; press(p); swish(n);
      if (rec.temper === 'shy' && rec.happy < 55 && Math.hypot(p.dx, p.dy) > 70 && !G.state.settings.noTiming) cu.hint(`Go gently, because ${rec.name} is a little bit shy.`);
      if (stroke > 150) { stroke = 0; hearts++; cu.fx(p.x, p.y - 10, hearts % 4 === 3 ? 'em_sparkle' : 'em_heart', { size: 30 + Math.random() * 14 }); if (rec.sulk || !forgave) turnBack(); }
      if (voice <= 0) { voice = 2.4; if (['kitten', 'rabbit', 'puppy'].includes(rec.kind)) G.audio.sfx('purr', { vol: 0.8, rate: rec.kind === 'puppy' ? 0.8 : 1 }); else sound(0.45, 0.9); }
      if (!brushedToday()) { bar.style.width = clamp(brushN / 1300) * 100 + '%'; if (brushN > 1300) brushed(p); }
    },
    onUp() { pull?.up(); tool(null); },
    onTap(p) { if (busy || pull) return; if (over(p, 1.2)) feed(); },
    onAction() { if (milky && goods() && !pull) return milkMode(); cu.close(); },
    update(dt) { voice -= dt; calmT -= dt; pull?.tick(dt); if (pailObj && pull) { const m = pailObj.userData.milk, want = 0.03 + 0.17 * (pull.n / pull.o.need); m.position.y += (want - m.position.y) * Math.min(1, dt * 6); m.scale.setScalar(1 + m.position.y * 0.9); } if (stream.visible) { stream.t -= dt; if (stream.t <= 0) stream.visible = false; } },
    onClose() { pull?.remove(); pailObj?.removeFromParent(); stream.removeFromParent(); P.idle(); G.player.creature.face?.('neutral'); a.creature.face?.('neutral'); a.idle(); b.release(rec.temper === 'sleepy' && brushedToday() ? 'nap' : null); if (forgave) a.creature.face?.(moodOf(rec) >= 3 ? 'happy' : 'neutral'); G.save(); },
  });
  const cursor = el('span.an-cursor', { html: PIC.brush }), tool = (p) => { cursor.style.display = p && !pull ? '' : 'none'; if (p) { cursor.style.transform = `translate(${p.x - 30}px,${p.y - 44}px) rotate(${Math.sin(p.x * 0.03) * 14}deg)`; } };
  const swish = (() => { let q = 0; return (n) => { q += n; if (q > 170) { q = 0; G.audio.sfx('step_grass', { vol: 0.35, rate: 1.7 }); } }; })();
  const press = (p) => { if (!p.g) return; const c = centre(); V.set(c.x, c.y, c.z); a.creature.press?.(V, 0.16); };
  // the name card, top left
  const bar = el('i'), card = el('div.an-card.felt'), draw = () => {
    const T = TEMPERS[rec.temper] || TEMPERS.cuddly, m = moodOf(rec), next = isPet ? (rec.gift ? 'Has a little something for you' : 'Follows you everywhere you go') : rec.sulk ? 'Feeling sulky. A brush and some feed will help' : status(rec);
    card.replaceChildren(el('h3', { text: rec.name }), el('div.an-hearts', {}, [0, 1, 2, 3, 4].map((i) => el('span', { class: rec.happy >= 12 + i * 19 ? 'on' : '', html: icon('em_heart') }))), el('p', {}, el('b', { text: T.name + '. ' }), T.line), el('p.st', { text: next }), el('div.bar', { title: 'Brushed' }, bar)); bar.style.width = brushedToday() ? '100%' : clamp(brushN / 1300) * 100 + '%';
  };
  const btns = () => { const nf = G.count('feed'), g = goods(); cu.buttons([
    { id: 'brush', svg: mode === 'shear' ? PIC.shears : PIC.brush, label: mode === 'shear' ? 'Shear' : 'Brush', on: !pull, done: brushedToday() && mode !== 'shear', go: () => { endMilk(); setMode(mode === 'shear' ? 'brush' : 'brush'); } },
    milky && g ? { id: 'milk', svg: PIC.pail, label: 'Milk', on: !!pull, go: milkMode } : null,
    ready('wool') ? { id: 'shear', svg: PIC.shears, label: 'Shear', on: mode === 'shear', go: () => setMode('shear') } : null,
    ready('fluff') ? { id: 'comb', svg: PIC.comb, label: 'Comb', sub: g, go: () => { endMilk(); setMode('brush'); brushN = 1301; collectFluff(); } } : null,
    !isPet ? { id: 'feed', svg: PIC.scoop, label: 'Feed', sub: nf, off: !nf, go: feed } : { id: 'pat', svg: PIC.say, label: 'Pat', go: pat },
    { id: 'treat', svg: PIC.treat, label: 'Treat', go: treat }, { id: 'done', svg: PIC.done, label: 'All done', go: () => cu.close() }].filter((q) => q && !(q.id === 'brush' && mode === 'shear'))); };
  const setMode = (m) => { mode = m; cursor.innerHTML = m === 'shear' ? PIC.shears : PIC.brush; btns(); guide(); };
  const guide = () => cu.hint(pull ? 'Hold the heart and gently pull downwards.' : mode === 'shear' ? 'Stroke across the fluffy wool to clip it off.' : rec.sulk ? `${rec.name} is feeling sulky. Give a gentle stroke to say sorry.` : brushedToday() ? (isPet ? 'Give a stroke or a pat, or share a tasty treat.' : 'All nicely brushed! Tap to feed, or offer a treat.') : `Stroke ${rec.name} to brush. ${isPet ? 'Tap to pat.' : 'Tap to feed.'}`);
  const note = (t, d = 2.6) => { cu.hint(t); G.sched.after(d, () => { if (!cu.done) guide(); }); };
  function turnBack() { if (forgave) return; if (hearts < 3) return; forgave = true; rec.sulk = false; rec.hungry = Math.min(rec.hungry || 0, 1); rec.happy = Math.max(rec.happy, 34); const h0 = a.heading, h1 = yaw + toP * 0.92; G.sched.tween(0.8, (k) => (a.heading = lerpA(h0, h1, k))); sys.cheerUp(rec, 8); a.creature.face?.('happy'); speak(pick(K.say)); note(`${rec.name} has forgiven you completely.`); draw(); }
  function brushed(p) { rec.brushed = day; brushN = 0; sys.cheerUp(rec, (G.state.animals.tack.softbrush ? 11 : 7) + (rec.temper === 'cuddly' ? 2 : 0)); G.stat('brushed'); G.audio.sfx('sparkle'); for (let i = 0; i < 6; i++) cu.fx(p.x + (Math.random() - 0.5) * 120, p.y + (Math.random() - 0.5) * 70, i % 2 ? 'em_heart' : 'em_sparkle'); a.play('happy', { dur: 1.3 }); sound(); G.bus.emit('pet', rec.id); if (ready('fluff')) collectFluff(); draw(); btns(); note(`Look at that! ${rec.name} is all fluffy and shiny!`); }
  function pat() { hearts++; a.play(pick(['happy', 'call']), { dur: 1.1 }); P.play('hug', { dur: 0.9 }); speak(pick(K.say)); const c = near(G, { x: 0, y: 0 }, A.x, A.y + s.h, A.z); cu.fx(c.x, c.y, 'em_heart', { size: 44 }); sys.petted(rec); draw(); }
  function feed() {
    if (busy) return; if (isPet) return pat(); if (rec.fedDay === day) { pat(); note(`${rec.name} is quite full up, and would just like a pat, please.`); return; }
    if (G.count('feed') < K.feed) { pat(); note(G.count('feed') ? `${rec.name} needs ${K.feed} feed to eat. Alder has more to sell.` : 'There’s no feed in your backpack. Alder has some to sell.'); return; }
    G.take('feed', K.feed); rec.fedDay = day; rec.hungry = 0; sys.cheerUp(rec, 4); munch('feed'); note(`${rec.name} has had a lovely big meal.`);
  }
  async function munch(key) { busy = true; P.play('carry', { dur: 1.7 }); a.creature.face?.('happy'); a.play('eat', { dur: 1.7 }); const c = near(G, { x: 0, y: 0 }, A.x + Math.sin(a.heading) * s.r, A.y + s.h * 0.75, A.z + Math.cos(a.heading) * s.r); for (let i = 0; i < 4; i++) { G.audio.sfx('chop', { vol: 0.25, rate: 1.8 }); cu.fx(c.x, c.y + 14, key, { size: 30, rise: 16, dur: 0.6 }); await G.sched.wait(0.4); if (cu.done) return; } busy = false; cu.fx(c.x, c.y, 'em_heart', { size: 46 }); sound(); draw(); btns(); }
  async function treat() {
    if (busy) return; endMilk(); if (rec.treatDay === day) { note(`It’s one treat a day, and ${rec.name} would love another one tomorrow.`); a.play('happy', { dur: 0.8 }); return; }
    const key = await G.ui.pickItem({ title: `A treat for ${rec.name}`, filter: (k) => eats(rec.kind, k), empty: 'There’s nothing here that would make quite the right treat.' }); if (!key || cu.done) return; if (!G.take(key, 1)) return; const id = baseId(key), fav = id === rec.treat; rec.treatDay = day; (rec.tried ??= {})[id] = 1; await munch(id); if (cu.done) return;
    if (fav) { const first = !rec.treatKnown; rec.treatKnown = true; sys.cheerUp(rec, 16); a.play('happy', { dur: 2 }); for (let i = 0; i < 7; i++) G.sched.after(i * 0.09, () => { const c = near(G, { x: 0, y: 0 }, A.x, A.y + s.h * 0.8, A.z); cu.fx(c.x + (Math.random() - 0.5) * 130, c.y, i % 2 ? 'em_heart' : id, { size: 40, rise: 110 }); }); G.audio.sfx(first ? 'fanfare' : 'sparkle', { vol: 0.6 }); note(first ? `${item(id).name}! You’ve found ${rec.name}’s favourite treat!` : `It’s ${rec.name}’s favourite. Pure bliss!`, 4); if (first) { G.stat('treats'); G.save(); } }
    else { sys.cheerUp(rec, 5); note(`That was very nice, but ${itemName(key).toLowerCase()} isn’t the favourite.`, 3.4); } draw(); btns();
  }
  // ---- milking
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1, 6), new THREE.MeshBasicMaterial({ color: '#fffef6' })); stream.visible = false; stream.t = 0; G.scene.add(stream);
  function milkMode() {
    if (pull || busy) return; if (!goods()) return; const bx = A.x + Math.sin(yaw) * 0.05 - Math.sin(a.heading) * s.r * 0.35, bz = A.z + Math.cos(yaw) * 0.05 - Math.cos(a.heading) * s.r * 0.35; pailObj = pail(); pailObj.position.set(bx + Math.sin(yaw) * 0.22, A.y, bz + Math.cos(yaw) * 0.22); G.scene.add(pailObj); P.play('sit');
    G.cam.shot({ ...cam, x: bx, z: bz, y: A.y + s.h * 0.34, pitch: 0.2, dist: dist * 0.74 }, 0.6); const q = { x: 0, y: 0 };
    pull = new Pull(cu, { need: rec.kind === 'cow' ? 5 : 4, colour: '#F7A9BE', at: () => { const c = G.input.screen(bx + Math.sin(yaw) * 0.24, A.y + s.h * 0.44, bz + Math.cos(yaw) * 0.24); q.x = c.x; q.y = c.y; return q; },
      onPull: (n) => { G.audio.sfx('pour', { vol: 0.5, rate: 1.2 + n * 0.05 }); stream.position.set(pailObj.position.x, A.y + s.h * 0.24 + 0.1, pailObj.position.z); stream.scale.y = Math.max(0.12, s.h * 0.3); stream.visible = true; stream.t = 0.35; cu.fx(q.x + 50, q.y + 30, 'em_sparkle', { size: 26 }); if (n === 2) sound(0.4); cu.hint(['Lovely and slow does it.', 'Can you hear it splash?', 'The pail is nearly full.', 'Just one more.'][Math.min(3, n - 1)]); },
      onFast: () => { a.say('?', { voice: false, dur: 1.2 }); a.play('call', { dur: 0.7 }); sound(0.6, 1.2); note('Gently now, nice and slow.'); }, onDone: async () => { busy = true; const keys = rec.goods.splice(0); keys.forEach((k) => G.add(k)); G.stat('milked'); G.audio.sfx('sparkle'); a.play('happy', { dur: 1.2 }); sys.cheerUp(rec, 2); await G.sched.wait(0.9); if (cu.done) return; busy = false; endMilk(); setMode('brush'); draw(); note(`Thank you, ${rec.name}!`); } }); btns(); guide(); tool(null);
  }
  function endMilk() { if (!pull) return; pull.remove(); pull = null; pailObj?.removeFromParent(); pailObj = null; P.idle(); P.pos.x = stand.x; P.pos.z = stand.z; G.cam.shot(cam, 0.5); btns(); guide(); }
  // ---- shearing: puffs of wool come off under the finger
  function shear(p, n) {
    if (!b.wool || busy) return; shorn += n; if (shorn > 60) { shorn = 0; G.audio.sfx('sickle', { vol: 0.35, rate: 1.7 }); } const got = b.wool.clip(G, p, 74); for (const w of got) { cu.fx(p.x, p.y, 'wool', { size: 26, rise: -60, dur: 0.7, side: 60 }); sys.puffs.burst(w.x, w.y, w.z, { n: 2, col: b.wool.col, up: 0.9, out: 0.6, s: 0.9 }); }
    if (got.length) { a.creature.press?.(V.set(A.x, A.y + s.h * 0.6, A.z), 0.2); bar.style.width = b.wool.gone() * 100 + '%'; }
    if (b.wool.gone() > 0.8) { busy = true; b.wool.clipAll(); const keys = rec.goods.splice(0); G.sched.after(0.35, () => { keys.forEach((k) => G.add(k)); G.audio.sfx('sparkle'); G.stat('sheared'); a.play('happy', { dur: 1.4 }); speak('Baa! So light!'); sys.cheerUp(rec, 3); busy = false; if (cu.done) return; mode = 'brush'; setMode('brush'); draw(); note(`One lovely warm fleece! ${rec.name} feels as light as air.`, 3.4); }); }
  }
  function collectFluff() { if (!ready('fluff')) return; const keys = rec.goods.splice(0); keys.forEach((k) => G.add(k)); const c = near(G, { x: 0, y: 0 }, A.x, A.y + s.h * 0.6, A.z); for (let i = 0; i < 4; i++) cu.fx(c.x + (Math.random() - 0.5) * 80, c.y, 'fluff', { size: 36 }); G.stat('combed'); a.play('happy', { dur: 1 }); G.audio.sfx('pop'); draw(); btns(); note('A ball of the softest fluff.'); }
  if (rec.sulk) { a.play('sit'); a.creature.face?.('sad'); }
  P.creature.face?.('happy'); const started = await cu.start(); if (!started) { return; } cu.layer.append(card, cursor); cursor.style.display = 'none'; draw(); if (!isPet && ready('wool') && b.wool) mode = 'shear'; setMode(mode); P.play('hug', { dur: 0.8 }); sys.petted(rec); sound(0.6);
  if (rec.gift && isPet) sys.pets.giveGift(rec);
  await cu.closed;
}
function lerpA(a, b, k) { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
/** One plain sentence about what the animal is up to. */
export function status(rec) {
  const K = KINDS[rec.kind]; if (!K) return ''; const n = rec.goods.length; if (rec.sulk) return 'Sulking'; if (!K.gives) return 'Ready to ride'; const what = item(K.gives).name;
  if (n) return K.home === 'coop' ? `${n} ${what.toLowerCase()}${n > 1 ? 's' : ''} in the nest box` : `${what} is ready`;
  const left = Math.max(1, K.every - rec.since); return `${what} ${left === 1 ? 'tomorrow' : `in ${left} days`}`;
}
