// Something in the shared world was changed by the other player. The saved world is already right; this puts the picture right too.
// paths: the changed places as text, like 'farm.so.yard.g' or 'house.rooms.main.items'. See net/sync.js.
import { PLOTS } from '../world/layout.js';
import { KEEPSAKES } from '../data/keepsakes.js';
import { idx } from '../systems/farm/tiles.js';
const run = (name, fn) => { try { fn(); } catch (e) { console.error(`[refresh ${name}]`, e); } };
export function refresh(G, paths) {
  const has = (re) => paths.some((p) => re.test(p)), ids = (re) => new Set(paths.map((p) => re.exec(p)?.[1]).filter(Boolean));
  if (has(/^farm\./)) run('farm', () => farm(G, has, ids));
  if (has(/^house\./)) run('house', () => house(G, ids, has));
  if (has(/^builder\./)) run('builder', () => { G.buildings?.refresh?.(); G.buildings?.farm?.(); });
  if (has(/^animals\.(list|hives|trough|pets|call)/)) run('animals', () => animals(G, has));
  if (has(/^animals\.(cartAt|tack)/)) run('cart', () => G.animals?.ride?.parked()); if (has(/^animals\.tack/)) run('tack', () => G.animals?.ride?.dress());
  if (has(/^heart(\.|$)/)) run('heart', () => G.heart?.sync()); if (has(/^post\.box/)) run('post', () => G.bus.emit('post'));
  if (has(/^forage\./)) run('forage', () => { const F = G.forage; F.list = F.list.filter((o) => { if (!F.s.got.includes(o.id)) return true; if (!o.mesh.parent) return true; o.mesh.removeFromParent(); G.world.removeSpot(o.id); return true; }); });
  if (G.state.flags.gardenopen && has(/^flags\.gardenopen/)) run('gate', () => { G.audio.sfx('gate'); G.buildings?.gardenGate?.(true); G.world.grid.unblock('gardengate'); });
  for (const id of ids(/^bears\.(bo|ba)\.(?:look|outfit)/)) run('bear', () => { const a = G.bears[id], b = G.state.bears[id]; a.look = b.look; a.creature.setLook(b.look); a.creature.setOutfit(b.outfit); G.bus.emit('outfit', id); });
  if (has(/^festivals\.crown/)) run('crown', () => G.festivals._crowns()); if (has(/^festivals\.party/)) run('cake', () => G.festivals._cakeProp());
  if (has(/^inv\./)) G.bus.emit('inv'); G.bus.emit('shared', paths);
}
function farm(G, has, ids) {
  const F = G.farm, T = F.T, W = G.world; if (!T) return; const plots = new Set([...ids(/^farm\.so\.([^.]+)/), ...ids(/^farm\.ob\.([^.]+)/)]);
  for (const p of PLOTS) if (plots.has(p.id) || has(/^farm\.(so|ob)$/)) { const { tiles, gone, grown } = T.take(p); for (const o of gone) { const id = 'ob' + o.id; T.remove(o); W.grid.unblock(id); F._vanish(id); if (gone.length < 4) F._burst(o.cx, 0.35, o.cz, ['#8fae4a', '#b98a5e'], 6); } for (const [c, x, z] of grown) F._grow(c, x, z, p.id); for (const i of tiles) F._show(i); }
  if (has(/^farm\.flowers/)) { for (const [i, t] of [...F.things]) if (t.k === 'fl' && !F.s.flowers[i]) { F.things.delete(i); F._show(i); } for (const k in F.s.flowers) { F.things.set(+k, { k: 'fl' }); F._show(+k); } }
  if (has(/^farm\.spr/)) { const now = new Map(F.s.spr.map((p) => [p.i, p])); for (const [i, t] of [...F.things]) if (t.k === 'sp' && !now.has(i)) { F.things.delete(i); F._show(i); } for (const [i, p] of now) { F.things.set(i, { k: 'sp', p }); F._show(i); } }
  if (has(/^farm\.trees/)) for (const t of F.s.trees) { const i = idx(t.x, t.z), was = F.things.get(i); if (was?.t !== t) { if (was) { W.removeSpot('tr' + i); W.grid.unblock('tr' + i); } F._addTree(t); } F._showTree(t); }
  if (has(/^farm\.giants/)) { const key = (g) => 'gi' + g.x + '_' + g.z, now = new Set(F.s.giants.map(key)); for (let i = 0; i < T.giant.length; i++) T.giant[i] = 0; for (const g of F.s.giants) { for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) T.giant[idx(g.x + a, g.z + b)] = 1; if (!F.pool.has(key(g))) F._showGiant(g); F.giantKeys.add(key(g)); } for (const k of [...F.giantKeys]) if (!now.has(k)) { F.giantKeys.delete(k); W.grid.unblock(k); if (F.pool.has(k)) F._vanish(k); } }
  if (has(/^farm\.big/)) for (const i of has(/^farm\.big$/) ? Object.keys(F.s.big) : ids(/^farm\.big\.(\d+)/)) F._show(+i);
  if (has(/^farm\.herbs/)) F._herbs();
  for (const id of ids(/^farm\.keep\.([^.]+)/)) if (!F.keepObj[id] && F.s.keep[id]) { F._keepsake(id); G.ui.toast(`${G.partner.name} found ${KEEPSAKES[id].name}!`, 'keep_' + id); G.audio.sfx('sparkle'); }
  if (has(/^farm\.done/)) { G.animals?.yards.refresh(); G.buildings?.farm?.(); }
  F._ring(); if (F.q.length) F._marks();
}
function house(G, ids, has) {
  const H = G.house; if (!H?.R) return;
  for (const id of ids(/^house\.rooms\.([^.]+)/)) {
    const R = H.R[id]; if (!R) { if (H.open(id)) H.addRoom(id); continue; } R.s = H.s.rooms[id]; const D = H.decor, mine = D.on && D.R === R ? D.sel : null;
    if (!R.out && has(new RegExp(`^house\\.rooms\\.${id}(\\.(style|kind).*)?$`))) H._shell(id);
    const now = new Set(R.s.items.map((it) => it.n)); for (const n of [...R.meshes.keys()]) if (!now.has(n)) H.hide(R, { n }); if (D.on && D.R === R) { D.undos = []; if (mine && !now.has(mine.n)) D.lost(); }
    for (const it of R.s.items) { const m = R.meshes.get(it.n); if (it !== mine && (!m || m.userData.it !== it || m.userData.sig !== H.sig(it))) H.show(R, it); }
  }
  if (has(/^house\.rooms/)) H._lamps(); if (H.decor.on) H.decor.draw();
}
function animals(G, has) {
  const A = G.animals; if (!A?.herd) return; const now = new Map(A.s.list.map((a) => [a.id, a]));
  for (const [id, b] of [...A.herd]) if (!now.has(id)) { b.remove?.(); A.herd.delete(id); } else b.rec = now.get(id);
  for (const [id, a] of now) if (!A.herd.has(id)) A.greet(a);
  if (has(/^animals\.pets/)) A.pets.match(); A.yards.refresh(); A.yards.levels();
}
