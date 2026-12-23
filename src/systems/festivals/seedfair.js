// Seed Fair, Spring 13: wind-up snail races, and a table where rare seeds change paws.
import { Stage, make } from './stage.js';
import { village } from './set.js';
import { table, plate, basket } from './props.js';
import { rand, rng, clamp } from '../../core/util.js';
import { item, itemName } from '../../data/items.js';
import { PEOPLE } from '../../data/people.js';
import { lower } from './voices.js';
import { starsOf, power, fit } from './play.js';

const BUNT = ['#a9d39a', '#ffd65c', '#f3a08c', '#fff3dc'];
export const snail = (c) => {
  const B = '#f2d6a6', m = make((k) => { k.ball(0.2, { center: true, x: 0.05, y: 0.1, s: [2, 0.55, 0.9], color: B }); k.ball(0.16, { center: true, x: 0.4, y: 0.26, color: B }); for (const z of [-1, 1]) { k.cyl(0.018, 0.018, 0.2, { x: 0.44, y: 0.34, z: z * 0.07, color: B, seg: 6 }); k.ball(0.05, { center: true, x: 0.44, y: 0.57, z: z * 0.07, color: '#3a2a22', seg: 8 }); } k.ball(0.32, { center: true, x: -0.08, y: 0.42, s: [1, 1, 0.75], color: c }); for (const s of [-1, 1]) { k.torus(0.18, 0.034, { x: -0.08, y: 0.42, z: s * 0.21, color: '#fff3dc', seg: 18 }); k.torus(0.075, 0.03, { x: -0.06, y: 0.43, z: s * 0.23, color: '#fff3dc', seg: 12 }); } });
  const key = make((k) => { k.cyl(0.026, 0.026, 0.2, { color: '#d9a93c', seg: 8 }); for (const s of [-1, 1]) k.torus(0.075, 0.026, { x: s * 0.08, y: 0.26, color: '#d9a93c', seg: 12 }); }); key.position.set(-0.08, 0.7, 0); m.add(key); m.userData.key = key; return m;
};
const LANES = [-1.6, -0.55, 0.5, 1.55], X0 = -4.6, X1 = 4.6;
async function race(G) {
  const st = new Stage(G, { icon: 'fest_seedfair', season: 0 }), RIV = [['tilly', '#7CBFE0', 'Sir Slow'], ['pim', '#F4B740', 'Zoom'], ['clementine', '#a77fdc', 'Tuesday']]; let S;
  return st.run(() => {
    village(st, { bunt: BUNT }); const track = make((k) => { k.box(10.4, 0.05, 4.5, { color: '#d9b27c', noise: 0.05 }); for (const z of [-2.15, -1.08, -0.02, 1.03, 2.08]) k.box(10.4, 0.09, 0.07, { z, color: '#fff3dc', noise: 0 }); for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) k.box(0.22, 0.02, 0.54, { x: X1 + 0.1 + j * 0.22, y: 0.05, z: -1.9 + i * 0.54, color: (i + j) % 2 ? '#5a3b2e' : '#fffaf0', noise: 0 }); }); track.position.z = 0; st.group.add(track);
    S = [...RIV.map(([, c]) => snail(c)), snail('#D9486E')]; S.forEach((m, i) => { m.position.set(X0, 0.06, LANES[i]); m.scale.setScalar(1.25); st.group.add(m); }); RIV.forEach(([id], i) => st.person(id, -3 + i * 3, -3.4, 0)); st.put('me', -2.2, 3.2, Math.PI); st.put('you', 0, 3.2, Math.PI);
  }, async () => {
    await st.cam({ y: 0.5, z: -0.2, dist: 10.6, pitch: 0.62 }, 0.1); let pts = 0, wins = 0; const r = rng(G.time.year * 31 + 7);
    await st.say('tilly', '[happy] There are three races. Wind up your snail, but not too much!', { dur: 3 });
    for (let h = 0; h < 3; h++) {
      const from = 0.6 + h * 0.05, to = from + 0.17 - h * 0.025; S.forEach((m, i) => { m.position.x = X0; }); st.score(`Race ${h + 1} of 3`); st.tell('Hold down to wind the little key, and let go in the green!'); const K = S[3].userData.key; let tick = 0;
      const v = await power(st, 'Wind', { from, to, speed: 0.42 + h * 0.08, onTick: (q) => { K.rotation.y = q * 22; const n = Math.floor(q * 14); if (n !== tick) { tick = n; G.audio.sfx('tap', { rate: 0.8 + q, vol: 0.5 }); } } }), f = fit(v, from, to);
      if (v > 0.97) { G.audio.sfx('boop'); st.burst(X0, 0.8, LANES[3], { n: 12, colours: ['#d9a93c'] }); st.say('you', '[surprised] Boing! Oh dear, that was one turn too many.', { dur: 2.2 }); } else if (f === 1) { G.audio.sfx('sparkle'); st.say('you', '[excited] A perfect tick! Just listen to it hum.', { dur: 2 }); }
      await st.wait(0.9); for (const c of ['Three', 'Two', 'One', 'Go!']) { st.tell(c); G.audio.sfx(c === 'Go!' ? 'bell' : 'boop'); await st.wait(c === 'Go!' ? 0.1 : 0.55); }
      st.tell('Tap your snail to cheer it on!'); const V = [0, 1, 2].map(() => 1.12 + r() * 0.24 + h * 0.03), X = [0, 0, 0, 0], end = []; V.push(0.86 + f * 0.46); let boost = 0, cd = 0, cheers = 0, t = 0;
      const cheer = () => { if (cd > 0 || cheers >= 8) return; cd = 0.45; cheers++; boost = 0.6; G.audio.sfx('boop', { rate: 1.2 + cheers * 0.05 }); st.burst(S[3].position.x, 0.9, LANES[3], { n: 6, up: 1.5, colours: ['#D9486E', '#fff'] }); }; st.h = { down: cheer, key: cheer }; const cb = st.button('Go go go!', cheer);
      await st.until(new Promise((res) => st.on((dt) => {
        t += dt; cd -= dt; boost = Math.max(0, boost - dt * 1.4); for (let i = 0; i < 4; i++) { if (X[i] >= 1) continue; const w = 1 + Math.sin(t * (2 + i * 0.4) + i * 2 + h) * 0.28, q = V[i] * w * (1 - Math.min(0.25, t * 0.02)) + (i === 3 ? boost * 0.55 : 0); X[i] += (q * dt) / (X1 - X0); const m = S[i]; m.position.x = X0 + (X1 - X0) * Math.min(1, X[i]); m.scale.set(1.25 * (1 + Math.sin(t * 9 + i) * 0.06), 1.25 * (1 - Math.sin(t * 9 + i) * 0.05), 1.25); m.userData.key.rotation.y -= dt * 8; if (X[i] >= 1) { end.push(i); G.audio.sfx(end.length === 1 ? 'fanfare' : 'pop'); } }
        if (end.includes(3) && end.length >= 1 && (end.length >= 3 || t > 14 || end[0] === 3)) { res(); return false; } })));
      cb.remove(); st.h = null; const pl = end.indexOf(3); pts += [3, 2, 1, 0][pl]; if (!pl) { wins++; st.bear('me').play('cheer', { dur: 2 }); st.burst(X1, 0.8, LANES[3], { n: 30 }); } st.tell(['First place! What a marvellous snail!', 'Second place! Ever so close!', 'Third place! It stopped to enjoy the view.', 'Fourth place. It stopped to have a little think.'][pl]); const w = end[0] < 3 ? RIV[end[0]] : null; if (w) st.say(w[0], `[excited] ${w[2]} wins the race! Good old ${w[2]}!`, { dur: 2 }); await st.wait(2.2);
    }
    await st.cheer(2); return { stars: starsOf(pts / 9, 0.34, 0.66), score: pts, line: wins ? `Hooray! Your snail won ${wins === 1 ? 'a race' : wins + ' races'}!` : 'Your snail didn’t win, but it had a lovely day out.', memory: { wins } };
  });
}
/** Three neighbours, three rare packets. Each wants one thing from your bag. */
async function swap(G, F) {
  const st = new Stage(G, { icon: 'seedbag', season: 0 }), r = rng(G.time.year * 77 + 5), OFF = [
    ['quill', 'forage', 'something from the wood', (k) => item(k).cat === 'forage', [['blueberry_seed', 3], ['cranberry_seed', 3], ['wildseeds', 12]]],
    ['tilly', 'crop', 'something you grew', (k) => item(k).cat === 'crop', [['watermelon_seed', 3], ['sweetcorn_seed', 4], ['pumpkin_seed', 3]]],
    ['juniper', 'flower', 'a flower or a shell', (k) => ['flower', 'shell'].includes(item(k).cat), [['rose_red_seed', 5], ['cosmos_yellow_seed', 5], ['sunflower_seed', 5]]]].map(([id, icon, want, ok, l]) => ({ id, icon, want, ok, give: l[Math.floor(r() * l.length)] })), did = F.s.swap ??= {}; const yr = G.time.year;
  return st.run(() => {
    village(st, { bunt: BUNT }); const T = table(6.4, 1.2, 0.72, '#7CBFE0'); T.position.z = -0.2; st.group.add(T); OFF.forEach((o, i) => { st.person(o.id, -2.1 + i * 2.1, -1.35, 0).lift = 0.5; const p = plate(o.give[0], 1.1); p.position.set(-2.1 + i * 2.1, T.userData.top + 0.02, -0.15); st.group.add(p); o.p = p; if (did[o.id] === yr) p.visible = false; }); st.group.add(make((k) => k.box(5.8, 0.5, 1, { z: -1.45, color: '#b98a58' }))); const b = basket(); b.position.set(3.4, 0, 0.8); st.group.add(b); st.put('me', -0.6, 1.5, Math.PI); st.put('you', 0.7, 1.6, Math.PI);
  }, async () => {
    await st.cam({ y: 0.8, z: -0.4, dist: 7.4, pitch: 0.34 }, 0.1); let got = 0;
    for (;;) {
      const L = OFF.filter((o) => did[o.id] !== yr); if (!L.length) break; st.tell('Whose seeds would you like to swap for?');
      const id = await st.choose([...L.map((o) => ({ id: o.id, label: `${itemName(o.give[0])} ×${o.give[1]}`, icon: o.give[0] })), { id: 'bye', label: 'All done', icon: 'tick' }]); if (id === 'bye') break; const o = L.find((q) => q.id === id); st.look('me', o.p.position.x, -1.4); await st.say(id, `[happy] I would be ever so pleased to have ${o.want}.`, { dur: 2.2 });
      const key = await st.until(G.ui.pickItem({ title: `Give ${PEOPLE[id].first} ${o.want}`, filter: o.ok, empty: `You haven’t got anything like that today. Don’t worry, ${PEOPLE[id].first} will keep the seeds safe for you.` })); if (!key) continue; G.take(key, 1); G.add(o.give[0], o.give[1]); did[id] = yr; got++; o.p.visible = false; G.audio.sfx('gift'); st.burst(o.p.position.x, 1.2, 0, { n: 18 }); st.who(id).play('happy', { dur: 1.6 }); G.people?.addFriend?.(id, 10); await st.say(id, `[excited] A ${lower(itemName(key))}! Then we have ourselves a deal.`, { dur: 2.2 });
    }
    return { line: got ? `You swapped for ${got} rare ${got === 1 ? 'packet' : 'packets'} of seeds for your garden.` : 'You had a good look at every single packet.' };
  });
}
export default {
  id: 'seedfair', main: { icon: 'fest_seedfair', label: 'Race a snail', play: race }, sides: [{ id: 'swap', icon: 'seedbag', label: 'Swap seeds', play: swap }],
  us: {
    label: 'Plant one seed together', set(st) { village(st, { bunt: BUNT }); const p = make((k) => { k.lathe([[0, 0], [0.26, 0], [0.36, 0.4], [0.4, 0.4], [0.4, 0.46], [0.31, 0.46], [0.3, 0.38], [0, 0.38]], { color: '#d2784f' }); k.cyl(0.3, 0.3, 0.02, { y: 0.38, color: '#6b4530' }); }); p.position.set(0, 0, 0.6); st.group.add(p); st.pot = p; },
    lines: ['[surprised] Look! Tilly gave me a mystery seed, and there’s no name on it.', '[think] It might grow into anything at all. It might even be a biscuit.'], ask: '[happy] What do you hope it will turn out to be?',
    choices: [{ id: 'tree', text: 'A tall tree', act: 'think', reply: '[love] With a little bench underneath it, just big enough for two.' }, { id: 'flower', text: 'A blue flower', act: 'happy', reply: '[happy] A blue one! As blue as the sky on washing day.' }, { id: 'biscuit', text: 'Definitely a biscuit', act: 'happy', reply: '[laugh] Then we shall have to plant a cup of tea right beside it.' }],
    play: async (st) => { const s = make((k) => { k.cyl(0.02, 0.025, 0.3, { color: '#6fae55' }); for (const q of [-1, 1]) k.ball(0.1, { center: true, x: q * 0.1, y: 0.3, s: [1.2, 0.35, 0.7], rz: q * 0.4, color: '#8fcf7a' }); }); s.position.set(0, 0.4, 0.6); s.scale.setScalar(0.01); st.group.add(s); st.G.audio.sfx('sparkle'); await st.tween(1.4, (k) => s.scale.setScalar(Math.max(0.01, k))); st.burst(0, 0.7, 0.6, { n: 14 }); }, end: '[surprised] Oh, would you look at that! It’s growing already!',
  }, memory: (m) => (m.wins ? `your snail won ${m.wins === 1 ? 'a race' : m.wins + ' races'}` : null),
};
