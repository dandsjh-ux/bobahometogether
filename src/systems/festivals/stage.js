// A little theatre used by the festivals, the market stall and the stars: its own place, light, sky, camera, touch and buttons.
// const st = new Stage(G, {title, icon, season, tod}); await st.run(async () => { … }) opens, plays and always tidies up.
import * as THREE from 'three';
import { Grid } from '../../core/grid.js';
import { Actor } from '../../core/actor.js';
import { el, clamp, lerp, addCSS, ease, rand } from '../../core/util.js';
import { Kit, MAT, U, dispose } from '../../gfx/kit.js';
import { ico, icon } from '../../ui/ui.js';
import { PEOPLE } from '../../data/people.js';
import css from './stage.css';

addCSS(css);
/** Where the stage sits. The same numbers as the village green, so a game closed half way wakes up on the green. */
export const O = { x: 132, z: 33 };
export class Quit extends Error {}
const v3 = new THREE.Vector3(), ray = new THREE.Raycaster();
const COL = (c) => new THREE.Color(c);

export const LIGHTS = {
  day: { sun: '#fff0cf', si: 2.5, dir: [9, 18, 12], sky: '#e2f1ff', ground: '#b9cc92', hi: 1.55, fog: '#d3ecf3', near: 40, far: 120, night: 0 },
  gold: { sun: '#ffcd85', si: 2.5, dir: [-14, 11, 11], sky: '#ffe9cb', ground: '#c0a877', hi: 1.35, fog: '#ffdfae', near: 34, far: 110, night: 0.25 },
  dusk: { sun: '#ffb184', si: 1.7, dir: [-12, 10, 10], sky: '#c3b3f2', ground: '#8f76a0', hi: 1.9, fog: '#c58fae', near: 26, far: 100, night: 0.85 },
  night: { sun: '#c6d5ff', si: 1.6, dir: [8, 17, 9], sky: '#8fa6f5', ground: '#5b63a6', hi: 1.9, fog: '#2f3f78', near: 24, far: 95, night: 1 },
  winter: { sun: '#fff0d6', si: 2.1, dir: [-10, 15, 12], sky: '#e6eeff', ground: '#b9c9e4', hi: 1.6, fog: '#d5e3f3', near: 30, far: 105, night: 0.1 },
};

export class Stage {
  static cur = null;
  constructor(G, { title = '', icon: ic, season = G.time.season, tod = 'day', half = 16, snow, music = 'festival', bears = true, height = null, wind = 0.35 } = {}) {
    Object.assign(this, { G, title, ic, season, tod, half, music, bears, wind, heightFn: height });
    this.snow = snow ?? (season === 3 ? 1 : 0); this.light = { ...LIGHTS[tod] }; this.group = new THREE.Group(); this.group.position.set(O.x, 0, O.z);
    this.ticks = new Set(); this.cast = []; this.wears = []; this.h = null; this.t = 0; this.bits = [];
    this.quitP = new Promise((_, no) => { this._no = no; }); this.quitP.catch(() => {});
  }
  get calm() { return this.G.state.settings.calm; }
  get easy() { return this.G.state.settings.noTiming; }
  // ------------------------------------------------------------ opening and closing
  /** build(st) makes the set, play(st) is the event. Resolves with play's answer, or null when the player leaves early. */
  async run(build, play, { text = '', keep } = {}) {
    if (Stage.cur) return null; Stage.cur = this; const G = this.G; let out = null;
    try {
      await G.ui.fade(async () => { this._enter(); await build(this); G.cam.tick(0.001); }, text);
      out = await play(this);
    } catch (e) { if (!(e instanceof Quit)) console.error('[festival stage]', e); }
    this.over = true; this.hud?.remove(); this._no(new Quit());
    try { await G.ui.fade(async () => { this._leave(); await keep?.(out); }); } finally { Stage.cur = null; }
    return out;
  }
  _enter() {
    const G = this.G, W = G.world, P = G.player, Q = G.partner; this.tok = 'stage' + Math.random(); G.time.hold(this.tok); G.duo.puppet('stage');
    this.back = { loc: P.loc, x: P.pos.x, z: P.pos.z, f: P.heading, p: { loc: Q.loc, x: Q.pos.x, z: Q.pos.z, f: Q.heading, hidden: Q.hidden, busy: Q.busy }, busy: P.busy, frozen: G.input.frozen, noStick: G.input.noStick };
    this.hide = G.scene.children.filter((o) => o.visible && !o.isLight && !o.isCamera && o !== G.light?.sun?.target && ![...G.actors].some((a) => a.root === o) && !Object.values(W.locs).some((l) => l.group === o));
    const s = G.scene, l = G.light; this.was = { bg: s.background, fog: s.fog && { c: s.fog.color.clone(), near: s.fog.near, far: s.fog.far, density: s.fog.density }, sun: l && { c: l.sun.color.clone(), i: l.sun.intensity, p: l.sun.position.clone(), t: l.sun.target.position.clone(), v: l.sun.visible }, hemi: l && { c: l.hemi.color.clone(), g: l.hemi.groundColor.clone(), i: l.hemi.intensity }, u: Object.fromEntries(['uNight', 'uSnow', 'uWet', 'uSeason', 'uWind'].map((k) => [k, U[k].value])) };
    this.bg = COL(this.light.fog); const h = this.half; this.grid = new Grid(O.x - h, O.z - h, h * 2, h * 2, 0.5);
    W.addLocation('festival', { group: this.group, grid: this.grid, height: (x, z) => this.heightFn?.(x - O.x, z - O.z) ?? 0, y: 0, camera: null });
    P.busy = Q.busy = 'festival'; Q.hidden = false; this.back.with = !!G.companion?.with; this.back.cb = G.companion?.busy; if (G.companion) G.companion.busy = true; for (const a of [P, Q]) { a.lift = 0; a.keepAnim = false; a.idle(); } W.enter('festival', O.x, O.z + 3, Math.PI, { fade: false, withPartner: false }); Q.place(O.x + 1.2, O.z + 3, Math.PI, 'festival');
    if (!this.bears) { P.hidden = true; Q.hidden = true; }
    this._hud(); G.ui.cutscene(true); G.input.frozen = true; G.input.noStick = true;
    this.release = G.input.capture({
      down: (p) => { this.h?.down?.(p); return true; }, move: (p) => this.h?.move?.(p), up: (p, c) => this.h?.up?.(p, c), action: () => { this._primary?.click(); return true; }, hover: (p) => this.h?.hover?.(p),
      key: (e) => { if (G.ui.wins.length) return false; if (e.code === 'Escape') { this.leave(); return true; } if (['Space', 'Enter', 'KeyE'].includes(e.code)) { e.preventDefault(); if (!G.ui.advance()) this._primary?.click(); return true; } this.h?.key?.(e); return true; },
    });
    if (this.music) G.audio.music(this.music); this.cam({ z: 1, y: 0.8, dist: 11, pitch: 0.5 }, 0);
  }
  _leave() {
    const G = this.G, b = this.back, P = G.player, Q = G.partner; this.release?.(); this.h = null; this.ticks.clear();
    for (const w of [...this.wears]) this.unwear(w); for (const a of this.cast) a.remove(); this.cast = [];
    P.hidden = false; P.busy = b.busy; Q.busy = b.p.busy; Q.hidden = b.p.hidden; for (const a of [P, Q]) { a.idle(); a.lift = 0; a.creature.hold?.(null); a.creature.face?.('neutral'); a.root.scale.setScalar(1); }
    G.world.enter(b.loc, b.x, b.z, b.f, { fade: false, withPartner: false });
    if (b.p.loc === b.loc && Math.hypot(b.p.x - b.x, b.p.z - b.z) < 8) Q.place(b.p.x, b.p.z, b.p.f, b.p.loc); else { const q = G.world.gridOf(b.loc).nearestFree(b.x + 1.2, b.z + 0.4, 4) || { x: b.x, z: b.z }; Q.place(q.x, q.z, b.f, b.loc); Q.hidden = false; }
    if (G.companion) { G.companion.busy = b.cb || false; if (!b.with && this.bears) G.companion.follow?.(true, true); } delete G.world.locs.festival; dispose(this.group); for (const o of this.hide) o.visible = true;
    const s = G.scene, l = G.light, w = this.was; s.background = w.bg; if (s.fog && w.fog) { s.fog.color.copy(w.fog.c); if (w.fog.density !== undefined) s.fog.density = w.fog.density; else { s.fog.near = w.fog.near; s.fog.far = w.fog.far; } }
    if (l) { l.sun.color.copy(w.sun.c); l.sun.intensity = w.sun.i; l.sun.position.copy(w.sun.p); l.sun.target.position.copy(w.sun.t); l.sun.visible = w.sun.v; l.hemi.color.copy(w.hemi.c); l.hemi.groundColor.copy(w.hemi.g); l.hemi.intensity = w.hemi.i; } for (const k in w.u) U[k].value = w.u[k];
    G.duo.unpuppet('stage'); G.cam.release(); G.cam.limits(G.world.locs[b.loc]?.camera || null); G.cam.snap(); G.ui.cutscene(false); G.input.frozen = b.frozen; G.input.noStick = b.noStick; if (this.music) G.audio.music(null); G.time.release(this.tok);
  }
  /** While the stage is up, the save file keeps the places the bears really came from. */
  static fixSave(G) { const b = Stage.cur?.back; if (!b) return; const P = G.state.bears[G.player.id], Q = G.state.bears[G.partner.id]; Object.assign(P, { x: b.x, z: b.z, face: b.f, loc: b.loc }); Object.assign(Q, { x: b.p.x, z: b.p.z, face: b.p.f, loc: b.p.loc }); }
  tick(dt) {
    if (!this.back || this.over && !Stage.cur) return; this.t += dt; const G = this.G, L = this.light, l = G.light, s = G.scene;
    for (const o of this.hide) o.visible = false;
    if (l) { l.sun.color.set(L.sun); l.sun.intensity = L.si; l.sun.visible = true; l.sun.target.position.set(O.x + (L.tx || 0), 0, O.z + (L.tz || 0)); l.sun.position.set(O.x + (L.tx || 0) + L.dir[0], L.dir[1], O.z + (L.tz || 0) + L.dir[2]); l.hemi.color.set(L.sky); l.hemi.groundColor.set(L.ground); l.hemi.intensity = L.hi; }
    s.background = this.bg.set(L.fog); if (s.fog) { s.fog.color.set(L.fog); if (s.fog.density !== undefined && s.fog.near === undefined) s.fog.density = 1.4 / L.far; else { s.fog.near = L.near; s.fog.far = L.far; } }
    U.uNight.value = L.night; U.uSnow.value = this.snow; U.uWet.value = 0; U.uSeason.value = this.season; U.uWind.value = this.wind;
    for (const f of [...this.ticks]) if (f(dt, this.t) === false) this.ticks.delete(f);
    for (const w of this.wears) { w.a.headTop(v3); const r = w.a.root; w.m.position.set(r.position.x, v3.y - (w.drop ?? 0.14), r.position.z); w.m.rotation.set(w.tilt || 0, r.rotation.y, 0); w.m.visible = r.visible; }
  }
  /** fn(dt, t) every frame until it returns false or the stage closes. */
  on(fn) { this.ticks.add(fn); return () => this.ticks.delete(fn); }
  leave() { if (this.over || this.noQuit) return; this.G.audio.sfx('close'); this._no(new Quit()); }
  until(p) { const r = Promise.race([p, this.quitP]); r.catch(() => {}); return r; }
  wait(s) { return this.until(this.G.sched.wait(s)); }
  tween(d, fn, e) { return this.until(this.G.sched.tween(this.calm ? Math.min(d, 0.3) : d, fn, e)); }
  // ------------------------------------------------------------ camera and picking. All positions are relative to the stage's middle.
  cam({ x = 0, y = 0.9, z = 0, yaw = 0, pitch = 0.5, dist = 9 }, dur = 1.2) { const a = this.G.camera.aspect || 1.6, k = Math.max(1, 1.5 / a); return this.until(this.G.cam.shot({ x: O.x + x, y, z: O.z + z, yaw, pitch, dist: dist * k }, dur)); }
  /** Finger → point on a flat plane at height h, relative to the stage. */
  plane(p, h = 0) { ray.setFromCamera({ x: (p.x / innerWidth) * 2 - 1, y: -(p.y / innerHeight) * 2 + 1 }, this.G.camera); const { origin: o, direction: d } = ray.ray; if (Math.abs(d.y) < 1e-4) return null; const t = (h - o.y) / d.y; return t > 0 ? { x: o.x + d.x * t - O.x, y: h, z: o.z + d.z * t - O.z } : null; }
  /** Finger → point on the upright plane facing the camera through (x, z). */
  wall(p, z = 0) { ray.setFromCamera({ x: (p.x / innerWidth) * 2 - 1, y: -(p.y / innerHeight) * 2 + 1 }, this.G.camera); const { origin: o, direction: d } = ray.ray, t = (z + O.z - o.z) / d.z; return { x: o.x + d.x * t - O.x, y: o.y + d.y * t, z }; }
  screen(x, y, z) { return this.G.input.screen(O.x + x, y, O.z + z); }
  scr(o) { o.getWorldPosition(v3); return this.G.input.screen(v3.x, v3.y, v3.z); }
  /** Nearest thing on screen. list of {pos:{x,y,z}} or Object3D. */
  pick(p, list, r = 70) { let best = null, bd = r; for (const o of list) { const q = o.isObject3D ? this.scr(o) : o.mesh ? this.scr(o.mesh) : this.screen(o.x, o.y ?? 0.4, o.z); if (!q.front) continue; const d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = o; } } return best; }
  // ------------------------------------------------------------ people
  /** A neighbour on the stage, dressed as they are in the village. */
  person(id, x, z, face = 0, { pose, scale } = {}) {
    const G = this.G, p = PEOPLE[id], real = G.people?.actor?.(id); const a = new Actor(G, { id: 'fest_' + id, pid: id, name: p.first, kind: p.animal, look: real?.creature?.look ?? null, voice: p.voice, colour: p.colour, x: O.x + x, z: O.z + z, face, loc: 'festival', speed: 2.6, ghost: true });
    a.settle(); if (scale) a.root.scale.setScalar(scale); if (pose) a.play(pose); this.cast.push(a); return a;
  }
  /** Any other creature: snail, duckling, frog… */
  extra(kind, x, z, face = 0, { look = null, scale = 1, name = '' } = {}) { const a = new Actor(this.G, { id: 'fest_x' + this.cast.length, name, kind, look, x: O.x + x, z: O.z + z, face, loc: 'festival', ghost: true, voice: 1.7 }); a.root.scale.setScalar(scale); this.cast.push(a); return a; }
  /** Put a bear somewhere. who: 'me' | 'you' | Actor */
  put(who, x, z, face = 0, pose) { const a = this.bear(who); a.stop(); a.hidden = false; a.place(O.x + x, O.z + z, face, 'festival'); a.idle(); if (pose) a.play(pose); return a; }
  bear(w) { return w === 'me' ? this.G.player : w === 'you' ? this.G.partner : w; }
  who(w) { return typeof w === 'string' ? (w === 'me' || w === 'you' ? this.bear(w) : this.cast.find((a) => a.pid === w)) : w; }
  say(w, text, o = {}) { const a = this.who(w); if (!a) return Promise.resolve(); return this.until(a.say(text, o)); }
  emote(w, id, d) { const a = this.who(w); if (a) return a.emote(id, d); }
  talk(w, lines, o) { return this.until(this.who(w).talk(lines, o)); }
  walk(w, x, z, o) { return this.until(this.who(w).walkTo(O.x + x, O.z + z, o)); }
  look(w, x, z) { return this.who(w)?.faceTo({ x: O.x + x, z: O.z + z }); }
  /** A hat, crown or bow that follows a head. */
  wear(a, mesh, { drop, tilt } = {}) { const w = { a: this.who(a) || a, m: mesh, drop, tilt }; this.G.scene.add(mesh); this.wears.push(w); return w; }
  unwear(w) { w.m.removeFromParent(); dispose(w.m); this.wears = this.wears.filter((q) => q !== w); }
  // ------------------------------------------------------------ on-screen parts
  _hud() {
    const G = this.G; this.hud = el('div.fst'); this.top = el('div.fst-top.felt', { style: { display: 'none' } }, (this.topIco = el('span.ico')), (this.topTxt = el('span.txt'))); this.count = el('div.fst-count.felt', { style: { display: 'none' } });
    this.xb = el('button.fst-x', { 'aria-label': 'Leave', onclick: () => this.leave() }, el('i')); this.left = el('div.fst-left'); this.bottom = el('div.fst-bottom'); this.right = el('div.fst-right');
    this.hud.append(this.top, this.count, this.xb, this.left, this.bottom, this.right); G.ui.root.append(this.hud); if (this.ic) this.topIco.innerHTML = this.ic.startsWith?.('<') ? this.ic : icon(this.ic);
  }
  /** The standing instruction at the top. */
  tell(text) { this.top.style.display = text ? '' : 'none'; if (text && this.topTxt.textContent !== text) { this.topTxt.textContent = text; this.top.classList.remove('hop'); void this.top.offsetWidth; this.top.classList.add('hop'); } }
  /** Little counter under the instruction: html, or null. */
  score(html) { this.count.style.display = html ? '' : 'none'; if (html) this.count.innerHTML = html; }
  /** Big button bottom right. → {el, remove}. Also pressed by the action key. */
  button(text, fn, { kind = '', ic, big = true } = {}) { const b = el('button.btn' + (kind ? '.' + kind : '') + (big ? '.fst-big' : ''), { onclick: () => { this.G.audio.sfx('tap'); fn?.(); } }, ic ? ico(ic) : null, text); this.right.append(b); this._primary = b; return { el: b, remove: () => { b.remove(); if (this._primary === b) this._primary = this.right.lastElementChild; }, text: (t) => { b.lastChild.textContent = t; }, on: (v) => { b.disabled = !v; } }; }
  /** Wait for one press of a big button. */
  async press(text, o) { let b; try { return await this.until(new Promise((r) => { b = this.button(text, () => r(true), o); })); } finally { b.remove(); } }
  /** A row of choices at the bottom → id. opts: [{id, label, html|icon|colour}] */
  async choose(opts, { label } = {}) { let row; try { return await this.until(new Promise((r) => { row = el('div.fst-tray.felt', {}, label ? el('b.lab', { text: label }) : null, el('div.items', {}, opts.map((o) => this._opt(o, () => { this.G.audio.sfx('tap'); r(o.id); })))); this.bottom.append(row); })); } finally { row?.remove(); } }
  _opt(o, fn) { return el('button.fst-opt', { onclick: fn, 'data-id': o.id }, el('span.pic', o.colour ? { style: { background: o.colour, borderRadius: '50%', border: '3px solid var(--cocoa)' } } : { html: o.html || icon(o.icon || o.id) }), o.label ? el('span', { text: o.label }) : null); }
  /** A lasting row of settings: value(id) changes at once. */
  picker(label, opts, value, onPick, { where = this.left } = {}) { const row = el('div.fst-pick.felt', {}, el('b.lab', { text: label }), el('div.items')); const its = row.lastChild; const draw = () => its.replaceChildren(...opts.map((o) => { const b = this._opt(o, () => { this.G.audio.sfx('tap'); value = o.id; onPick(o.id); draw(); }); b.classList.toggle('on', o.id === value); return b; })); draw(); where.append(row); return { el: row, remove: () => row.remove(), set: (v) => { value = v; draw(); } }; }
  /**
   * Things to drag on to the stage (or tap). items: [{id, key|html|icon, label, n}]. drop(item, p) → true if used. tap(item).
   * p = {x, y, g:{x,z} relative to the stage}
   */
  tray(items, { label, drop, tap, start, move, cls = '' }) {
    const box = el('div.fst-tray.felt' + (cls ? '.' + cls : ''), {}, label ? el('b.lab', { text: label }) : null, el('div.items')), its = box.lastChild; this.bottom.append(box); const self = this;
    const pt = (e) => { const g = self.plane({ x: e.clientX, y: e.clientY }); return { x: e.clientX, y: e.clientY, g }; };
    const make = (it) => {
      const b = el('button.fst-opt', { 'data-id': it.id }, el('span.pic', { html: it.html || icon(it.icon || it.key || it.id) }), it.label ? el('span', { text: it.label }) : null, it.n > 1 ? el('span.n', { text: it.n }) : null);
      b.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation(); const x0 = e.clientX, y0 = e.clientY; let gh = null, sideways = false; self.G.audio.unlock?.();
        const mv = (q) => {
          if (q.pointerId !== e.pointerId) return; const dx = q.clientX - x0, dy = q.clientY - y0;
          if (!gh && !sideways && Math.hypot(dx, dy) > 14) { if (its.scrollWidth > its.clientWidth + 4 && Math.abs(dx) > Math.abs(dy) * 1.6) sideways = true; else { gh = el('div.fst-ghost', { html: it.html || icon(it.icon || it.key || it.id) }); self.hud.append(gh); b.classList.add('gone'); self.G.audio.sfx('pickup'); start?.(it); } }
          if (sideways) { its.scrollLeft = (its._s ??= its.scrollLeft) - dx; } if (gh) { gh.style.transform = `translate(${q.clientX}px,${q.clientY}px)`; move?.(it, pt(q)); }
        };
        const up = (q) => { if (q.pointerId !== e.pointerId) return; removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); its._s = undefined; b.classList.remove('gone'); if (gh) { gh.remove(); if (q.type !== 'pointercancel') { if (!drop?.(it, pt(q))) self.G.audio.sfx('boop'); } } else if (!sideways && q.type !== 'pointercancel') (tap || drop)?.(it, null); };
        addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      });
      return b;
    };
    const api = { el: box, items, set: (l) => { api.items = l; its.replaceChildren(...l.map(make)); box.style.display = l.length ? '' : 'none'; }, remove: () => box.remove(), label: (t) => { if (label) box.firstChild.textContent = t; } }; api.set(items); return api;
  }
  /** A gauge with a sweet spot. set(0..1). */
  meter({ label = '', from = 0.6, to = 0.8, where = this.left } = {}) { const i = el('i'), z = el('em', { style: { bottom: from * 100 + '%', height: (to - from) * 100 + '%' } }), n = el('div.fst-meter.felt', {}, el('div.tubew', {}, z, i), el('b', { text: label })); where.append(n); return { el: n, set: (v) => { i.style.height = clamp(v) * 100 + '%'; n.classList.toggle('good', v >= from && v <= to); }, zone: (a, b) => { from = a; to = b; z.style.bottom = a * 100 + '%'; z.style.height = (b - a) * 100 + '%'; }, remove: () => n.remove() }; }
  // ------------------------------------------------------------ sparkle
  /** Little bits that fly up and fall: petals, paper, snow, sparks. */
  burst(x, y, z, { n = 18, colours = ['#F4B740', '#D9486E', '#7CBFE0', '#5FA55A', '#fff'], speed = 2.6, up = 3.2, size = 0.09, life = 1.4, grav = 5, glow = false } = {}) {
    if (this.calm) n = Math.ceil(n / 3); const m = new THREE.InstancedMesh(BIT, glow ? BIT_GLOW : BIT_MAT, n), P = []; m.frustumCulled = false; m.userData.shared = true; for (let i = 0; i < n; i++) { const a = rand() * 7, r = rand() * speed; P.push({ x, y, z, vx: Math.cos(a) * r, vy: up * (0.5 + rand() * 0.8), vz: Math.sin(a) * r, s: size * (0.6 + rand() * 0.8), a: rand() * 6, w: rand() * 8 - 4 }); m.setColorAt(i, COL(colours[i % colours.length])); }
    this.group.add(m); let t = 0; const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), po = new THREE.Vector3();
    const step = (dt) => { t += dt; for (let i = 0; i < n; i++) { const b = P[i]; b.vy -= grav * dt; b.vx *= 0.985; b.vz *= 0.985; b.x += b.vx * dt; b.y = Math.max(0.03, b.y + b.vy * dt); b.z += b.vz * dt; b.a += b.w * dt; const k = b.s * Math.min(1, (life - t) * 3); M.compose(po.set(b.x, b.y, b.z), q.setFromEuler(e.set(b.a, b.a * 1.3, 0)), sc.setScalar(Math.max(0.0001, k))); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; if (t >= life) { m.removeFromParent(); m.dispose(); return false; } }; this.on(step); step(0.001);
  }
  /** Happy ending: cheer, bits of paper, everyone claps. */
  async cheer(n = 3) { this.G.audio.sfx('cheer'); for (const a of this.cast) if (a.pid) a.play(rand() < 0.5 ? 'cheer' : 'clap', { dur: 2.2 }); for (let i = 0; i < n; i++) { this.burst(rand() * 6 - 3, 2.6 + rand(), rand() * 3 - 2, { n: 26, up: 2 }); await this.wait(0.28); } }
  flash() { const n = el('div.fst-flash'); this.hud.append(n); this.G.audio.sfx('camera'); this.G.sched.after(0.5, () => n.remove()); }
}
const BIT = new THREE.PlaneGeometry(1, 0.62); const BIT_MAT = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, color: '#ffffff' }), BIT_GLOW = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, color: '#ffffff', fog: false });
/** Called once a frame by the festivals feature, after the land has set its light. */
export const tickStage = (dt) => Stage.cur?.tick(dt);

// ---------------------------------------------------------------- pictures as stickers in the 3D view
const TEX = new Map();
/** Any icon (item key, id or svg text) as a texture. */
export function iconTexture(id, px = 192) {
  const k = id.length > 80 ? id : id.split(':')[0]; if (TEX.has(k)) return TEX.get(k);
  const c = document.createElement('canvas'); c.width = c.height = px; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TEX.set(k, t);
  let s = id.startsWith('<') ? id : icon(id); if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); s = s.replace('<svg', `<svg width="${px}" height="${px}"`);
  const im = new Image(); im.onload = () => { const g = c.getContext('2d'), o = px * 0.06; g.drawImage(im, o, o, px - o * 2, px - o * 2); t.needsUpdate = true; }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); return t;
}
/** A picture that always faces the camera, standing on its lower edge. */
export function sticker(id, size = 0.6, { base = true, tint = '#ffffff' } = {}) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: iconTexture(id), transparent: true, alphaTest: 0.05, color: tint, fog: true })); s.scale.setScalar(size); if (base) s.center.set(0.5, 0.06); return s; }
/** Soft round light. */
let GLOW; export function halo(colour = '#ffc56a', size = 1.4, opacity = 0.8) { if (!GLOW) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); GLOW = new THREE.CanvasTexture(c); } const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: colour, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; }
/** Build with a Kit and get a mesh: make(k => k.box(…), MAT.indoor) */
export function make(fn, mat = MAT.indoor, o) { const k = new Kit(); fn(k); return k.mesh(mat, o); }
export { lerp, ease };
