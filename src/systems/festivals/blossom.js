// Blossom Picnic, Spring 7: lay the rug, fill it with dishes, share them out. Also petal catching and flower crowns.
import { Stage, sticker, make, O } from './stage.js';
import { village, tree } from './set.js';
import { RUGS, rug, plate, basket, crown, table } from './props.js';
import { clamp, rand, rng } from '../../core/util.js';
import { item, itemName } from '../../data/items.js';
import { PEOPLE } from '../../data/people.js';
import { VOICE, taste, comment, isFood, isDish, lower } from './voices.js';
import { starsOf, svg, ARROW, faceOf, pips } from './play.js';

const SEATS = [['marla', -3.65, -0.55, 1.25], ['tansy', -2.5, -2.2, 0.7], ['pim', -0.85, -2.95, 0.2], ['fig', 0.95, -2.95, -0.2], ['clementine', 2.6, -2.2, -0.7], ['juniper', 3.7, -0.55, -1.25]];
const W = 4.4, D = 2.7, MAX = 6;
const inRug = (g) => g && Math.abs(g.x) < W / 2 + 0.25 && Math.abs(g.z) < D / 2 + 0.3;
const swatch = (r) => { const c = document.createElement('canvas'); c.width = c.height = 120; r.draw(c.getContext('2d'), 120, 120); return `<img src="${c.toDataURL()}" style="width:100%;height:100%;border-radius:12px" alt="">`; };

async function picnic(G) {
  const st = new Stage(G, { icon: 'fest_blossom', season: 0, tod: 'day' }); let dishes = [];
  return st.run(() => {
    village(st, { drift: 'petal', bunt: ['#f79ab8', '#fff3dc', '#a9d39a', '#ffd65c'] }); SEATS.forEach(([id, x, z, f]) => st.person(id, x, z, f)); st.put('me', -1, 2.35, Math.PI); st.put('you', 1, 2.35, Math.PI);
  }, async () => {
    await st.cam({ z: -0.2, y: 0.5, dist: 9.6, pitch: 0.66 }, 0.1); st.tell('First of all we need a rug. Which one shall we share?');
    const id = await st.choose(RUGS.map((r) => ({ id: r.id, label: r.label, html: swatch(r) })), { label: 'Choose a rug' });
    // unroll it by hand
    const cloth = rug(id, W, D), roll = make((k) => k.cyl(0.24, 0.24, D, { y: -D / 2, seg: 16, color: RUGS.find((r) => r.id === id).colour })); roll.rotation.x = Math.PI / 2; st.group.add(cloth, roll); let k = 0.03; const lay = () => { cloth.scale.x = Math.max(0.02, k); cloth.position.x = -W / 2 + (W * k) / 2; const s = 1 - k * 0.75; roll.position.set(-W / 2 + W * k, 0.24 * s, 0); roll.scale.set(s, 1, s); }; lay();
    st.tell('Swipe to the right to roll out the rug'); const hint = sticker(ARROW, 0.9, { base: false }); hint.position.set(0, 0.7, 0); st.group.add(hint); st.on((dt, t) => { hint.position.x = -W / 2 + W * k + 0.8 + Math.sin(t * 4) * 0.2; return hint.visible; });
    await st.until(new Promise((r) => { let px = null; const go = (d) => { k = clamp(k + Math.max(0, d) / W, 0, 1); roll.rotation.y += d * 2; lay(); if (rand() < 0.15) G.audio.sfx('step_grass', { vol: 0.4 }); if (k >= 0.985) r(); }; st.h = { down: (p) => { px = st.plane(p)?.x; }, move: (p) => { const g = st.plane(p); if (g && px !== null) { go((g.x - px) * 1.25); px = g.x; } }, up: () => { px = null; }, key: (e) => { if (e.code === 'ArrowRight' || e.code === 'KeyD') go(0.5); } }; }));
    st.h = null; k = 1; lay(); roll.visible = hint.visible = false; G.audio.sfx('pop'); st.burst(0, 0.2, 0, { n: 20, colours: ['#ffc4d6', '#fff'] });
    // the neighbours have brought something too
    for (const [, key, x, z] of [['marla', 'bread', -1.85, -0.98], ['pim', 'hazelnut', -0.02, -1.05], ['clementine', 'honey', 1.85, -0.98]]) { const p = plate(key, 0.86); p.position.set(x, 0.06, z); st.group.add(p); G.audio.sfx('boop'); await st.tween(0.25, (q) => p.position.setY(0.06 + Math.sin(q * Math.PI) * 0.5)); }
    st.say('marla', '[happy] I’ve brought plenty of bread. You bring all the lovely things to go with it.', { dur: 3 });
    // fill it
    const bag = Object.keys(G.state.inv).filter((q) => G.state.inv[q] > 0 && isFood(q)).sort((a, b) => (isDish(b) - isDish(a)) || item(b).sell - item(a).sell).slice(0, 16), left = Object.fromEntries(bag.map((q) => [q, Math.min(G.state.inv[q], 3)])), loan = { strawberry: 2, cheese: 1, rhubarb: 1, honey: 1 };
    const list = () => [...bag.filter((q) => left[q] > 0).map((q) => ({ id: q, key: q, label: item(q).name, n: left[q] })), ...(bag.length < 4 ? Object.keys(loan).filter((q) => loan[q] > 0 && !bag.includes(q)).map((q) => ({ id: 'loan_' + q, key: q, label: item(q).name, loan: true })) : [])];
    st.tell(bag.length ? 'Set out up to six tasty dishes on the rug' : 'Your bag is empty, so kind Tansy lends you a basket of food');
    const SLOT = [[-1.15, 0.05], [0, -0.1], [1.15, 0.05], [-1.6, 0.82], [0, 0.85], [1.6, 0.82]], keepIn = (m) => { m.position.x = clamp(m.position.x, -1.95, 1.95); m.position.z = clamp(m.position.z, -0.55, 1.05); m.position.y = 0.06; };
    const back = (it, n) => { if (it.loan) loan[it.key] += n; else left[it.key] += n; };
    const upd = () => { st.score(pips(dishes.length, MAX)); ready.on(dishes.length > 0); };
    const put = (it, g) => { if (dishes.length >= MAX) { st.tell('What a full rug! Now ring the bell'); return false; } let q = null; if (g) { if (!inRug(g)) return false; q = g; } else { const s = SLOT.find(([x, z]) => !dishes.some((d) => Math.hypot(d.position.x - x, d.position.z - z) < 0.5)) || SLOT[0]; q = { x: s[0], z: s[1] }; } const m = plate(it.key); m.position.set(q.x, 0.06, q.z); keepIn(m); m.userData.it = it; st.group.add(m); dishes.push(m); back(it, -1); G.audio.sfx('pop'); st.burst(m.position.x, 0.3, m.position.z, { n: 6, up: 1.4 }); tray.set(list()); upd(); return true; };
    let ring; const rung = new Promise((r) => { ring = r; }), tray = st.tray(list(), { label: 'Drag a dish, or tap it', cls: 'roomR', drop: (it, p) => put(it, p?.g), tap: (it) => put(it, null) }), ready = st.button('Ring the bell', () => ring(), { ic: 'bell' }); upd();
    let held = null; st.h = { down: (p) => { held = st.pick(p, dishes, 60); }, move: (p) => { if (!held) return; const g = st.plane(p); if (g) held.position.set(clamp(g.x, -2.8, 2.8), 0.25, clamp(g.z, -1.4, 2.4)); }, up: () => { if (!held) return; const m = held; held = null; if (inRug(m.position)) { keepIn(m); return; } m.removeFromParent(); dishes = dishes.filter((d) => d !== m); back(m.userData.it, 1); tray.set(list()); G.audio.sfx('pickup'); upd(); } };
    await st.until(rung); ready.remove(); tray.remove(); st.h = null;
    // the bell, then tasting
    G.audio.sfx('bell'); st.score(null); st.tell('Ding, ding! Everybody come and sit down'); for (const [pid] of SEATS) st.who(pid).play('sit'); st.put('me', -1.05, 2.3, Math.PI, 'sit'); st.put('you', 1.05, 2.3, Math.PI, 'sit'); await st.cam({ z: -0.7, y: 0.75, dist: 8.8, pitch: 0.52 }, 1.2);
    const fed = {}, used = dishes.map((m) => m.userData.it), total = Math.min(dishes.length, SEATS.length), wants = {}; let sum = 0, best = null, done; const fin = new Promise((r) => { done = r; }); for (const [pid] of SEATS) wants[pid] = st.who(pid).say(VOICE[pid].want, { kind: 'think', dur: 1e6, name: undefined });
    st.tell('Drag each dish to the neighbour who would love it most');
    const serve = async (m, pid) => {
      dishes = dishes.filter((d) => d !== m); fed[pid] = 1; wants[pid].close(); const a = st.who(pid), key = m.userData.key, l = taste(pid, key); sum += l; if (!best || l > best.l || (l === best.l && item(key).sell > item(best.key).sell)) best = { l, key, pid };
      const x = a.pos.x - O.x, z = a.pos.z - O.z, p0 = m.position.clone(), last = !dishes.length || Object.keys(fed).length >= SEATS.length; if (last) st.h = null;
      await st.tween(0.3, (q) => m.position.set(p0.x + (x * 0.78 - p0.x) * q, 0.06 + Math.sin(q * 3.14) * 0.4, p0.z + (z * 0.78 - p0.z) * q)); a.play('eat', { dur: 1.6 }); G.audio.sfx('chop', { vol: 0.5 }); await st.wait(0.9); m.userData.pic.scale.setScalar(0.34); a.emote(l === 3 ? 'heart' : l === 2 ? 'sparkle' : 'note', 1.1); if (l >= 2) { st.burst(x, 1.4, z, { n: 10 * l, up: 2 }); G.audio.sfx('sparkle'); } await st.wait(1); await st.say(pid, comment(pid, l), { dur: 2.6 }); if (last) done();
    };
    let h2 = null; st.h = { down: (p) => { h2 = st.pick(p, dishes, 70); if (h2) { G.audio.sfx('pickup'); h2.position.y = 0.5; } }, move: (p) => { if (!h2) return; const g = st.plane(p, 0.4); if (g) h2.position.set(clamp(g.x, -4.5, 4.5), 0.5, clamp(g.z, -4, 3)); }, up: (p) => { if (!h2) return; const m = h2; h2 = null; const t = st.pick(p, SEATS.filter(([q]) => !fed[q]).map(([q, x, z]) => ({ q, x, y: 0.8, z })), 130); if (t) serve(m, t.q).catch(() => {}); else { keepIn(m); st.tell('Drag it all the way across to a neighbour'); } } };
    await st.until(fin); for (const q in wants) wants[q].close(); st.h = null;
    st.tell('What a wonderful spread!'); st.say('you', '[love] I saved the very last corner of bread for the two of us.', { dur: 2.6 }); st.put('me', -0.45, 2.3, Math.PI, 'eat'); st.put('you', 0.45, 2.3, Math.PI, 'eat'); await st.cheer(3); await st.wait(1.2);
    for (const it of used) if (!it.loan) G.take(it.key, 1); const n = itemName(best.key); return { stars: starsOf(sum / Math.max(1, total) / 3, 0.5, 0.72), line: best.l === 3 ? `${PEOPLE[best.pid].first} simply loved the ${lower(n)}.` : `The ${lower(n)} was all gobbled up in a minute.`, memory: { dish: n, who: best.pid, n: total }, score: sum };
  });
}

/** Catch petals in a basket. No clock: they simply fall until the tree has had its fun. */
async function petals(G) {
  const st = new Stage(G, { icon: 'primrose', season: 0, tod: 'day' });
  return st.run(() => { village(st, { drift: 'petal', driftN: 26 }); const big = make((k) => tree(k, 0, 0, 2.5, 0, rng(4))); big.position.set(0, 0, -3); st.group.add(big); st.put('me', 0, 0.6, 0); st.put('you', 3.1, 0.2, -0.6); st.person('tansy', -3.4, -0.2, 0.7, { pose: 'sit' }); }, async () => {
    const me = st.bear('me'), bk = basket({ handle: false }), N = 26; bk.scale.setScalar(1.35); st.wear(me, bk, { drop: 0.1 }); await st.cam({ y: 1.9, dist: 9, pitch: 0.16 }, 0.1); st.tell('Slide from side to side and catch the falling petals'); let tx = 0, got = 0, fell = 0; const P = [], C = ['#ff9fc0', '#ffc4d6', '#fff'], upd = () => st.score(`${PETAL} ${got} caught`), aim = (p) => { tx = clamp(st.wall(p, 0.6).x, -4, 4); }; upd();
    st.h = { down: aim, move: aim, key: (e) => { if (/Left|KeyA/.test(e.code)) tx -= 1; if (/Right|KeyD/.test(e.code)) tx += 1; tx = clamp(tx, -4, 4); } };
    const r = rng(G.time.day * 7 + 3); for (let i = 0; i < N; i++) { const g = i % 9 === 8; P.push({ at: 0.6 + i * 0.95, x: r.range(-3.6, 3.6), a: r() * 7, g, v: st.easy ? 0.95 : 1.25 + i * 0.012, m: make((k) => { k.ball(g ? 0.17 : 0.14, { center: true, s: [1, 0.35, 1.5], color: g ? '#ffd24a' : C[i % 3], seg: 8 }); }) }); }
    let t = 0; await st.until(new Promise((res) => st.on((dt) => {
      t += dt; const v = clamp((tx - (me.pos.x - O.x)) * 7, -6, 6); me.pos.x += v * dt; me.vel = Math.abs(v); me._moved = true; me.heading = Math.abs(v) > 0.4 ? Math.sign(v) * 1.3 : 0;
      for (const p of P) { if (p.done || t < p.at) continue; if (!p.on) { p.on = 1; p.y = 5; p.t = 0; st.group.add(p.m); } p.t += dt; p.y -= p.v * dt; const x = p.x + Math.sin(p.t * 1.6 + p.a) * 0.8; p.m.position.set(x, p.y, 0.6); p.m.rotation.set(p.t * 1.5, p.t, Math.sin(p.t * 2)); if (p.y < 1.75 && p.y > 0.9 && Math.abs(x - (me.pos.x - O.x)) < (st.easy ? 1 : 0.68)) { p.done = 1; p.m.removeFromParent(); fell++; got += p.g ? 3 : 1; upd(); G.audio.sfx(p.g ? 'sparkle' : 'pop', { rate: 0.9 + (got % 8) * 0.06 }); st.burst(x, 1.6, 0.6, { n: p.g ? 16 : 6, up: 1.2, colours: ['#ffc4d6', '#ffd65c'] }); if (got === 10) st.say('you', '[laugh] Hee hee! You’ve got a petal on your nose!', { dur: 2.2 }); } else if (p.y < 0.05) { p.done = 1; fell++; const m = p.m; G.sched.after(1.5, () => m.removeFromParent()); } }
      if (fell >= N) { res(); return false; } })));
    st.h = null; me.play('cheer', { dur: 2 }); st.tell(`${got} petals! Tansy counted every single one`); await st.say('tansy', got > 20 ? '[surprised] That’s enough petals for a pillow, or a very small cloud.' : '[love] A whole pawful of springtime. That is plenty, my dears.', { dur: 3 }); return { score: got, gift: { primrose: got > 22 ? 3 : 2 }, line: `You caught ${got} petals, fluttering down like snow.` };
  });
}
const PETAL = svg('<path d="M32 6C50 18 52 40 32 58 12 40 14 18 32 6Z" fill="#ffb3cb" stroke="#5A3B2E" stroke-width="3"/>');

const BLOOMS = [['pink', '#f79ac0', 'Pink'], ['white', '#fffaf0', 'White'], ['yellow', '#ffd24a', 'Yellow'], ['red', '#e2504f', 'Red'], ['blue', '#7ea9ee', 'Blue'], ['purple', '#a77fdc', 'Purple']];
const bloomSvg = (c) => svg([0, 1, 2, 3, 4].map((i) => `<ellipse cx="32" cy="17" rx="10" ry="13" transform="rotate(${i * 72} 32 32)" fill="${c}" stroke="#5A3B2E" stroke-width="2.6"/>`).join('') + '<circle cx="32" cy="32" r="8" fill="#F4B740" stroke="#5A3B2E" stroke-width="2.6"/>');
/** Weave a crown of eight flowers and give it away. */
async function crowns(G, F) {
  const st = new Stage(G, { icon: 'daisy_white', season: 0, tod: 'day' }); let ring, T;
  return st.run(() => { village(st, { drift: 'petal', driftN: 30 }); T = table(2.6, 1.3, 0.62, '#8fcf7a'); T.position.z = 0.7; st.group.add(T); st.put('me', -2.2, 0.4, 0.7); st.put('you', 2.2, 0.4, -0.7); st.person('juniper', -0.95, -0.95, 0.15); st.person('pim', 0.95, -0.95, -0.15); }, async () => {
    const cols = [], at = T.userData.top + 0.05, pad = (c) => { const o = c.slice(); while (o.length < 8) o.push('#7dbb62'); return o; }, draw = () => { ring?.removeFromParent(); ring = crown(cols.length ? pad(cols) : []); ring.scale.setScalar(2.1); ring.position.set(0, at, 0.7); st.group.add(ring); }; draw();
    await st.cam({ y: 0.9, z: 0.4, dist: 4.3, pitch: 0.62 }, 0.1); st.tell('Weave eight pretty flowers into your crown'); st.say('juniper', '[think] Follow your heart, dear, but do go easy on the red.', { dur: 3 });
    const upd = () => st.score(pips(cols.length, 8, cols)); upd(); let fin; const full = new Promise((r) => { fin = r; }), add = (it) => { if (cols.length >= 8) return true; cols.push(it.c); draw(); upd(); G.audio.sfx('pop', { rate: 0.8 + cols.length * 0.07 }); const a = (cols.length - 1) / 8 * 6.283 + 1.57; st.burst(Math.cos(a) * 0.5, at + 0.1, 0.7 + Math.sin(a) * 0.5, { n: 7, up: 1.2, colours: [it.c, '#fff'] }); if (cols.length === 8) G.sched.after(0.5, fin); return true; };
    const tr = st.tray(BLOOMS.map(([id, c, l]) => ({ id, c, label: l, html: bloomSvg(c) })), { label: 'Drag flowers on, or tap', drop: (it, p) => (p.g && Math.hypot(p.g.x, p.g.z - 0.7) < 1.6 ? add(it) : false), tap: add }); await st.until(full); tr.remove(); st.score(null); G.audio.sfx('sparkle');
    st.tell('And who shall wear the crown?'); const you = G.partner, me = G.player, w = await st.choose([{ id: 'you', label: you.name, html: faceOf(G, you) }, { id: 'me', label: me.name, html: faceOf(G, me) }, { id: 'juniper', label: 'Juniper', icon: 'juniper' }, { id: 'pim', label: 'Pim', icon: 'pim' }]), a = st.who(w); ring.removeFromParent(); const wr = st.wear(a, crown(cols)); wr.m.scale.setScalar(a.pid === 'pim' ? 0.75 : 1.05); G.audio.sfx('sparkle');
    st.look(w, 0, 6); await st.cam({ x: (a.pos.x - O.x) * 0.8, z: 0.2, y: 1, dist: 4.4, pitch: 0.28 }, 0.8); a.play('happy', { dur: 2.4 }); a.emote('heart', 1); const kinds = new Set(cols).size; await st.wait(1); await st.say(w, w === 'you' ? '[love] I’m never, ever taking this off, not even in the bath!' : w === 'me' ? '[proud] I feel terribly grand and important now.' : w === 'juniper' ? (kinds > 4 ? '[love] So many colours! It seems to hum, and I do like the humming.' : '[happy] It’s calm and clear and rather clever. Thank you so much.') : '[excited] Is it a hat that you can EAT? No? It’s still the best hat ever!', { dur: 3.4 });
    if (w === 'you' || w === 'me') F.wear(a.id, cols); else G.people?.addFriend?.(w, 15); return { line: `${a.name} is proudly wearing your flower crown.`, memory: { crown: w === 'you' || w === 'me' ? a.id : w } };
  });
}

export default {
  id: 'blossom', main: { icon: 'fest_blossom', label: 'Join the picnic', play: picnic },
  sides: [{ id: 'petals', icon: 'primrose', label: 'Catch petals', play: petals }, { id: 'crown', icon: 'daisy_pink', label: 'Flower crowns', play: crowns }],
  us: {
    label: 'Sit under the tree', tod: 'gold', set(st) { village(st, { drift: 'petal', driftN: 120 }); const b = make((k) => tree(k, 0, 0, 2.3, 0, rng(4))); b.position.set(0.2, 0, -2.2); const c = plate('strawberry', 0.8); c.position.set(0, 0.06, 0.72); st.group.add(b, rug('gingham', 2.8, 1.9), c); },
    lines: (c) => [c.last ? '[love] We sat in this very spot last year, and I think the tree remembers.' : '[excited] It’s our very first spring in the valley. Just smell that air!', '[worried] Now, here’s a problem. There is only one strawberry left.'], ask: '[think] So who is going to have it?', choices: [{ id: 'you', text: 'You have it', act: 'eat', reply: '[happy] Then I shall give you half of it back, because those are the rules.' }, { id: 'half', text: 'Half each', act: 'eat', reply: '[laugh] Exactly half each! Well, very nearly half.' }, { id: 'boop', text: 'Boop their nose with it', act: 'boop', reply: '[laugh] Hee hee! Now my nose smells of strawberry jam.' }], end: '[love] Shall we sit under this tree again next year? Do you promise?',
  },
  memory: (m) => (m.dish ? `you brought ${lower(m.dish)}` : null),
};
