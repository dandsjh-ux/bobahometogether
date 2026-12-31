// The other player: the waiting room before the story, and everything two bears can do with each other.
// Each device moves only its own bear. The other device is told what happened, and lets its own bear answer.
import { el, addCSS, rand } from '../core/util.js';
import { ico, icon } from '../ui/ui.js';
import { item, itemName } from '../data/items.js';
import { COTTAGE } from '../world/layout.js';
import { qrSvg } from '../net/qr.js';
import { NAME } from './duo.js';
const HIM = { bo: ['he', 'him', 'his'], ba: ['she', 'her', 'her'] };
const LOVE = { hug: ['hug', 2.4, 'hug'], boop: ['boop', 1.4, 'boop'], highfive: ['highfive', 1.2, 'pop'], dance: ['happy', 4, 'sparkle'], kiss: ['kiss', 1.8, 'boop'], sit: ['sit', 5, 'tap'] };
const PHRASES = ['I love you!', 'Look at this!', 'Shall we go to the village?', 'Let’s plant something.', 'I’m making something nice to eat.', 'Can you help me with this?', 'I’ll be right back.', 'Time for bed?', 'That was brilliant!', 'Oops, sorry!'];
const CSS = `#room{inset:0;z-index:26;display:flex;align-items:center;justify-content:center;padding:calc(16px + var(--safeT)) 20px calc(16px + var(--safeB));pointer-events:auto;background:linear-gradient(rgba(255,247,232,.5),rgba(255,247,232,.12))}#room .felt{width:min(900px,100%);max-height:100%;overflow:auto;padding:20px 28px 24px;text-align:center}#room h2{font-size:32px;color:var(--berry)}#room .pair{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:14px 0}
#room .who{background:#fffdf6;border:4px solid var(--cream3);border-radius:28px 24px 30px 22px;padding:10px 12px 14px;font:700 24px/1.1 'Baloo 2'}#room .who.on{border-color:var(--leaf);background:#f0f8e6}#room .who.off .pic{filter:grayscale(1);opacity:.45}#room .who .pic{width:150px;height:150px;margin:0 auto;border-radius:50%;overflow:hidden;background:#dff0d8}#room .who .pic img,#room .who .pic svg{width:100%;height:100%;display:block}#room .who small{display:block;font:700 18px/1.25 'Nunito';color:var(--cocoa2);margin-top:3px}#room .go{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}#room .btn.sel{outline:5px solid var(--sun)}#room .say{font-size:20px;margin:12px 0 0;min-height:28px}#room .join{display:flex;gap:18px;align-items:center;justify-content:center;text-align:left;margin:4px 0 12px;font-size:18px}#room .join svg{width:120px;height:120px;background:#fff;border-radius:10px;flex:none}#room .join b{font:800 22px/1.2 'Baloo 2';color:var(--berry);user-select:text}
.say-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}.say-grid button{min-height:58px;pointer-events:auto;background:#fffdf6;border:3px solid var(--cream3);border-radius:20px 17px 22px 16px;font:700 18px/1.15 'Nunito';color:var(--cocoa);padding:6px 14px;text-align:left}.say-own{display:flex;gap:10px;margin-top:14px}.say-own input{flex:1;min-width:0;min-height:58px;pointer-events:auto;border:3px solid var(--cream3);border-radius:20px;background:#fffdf6;font:700 20px/1 'Nunito';color:var(--cocoa);padding:0 18px;user-select:text}`;

export default {
  id: 'mate',
  init(G) { G.mate = this; this.G = G; },
  start(G) {
    addCSS(CSS); const D = G.duo; if (!D.on) return;
    D.hear('love', (d) => this._asked(d)); D.hear('snack', (d) => this._fed(d)); D.hear('along', (d) => this._along(d)); D.hear('trot', () => { const R = G.animals.ride; if (R.carting) { R.carting.fast = 4; R.skip?.remove(); } }); D.hear('push', (d) => this._push(d)); D.hear('call', () => { G.ui.toast(`${D.name} is calling you over!`, D.them); G.audio.sfx('bell', { vol: 0.6 }); G.sched.after(0.4, () => G.companion.find()); });
    D.hear('far', (t) => G.ui.toast(`${D.name}: ${t}`, 'talk')); G.bus.on('together', (on) => { if (!on && this.asking) this.asking = null; if (!on && this.come) { this.come.chip.remove(); this.come = null; } });
  },
  /** Free to answer a hug? */
  get free() { const G = this.G; return !G.locked && !G.ui.busy && !G.companion.busy && !G.game2?.cur && !G.duo.myBed; },
  // ------------------------------------------------------------ the menu, opened from the round portrait or by tapping the other bear
  menu() {
    const G = this.G, D = G.duo, p = G.partner, id = p.id, [, him] = HIM[id]; if (G.locked) return; const same = p.loc === G.player.loc, near = same && p.distTo(G.player) < 14, url = G.portrait?.(id, 180);
    const w = G.ui.window({ title: p.name, icon: 'heart', width: 700, body: (b) => {
      const T = (i, t, f, show = true) => show && el('button', { onclick: () => { G.audio.sfx('tap'); w.close(); f(); } }, ico(i), t);
      b.append(el('div.mt-top', {}, el('div.f', { html: url ? `<img alt="" src="${url}">` : '' }), el('div', {}, el('b.disp', { text: near ? `${p.name} is right here with you.` : same ? `${p.name} is a little way off just now.` : `${p.name} is ${p.loc === 'out' ? 'outside' : p.loc.startsWith('h_') ? 'in the cottage' : p.loc === 'mountain' ? 'up at the mountain' : p.loc === 'mine' ? 'down in the mine' : 'somewhere else'} just now.`, style: { fontSize: '22px' } }), el('div', { text: near ? 'What would you like to do together?' : 'You can still talk, and play a game together.', style: { color: 'var(--cocoa2)' } }))), el('div.mt-grid', {}, [
        T('gamepad', 'Play a game', () => G.game2.choose()), T('talk', 'Say something', () => this.talk()),
        T('hug', 'Hug', () => this.love('hug'), near), T('boop', 'Nose boop', () => this.love('boop'), near), T('highfive', 'High five', () => this.love('highfive'), near), T('dance', 'Dance', () => this.love('dance'), near), T('kiss', 'Blow a kiss', () => this.love('kiss'), near), T('sit', 'Sit together', () => this.love('sit'), near),
        T('snack', 'Give a snack', () => this.snack(), near), T('eye', `Find ${him}`, () => G.companion.find(), !near), T('bell', 'Call over', () => { D.send('call'); G.ui.toast(`${p.name} can hear you calling`, 'bell'); }, !near), T('homebook', 'What shall we do?', () => this.idea()), T('camera', 'Take a photo', () => G.photo?.open?.(), !!G.photo?.open),
      ].filter(Boolean)));
    } });
  },
  idea() { const G = this.G, a = G.homebook?.suggest?.() || { text: '[happy] A gentle walk together is never a bad idea.' }; G.player.say(a.say || a.text, { dur: 6 }); if (a.at) G.story?.point?.(a.at, 14); },
  /** Quick things to say, or your own words. They appear over your bear on both screens. */
  talk() {
    const G = this.G; let w; const say = (t) => { t = t.trim().slice(0, 90); if (!t) return; w.close(); G.player.say(t, { dur: Math.max(4, t.length * 0.09) }); if (G.partner.loc !== G.player.loc || G.partner.distTo(G.player) > 16) G.duo.send('far', t); }, box = el('input', { type: 'text', maxlength: 90, placeholder: 'Or write your own…', 'aria-label': 'What would you like to say?', enterkeyhint: 'send', onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Enter') say(box.value); } });
    w = G.ui.window({ title: `Say something to ${G.partner.name}`, icon: 'talk', width: 680, body: el('div', {}, el('div.say-grid', {}, PHRASES.map((t) => el('button', { text: t, onclick: () => say(t) }))), el('div.say-own', {}, box, el('button.btn', { text: 'Say it', onclick: () => say(box.value) }))) });
  },
  // ------------------------------------------------------------ hugs and other kindnesses
  /** Ask first, so that nobody is hugged while they are cooking. Then walk over, and both bears do it at the same moment. */
  // ------------------------------------------------------------ doing something big together: a festival, the cart, a dance
  /** Ask the other player to come along. True if they do: then their device starts the same thing at the same moment. */
  async along(kind, data, text, ic, secs = 10, words = {}) {
    const G = this.G, D = G.duo; if (!D.live || D.puppets.size || this.inv) return false; const n = (this.inv = { id: Math.random().toString(36).slice(2, 8), kind, key: JSON.stringify(data) }); D.send('along', { s: 'ask', id: n.id, kind, data, text, ic }); G.lock('along'); const chip = D.chip(words.wait || `Is ${D.name} coming too?`, ico(D.them), { text: words.alone || 'Go alone', act: () => { n.ans = 'stop'; } });
    try { let t = 0; while (!n.ans && D.live && (t += 0.05) < secs) await G.sched.wait(0.05); } finally { chip.remove(); G.unlock('along'); this.inv = null; } if (n.ans !== 'yes') { D.send('along', { s: 'end', id: n.id }); if (n.ans === 'busy') G.ui.toast(`${D.name} is a bit busy just now`, D.them); return false; } return n.both ? 'both' : true;
  },
  /** A little invitation that nobody has to wait for. on(answer) hears yes, no or busy. Returns a way to take it back. */
  nudge(kind, data, text, ic, on, secs = 25) {
    const D = this.G.duo; if (!D.live) return () => {}; const n = { id: Math.random().toString(36).slice(2, 8), on }; this.little = n; D.send('along', { s: 'ask', id: n.id, kind, data, text, ic }); const end = () => { if (this.little !== n) return; this.little = null; D.send('along', { s: 'end', id: n.id }); }; this.G.sched.after(secs, end); return end;
  },
  _along(d) {
    const G = this.G, D = G.duo, n = this.inv, go = { fest: (q) => G.festivals[q.w](q.i, true), cart: (q) => G.animals.ride.trip(q.to, true), song: () => G.evenings.song(true), hose: (q) => G.hose.take(q.r), heave: (q) => G.heave.run(q, false), tree: () => G.heart.bloom(), skate: (q) => G.skating.play(q, true), course: (q) => G.mountain.course(q, true) }[d.kind], end = () => { this.come?.chip.remove(); this.come = null; };
    if (d.s === 'yes' || d.s === 'busy' || d.s === 'no') { if (n?.id === d.id) n.ans = d.s; else if (this.little?.id === d.id) { const q = this.little; this.little = null; q.on?.(d.s); } return; } if (d.s === 'end') { if (this.come?.id === d.id) end(); return; }
    if (n) { if (n.kind === d.kind && n.key === JSON.stringify(d.data)) { D.send('along', { s: 'yes', id: d.id }); n.ans = 'yes'; n.both = true; } else D.send('along', { s: 'busy', id: d.id }); return; } if (!go || !this.free) return D.send('along', { s: 'busy', id: d.id });
    end(); G.audio.sfx('bell', { vol: 0.7 }); const c = (this.come = { id: d.id }); c.chip = D.chip(d.text, ico(d.ic), { text: 'Not now', act: () => { end(); D.send('along', { s: 'no', id: d.id }); } }); c.chip.append(el('button.btn', { text: 'Come along!', onclick: () => { if (this.come !== c) return; end(); if (!this.free) return D.send('along', { s: 'busy', id: d.id }); D.send('along', { s: 'yes', id: d.id }); G.farm?.cancel?.(); G.player.stop(); go(d.data || {}); } }));
  },
  async love(kind) {
    const G = this.G, D = G.duo, P = G.player, p = G.partner; if (this.asking || !D.live) return; const n = (this.asking = { kind, id: Math.random().toString(36).slice(2, 8) }); D.send('love', { s: 'ask', kind, id: n.id }); let t = 0; while (!n.ans && this.asking === n && (t += 0.05) < 2.5) await G.sched.wait(0.05);
    if (n.ans !== 'yes') { if (this.asking === n) { this.asking = null; if (!n.over) G.ui.toast(n.ans === 'no' ? `${p.name} is a bit busy just now. Try again in a moment` : `${p.name} didn’t notice. Try once more`, D.them); } return; }
    G.lock('love'); G.time.hold('love'); try { if (P.distTo(p) > 0.95) await Promise.race([P.walkTo(p.pos.x, p.pos.z, { near: kind === 'hug' ? 0.74 : 0.9, speed: 5 }), G.sched.wait(5)]); P.stop(); await P.faceTo(p, 0.12); D.send('love', { s: 'go', kind, id: n.id }); G.state.companion.hugs++; G.dirty = true; await this._do(kind); } finally { this.asking = null; G.unlock('love'); G.time.release('love'); }
  },
  async _asked(d) {
    const G = this.G, D = G.duo, P = G.player, n = this.asking;
    if (d.s === 'ans') { if (n?.id === d.id) n.ans = d.yes ? 'yes' : 'no'; return; }
    if (d.s === 'go') { if (this.hug?.id === d.id) this.hug.go = true; return; }
    if (n) { if (D.lead) return D.send('love', { s: 'ans', id: d.id, yes: false }); n.over = true; this.asking = null; } // Both asked at the same moment: one of the two wins.
    if (!this.free) return D.send('love', { s: 'ans', id: d.id, yes: false }); const h = (this.hug = { id: d.id }); D.send('love', { s: 'ans', id: d.id, yes: true }); G.lock('love'); G.farm?.cancel?.(); try { P.stop(); await P.faceTo(G.partner, 0.2); G.ui.emote(P, 'surprise', 0.9); let t = 0; while (!h.go && D.live && (t += 0.05) < 7) { await G.sched.wait(0.05); if (!P.walking) P.faceTo(G.partner, 0.05); } if (h.go) await this._do(d.kind); } finally { this.hug = null; G.unlock('love'); }
  },
  async _do(kind) { const G = this.G, P = G.player, [an, dur, snd] = LOVE[kind]; const back = kind === 'sit' ? G.heart?.view() : null; await P.faceTo(G.partner, 0.08); G.audio.sfx(snd); P.play(an, { dur }); G.ui.emote(P, 'heart', Math.min(2, dur)); P.creature.face?.('love'); if (kind === 'hug') { P.creature.press?.(G.partner.pos); G.partner.creature.press?.(P.pos); } await G.sched.wait(dur); back?.(); P.creature.face?.('neutral'); G.bus.emit('love', kind); },
  async snack() {
    const G = this.G, D = G.duo, p = G.partner, k = await G.ui.pickItem({ title: `A snack for ${p.name}`, filter: (q) => ['dish', 'crop', 'pantry', 'forage'].includes(item(q).cat) && !item(q).tags.includes('material'), empty: 'There are no snacks in the backpack yet. Shall we cook something together?' }); if (!k || !D.live || !G.take(k)) return;
    G.stat('snacks'); G.audio.sfx('pop'); D.send('snack', { k }); await G.player.faceTo(p, 0.15); G.player.play('wave', { dur: 1 }); G.ui.emote(G.player, 'heart'); G.ui.toast(`You gave ${p.name} ${itemName(k).toLowerCase()}`, k); G.bus.emit('love', 'snack');
  },
  async _fed({ k }) { const G = this.G, P = G.player; G.ui.toast(`${G.partner.name} gave you ${itemName(k).toLowerCase()}!`, k); G.audio.sfx('pop'); if (!this.free) return; G.lock('fed'); try { P.stop(); await P.faceTo(G.partner, 0.15); P.play('eat', { dur: 2.2 }); await G.sched.wait(1.7); G.ui.emote(P, 'heart'); P.say(rand.pick(['[love] Mmm. This tastes just like home.', '[happy] Crunch, crunch. That was lovely.', '[surprised] For me? Oh, thank you so much!'])); await G.sched.wait(0.6); } finally { G.unlock('fed'); } },
  /** The other bear is pushing something heavy: lean in too. */
  async _push(d) { const G = this.G, P = G.player; if (!this.free || P.walking || P.anim) return; await P.faceTo(d, 0.1); if (!P.walking) P.play('push', { dur: 1.5 }); },
  // ------------------------------------------------------------ the waiting room, before the very first day
  /** Both bears dress up, both choose the same beginning, and both begin at the same moment. */
  room() {
    const G = this.G, D = G.duo, L = D.link, pick = { me: null, them: null }; let go = null, w = null, done = false; const F = el('div.felt'), R = el('div', { id: 'room', onpointerdown: (e) => e.stopPropagation() }, F); G.ui.root.append(R);
    const tell = () => D.send('room', { pick: pick.me }), off = [D.hear('room', (d) => { if (!pick.them || pick.them !== d.pick) G.audio.sfx('tick'); pick.them = d.pick; if (d.ask) tell(); draw(); }), D.hear('go', (k) => { go = k; }), G.bus.on('together', (on) => { if (!on) pick.them = null; else D.send('room', { pick: pick.me, ask: true }); draw(); }), G.bus.on('outfit', () => draw())];
    const say = { story: 'wants to hear the story', skip: 'wants to skip to the farm' };
    const card = (id) => { const mine = id === D.me, on = mine || D.live, url = G.portrait?.(id, 220), k = mine ? pick.me : pick.them; return el('div.who' + (on ? '.on' : '.off'), {}, el('div.pic', { html: url ? `<img alt="" src="${url}">` : icon(id) }), NAME[id], el('small', { text: !on ? 'Not here yet' : k ? `${mine ? 'You' : NAME[id]} ${mine ? say[k].replace('wants', 'want') : say[k]}` : mine ? 'This is you' : `${NAME[id]} is here!` }), mine ? el('button.btn.small.plain', { text: 'Dress up', style: { marginTop: '8px' }, onclick: async () => { await G.openMirror({ first: true, who: id }); G.companion.face(); draw(); } }) : null); };
    const draw = () => {
      if (done) return; const addr = L.where?.[0], B = (k, t, cls) => el(`button.btn${cls}` + (pick.me === k ? '.sel' : ''), { text: t, disabled: !D.live, onclick: () => { G.audio.unlock(); G.menus.fullscreen(); G.audio.sfx('tap'); pick.me = pick.me === k ? null : k; tell(); draw(); } });
      F.replaceChildren(...[el('h2', { text: D.live ? 'Both bears are here!' : `Waiting for ${D.name}` }), el('div.pair', {}, card('bo'), card('ba')), !D.live && addr ? el('div.join', {}, el('div', { html: qrSvg(addr) }), el('div', {}, `On the other device, scan this picture, or open`, el('br'), el('b', { text: addr }), el('br'), 'It must be on the same Wi-Fi.')) : null, el('div.go', {}, B('story', 'Begin the story together', ''), B('skip', 'Skip to the farm', '.plain')), el('p.say', { text: !D.live ? 'The story starts when you are both here.' : pick.me && pick.them && pick.me !== pick.them ? 'You each chose something different. Have a little chat about it!' : pick.me ? `Lovely! Now ${D.name} needs to choose the same.` : 'The story shows you how everything works, and takes about ten minutes. You will both be in it, all the way through.' })].filter(Boolean));
    }; void w; draw();
    return (async () => { let t = 0; while (!go) { await G.sched.wait(0.1); if (D.live && D.lead && pick.me && pick.me === pick.them) { go = pick.me; D.send('go', go); } if (G.state.started && (t += 0.1) > 1.5) go = G.story.s.step === 'free' ? 'joined' : 'story'; } done = true; for (const f of off) typeof f === 'function' && f(); G.ui.closeAll?.(); R.remove(); return go; })();
  },
  /** The very first evening, in front of the cottage. */
  async first() {
    const G = this.G; G.lock('title'); G.time.hold('title'); G.ui.cutscene(true); G.audio.music?.('title'); G.companion.busy = true; G.state.time.min = 17.4 * 60; G.duo.puppet('room'); G.player.place(22.6, 28.4, 0.35, 'out'); G.partner.place(25.6, 28.6, -0.3, 'out'); if (G.who === 'ba') { G.player.place(25.6, 28.6, -0.3, 'out'); G.partner.place(22.6, 28.4, 0.35, 'out'); }
    let a = 0; const spin = G.sched.every(1 / 30, () => { a += 1 / 30; G.cam.taken = { x: 24, y: 1.5, z: 27.5, yaw: Math.sin(a * 0.07) * 0.35, pitch: 0.2 + Math.sin(a * 0.05) * 0.03, dist: 13 }; }); const how = await this.room(); spin(); G.audio.music?.(null); G.unlock('title'); G.time.release('title'); G.companion.busy = false; G.duo.unpuppet('room'); G.ui.cutscene(false); if (how === 'joined') { G.cam.release(); G.cam.snap(); G.player.place(COTTAGE.door.x + 0.6, COTTAGE.door.z + 1.4, 0, 'out'); return; } await G.story.begin({ skip: how === 'skip' });
  },
};
