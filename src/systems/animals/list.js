// Who lives here: a list of every animal with moods, and the doorway where you can call someone out for a cuddle.
import { el } from '../../core/util.js';
import { ico, icon } from '../../ui/ui.js';
import { item } from '../../data/items.js';
import { KINDS, PETS, HOMES, TEMPERS, MOODS, moodOf, kindOf, HIVE } from './data.js';
import { portrait, clearPortraits } from './pics.js';
import { status } from './care.js';

function row(sys, a, { go, w } = {}) {
  const G = sys.G, K = kindOf(a.kind), pet = !!PETS[a.kind], pic = el('span.pic.an-face'), m = moodOf(a); G.sched.wait(0.02 + (a.id % 9) * 0.02).then(() => pic.isConnected && pic.append(portrait(G, a.kind, a.coat, 76, { bg: '#e6f2dc' })));
  return el('div.row.an-row', {}, pic, el('div.grow', {}, el('b', { text: a.name }), el('small', { text: `${TEMPERS[a.temper]?.name || 'Cuddly'} ${K.name.toLowerCase()}. ${pet ? 'Follows you all about' : status(a)}.` }), el('small', { text: a.treatKnown ? `Favourite treat: ${item(a.treat).name.toLowerCase()}` : 'Favourite treat: still a mystery!' })),
    el('div.an-mood', { class: 'm' + m }, el('div.an-hearts', {}, [0, 1, 2, 3, 4].map((i) => el('span', { class: a.happy >= 12 + i * 19 ? 'on' : '', html: icon('em_heart') }))), el('small', { text: MOODS[m] })),
    go ? el('button.btn', { onclick: () => go(a), text: 'Visit' }) : null, el('button.btn.plain.small', { text: 'Rename', onclick: () => rename(sys, a, w()) }));
}
function rename(sys, a, w) {
  const G = sys.G, i = el('input', { type: 'text', maxLength: 14, value: a.name, style: { width: '100%' } }), v = G.ui.window({ title: `A new name for ${a.name}`, icon: 'paw', width: 520, body: el('div', {}, i, el('div.an-names', {}, kindOf(a.kind).names.slice(0, 5).map((n) => el('button.btn.plain.small', { text: n, onclick: () => (i.value = n) })))), foot: el('button.btn', { text: 'That is the one', onclick: () => { const n = i.value.trim(); if (n) { a.name = n.slice(0, 14); const b = sys.herd.get(a.id); if (PETS[a.kind]) sys.pets.rename(a); else if (b?.actor) b.actor.name = a.name; G.save(); } v.close(); w?.refresh(); } }) });
}
/** Every animal and pet, in one window. */
export function openList(sys) {
  const G = sys.G, s = sys.s; const w = G.ui.window({ title: 'Our animals', icon: 'paw', width: 900, cls: 'an-list', onClose: () => clearPortraits(), body: (b, win) => {
    const W = () => win; if (!s.list.length && !s.pets.length && !s.hives.length) { b.append(el('div.empty', { text: 'Nobody has moved in just yet. Alder, over in Thimblebrook, knows some hens who are looking for a home.' })); return; }
    for (const p of s.pets) b.append(row(sys, p, { w: W })); for (const id in HOMES) { const l = sys.at(id); if (!l.length) continue; const d = Math.floor(sys.daysLeft(id)); b.append(el('h3.an-h', {}, `${HOMES[id].name[0].toUpperCase() + HOMES[id].name.slice(1)} (${l.length} of ${sys.cap(id)})`, el('small', { text: d >= 1 ? `Trough: enough for ${d} rainy day${d > 1 ? 's' : ''}` : 'Trough: empty' }))); for (const a of l) b.append(row(sys, a, { w: W })); }
    if (s.hives.length) { const n = s.hives.reduce((q, h) => q + h.ready, 0); b.append(el('div.row.an-row', {}, el('span.pic', { html: icon('honey') }), el('div.grow', {}, el('b', { text: `Bees, ${s.hives.length} of 4 hives` }), el('small', { text: n ? `${n} honey ready` : `Next honey in ${Math.max(1, HIVE.every - Math.max(...s.hives.map((h) => h.since)))} day or so` })))); }
  } }); return w;
}
/** At a home's door: see who is inside or about, and choose one to visit. */
export function openHome(sys, id) {
  const G = sys.G, H = HOMES[id], l = sys.at(id); if (!l.length) { G.audio.sfx('knock'); G.player.say(id === 'stable' ? 'It smells of fresh hay. Ponies are next!' : 'It’s empty and very tidy. Alder has animals who would love it.'); return; } G.audio.sfx('door');
  const w = G.ui.window({ title: `Who is living in ${H.the}?`, icon: 'paw', width: 900, cls: 'an-list', body: (b, win) => { for (const a of l) b.append(row(sys, a, { w: () => win, go: (q) => { w.close(); visit(sys, q); } })); }, onClose: () => clearPortraits() }); return w;
}
/** Bring one animal to the doorway if it is indoors, then open the care view. */
export async function visit(sys, rec) {
  const G = sys.G, b = sys.herd.get(rec.id); if (!b) return; if (!b.actor) b.make(); const a = b.actor, H = b.home, P = G.player;
  if (b.st === 'in') { b.hold('visit'); a.hidden = false; a.ghost = false; a.lift = 0; a.place(H.door.x, H.door.z + 0.1, 0); const t = { x: H.door.x, z: H.door.z + 0.55 + b.K.size.r }; G.audio.sfx('door'); sys.yards.straw(t.x, t.z); await G.sched.tween(0.7, (k) => { a.pos.z = H.door.z + (t.z - H.door.z) * k; a.vel = 0.8; a._moved = true; }); if (P.distTo(a) > 2.2 || P.distTo(a) < b.K.size.r + 0.3) await P.walkTo(t.x + b.K.size.r + 0.7, t.z + 0.4, { near: 0.3 }); b.back = true; }
  else if (b.st === 'swim') { G.ui.toast(`${rec.name} is having a swim. Try again once those feet are on dry land.`, 'paw'); return; }
  else { b.hold('visit'); await P.walkTo(a.pos.x, a.pos.z, { near: 1.1 + b.K.size.r }); }
  await sys.care(b); if (b.back) { b.back = false; if (!sys.wantOut(b)) { b.go('home', 6); b.wait = 0.2; } }
  sys.yards.straw(null);
}
