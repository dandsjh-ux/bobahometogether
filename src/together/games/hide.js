import { el, hash01 } from '../../core/util.js';
import { icon } from '../../ui/ui.js';
import { COTTAGE, zoneAt } from '../../world/layout.js';
// Played on the farm itself. The hiding bear turns into something that belongs there, but only while standing quite still.
const AS = [['bramble', 'Brambles', 'ob_bramble0'], ['stone', 'A stone', 'ob_stone1'], ['grass', 'Long grass', 'ob_grass1'], ['log', 'A log', 'ob_log0']], COUNT = 20, LIMIT = 90, NM = { bo: 'Bo', ba: 'Ba' };
const inside = (p) => zoneAt(p.x, p.z)?.id === 'home';
export default {
  id: 'hide', name: 'Hide and Seek', icon: 'keep_bramble', world: true, text: 'Hide on the farm, dressed as a bush.', how: 'One bear counts while the other one hides on the farm. Stand still to turn into a bush, a stone, some grass or a log. Then swap over. The quicker finder wins!',
  css: `#g2.g-hide .body{pointer-events:none;align-items:flex-end}#g2.g-hide .foot{padding-bottom:0}#g2.g-hide .foot .btn{min-height:64px;font-size:24px}#g2.g-hide .foot button.as{width:96px;min-height:84px;border-radius:24px 20px 26px 19px;border:4px solid var(--cream3);background:#fffdf6;font:700 18px/1.05 'Baloo 2';color:var(--cocoa);padding:4px}#g2.g-hide .foot button.as .ico{display:block;width:40px;height:40px;margin:0 auto}#g2.g-hide .foot button.as.on{border-color:var(--leaf);background:#eaf6dd}#g2 .count{position:fixed;inset:0;z-index:5;background:#5A3B2E;color:#FFF7E8;display:grid;place-items:center;text-align:center;font:800 40px/1.2 'Baloo 2'}#g2 .count b{display:block;font-size:130px;line-height:1;color:#F4B740}body.hs #ring,body.hs #tabs,body.hs #hint,body.hs #act,body.hs #mate,body.hs #purse,body.hs #clock,body.hs #place{display:none!important}`,
  make(T) {
    const G = T.G, P = G.player, p = G.partner, B = document.body.classList, time = { bo: null, ba: null }; let leg = -1, s = null; B.add('hs'); T.foot.replaceChildren(); G.farm?.setTool?.('paw');
    const prop = (d) => { if (!d) return G.farm.pool.drop('hide2'); const [, , type] = AS[d.k]; G.farm.pool.put('hide2', type, { x: d.x, z: d.z, y: G.world.height(d.x, d.z), ry: d.r, s: 1.05 }); };
    const show = () => { prop(null); P.hidden = false; if (!p.remote) p.hidden = false; };
    const next = () => {
      leg++; if (leg > 1) { const { bo, ba } = time, win = bo === ba ? null : bo < ba ? 'bo' : 'ba', t = (v) => (v >= LIMIT ? 'didn’t find anybody' : `needed ${v} ${v === 1 ? 'second' : 'seconds'}`); stop(); T.finish({ win, text: `Bo ${t(bo)}, and Ba ${t(ba)}.` }); return; }
      const seeker = leg ? T.first : T.other(T.first), mine = seeker === T.me; s = { seeker, mine, t: 0, phase: 'count', still: 0, k: 0, sat: null, cool: 0 }; show(); T.turn(null, ''); G.lock('hs0'); G.ui.fade(async () => { if (G.world.loc !== 'out') await G.world.enter('out', COTTAGE.door.x, COTTAGE.door.z + 1.6, 0, { fade: false, withPartner: false }); P.place(COTTAGE.door.x + (T.me === 'bo' ? -0.6 : 0.6), COTTAGE.door.z + 1.8, 0, 'out'); G.cam.snap(); }).then(() => G.unlock('hs0'));
      if (mine) { T.foot.replaceChildren(); s.cover = el('div.count', {}, el('div', {}, 'No peeking!', el('b', { text: COUNT }), `${NM[T.them]} is hiding…`)); T.root.append(s.cover); G.lock('hs'); } else { T.foot.replaceChildren(...AS.map(([id, name], i) => { const b = el('button.as' + (i ? '' : '.on'), { onclick: () => { s.k = i; T.sfx('tap'); for (const q of T.foot.children) q.classList.toggle('on', q === b); if (s.sat) sit(); } }, el('span.ico', { html: icon({ bramble: 'sickle', stone: 'hammer', grass: 'flower', log: 'axe' }[id]) }), name); return b; })); }
    };
    const sit = () => { s.sat = { k: s.k, x: +P.pos.x.toFixed(2), z: +P.pos.z.toFixed(2), r: hash01('hs', Math.round(P.pos.x), Math.round(P.pos.z)) * 6.28 }; P.hidden = true; prop(s.sat); T.sfx('pop', { vol: 0.4 }); T.send('sit', s.sat); }, up = () => { s.sat = null; P.hidden = false; prop(null); T.send('sit', null); };
    T.on('sit', (d) => prop(d)); const seek = () => { s.phase = 'seek'; s.t = 0; s.cover?.remove(); G.unlock('hs'); T.sfx('bell'); if (s.mine) { T.foot.replaceChildren((s.btn = el('button.btn', { text: 'Look here!', onclick: () => look() }))); } };
    T.on('seek', () => { seek(); T.say(`${NM[T.them]} is looking for you. Keep still!`); });
    const look = () => { if (!s?.mine || s.phase !== 'seek' || s.cool > 0) return; s.cool = 2.2; s.btn.disabled = true; P.play('sniff', { dur: 1 }); if (p.loc === P.loc && p.distTo(P) < 2.3) { const t = Math.max(1, Math.round(s.t)); T.send('found', t); found(t); } else { T.sfx('step_grass'); T.send('miss'); T.say(['Nobody here!', 'Only a bush.', 'Hmm, not this one.'][Math.floor(Math.random() * 3)]); s.said = 1.6; } };
    T.on('miss', () => { T.sfx('step_grass'); T.say(p.distTo(P) < 7 ? 'So close! Don’t giggle…' : 'Wrong place! Keep still.'); s.said = 1.6; });
    const found = async (t) => { if (s.phase === 'end') return; s.phase = 'end'; time[s.seeker] = t; T.points(s.seeker, 0); T.pl[s.seeker].querySelector('.n').textContent = t >= LIMIT ? '–' : t; T.foot.replaceChildren(); show(); s.sat = null; G.lock('hsf'); P.stop(); P.faceTo(p, 0.2); if (t < LIMIT) { T.sfx('cheer'); T.say(s.mine ? `Found you, in ${t} seconds!` : `${NM[s.seeker]} found you, in ${t} seconds!`); P.play('happy', { dur: 1.8 }); G.ui.emote(P, 'happy'); } else { T.sfx('fanfare'); T.say(s.mine ? 'Time’s up! What a good hiding place.' : 'They never found you! Brilliant hiding.'); if (!s.mine) P.play('happy', { dur: 1.8 }); } await T.wait(3); G.unlock('hsf'); next(); }; T.on('found', (t) => found(t)); T.on('time', () => found(LIMIT));
    const stop = () => { show(); B.remove('hs'); s?.cover?.remove(); for (const k of ['hs', 'hs0', 'hsf']) G.unlock(k); G.farm.pool.drop('hide2'); }; next();
    return {
      stop, look, get s() { return s; }, world: true, key: (e) => { if (['KeyE', 'Enter', 'Space'].includes(e.code)) { look(); return true; } return false; },
      tick(dt) {
        if (!s || s.phase === 'end') return; s.t += dt; if (s.cool > 0 && (s.cool -= dt) <= 0 && s.btn) s.btn.disabled = false; s.said = (s.said || 0) - dt;
        if (s.phase === 'count') { const n = Math.max(0, Math.ceil(COUNT - s.t)); if (s.mine) { const b = s.cover.querySelector('b'); if (b.textContent !== String(n)) { b.textContent = n; if (n < 6) T.sfx('tick'); } if (s.t >= COUNT) { T.send('seek'); seek(); T.say('Coming, ready or not!'); s.said = 2; } } else if (s.said <= 0) T.say(!inside(P.pos) ? 'Too far! Stay on the farm.' : s.sat ? `Perfect. ${n} seconds left` : `Hide! ${n} seconds left`); }
        else if (s.said <= 0) { const left = Math.max(0, Math.ceil(LIMIT - s.t)); if (s.mine) { const d = p.distTo(P); T.say(`${d < 4 ? 'Very hot!' : d < 8 ? 'Hot!' : d < 14 ? 'Warm…' : d < 24 ? 'Cold.' : 'Freezing!'} ${left}`); if (s.t >= LIMIT) { T.send('time'); found(LIMIT); } } else T.say(s.sat ? `Shhh! ${left}` : `They can see you! Keep still. ${left}`); }
        if (!s.mine) { if (P.vel > 0.15 || P.walking) { s.still = 0; if (s.sat) up(); } else if ((s.still += dt) > 0.6 && !s.sat && inside(P.pos)) sit(); }
      },
    };
  },
};
