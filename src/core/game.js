// G: the one object every module receives. See ARCHITECTURE.md for the full list of what hangs off it.
import * as THREE from 'three';
import { Bus, Sched, fillDefaults, el, rng, hashStr } from './util.js';
import { newState, migrate } from './state.js';
import { Save } from './save.js';
import { Time } from './time.js';
import { Input } from './input.js';
import { Cam } from './camera.js';
import { Actor } from './actor.js';
import { World } from '../world/world.js';
import { UI } from '../ui/ui.js';
import { Audio } from '../audio/audio.js';
import { makeCreature } from '../gfx/creatures/index.js';
import { U } from '../gfx/kit.js';
import { item, itemName, sellPrice, baseId, qualityOf } from '../data/items.js';
import { FEATURES } from '../features.js';
import { Quality } from './quality.js';
import { Duo } from '../together/duo.js';

export class Game {
  /** link: the string to the other player (net/link.js), already tied. Without it the game is for one, which only the tests use. */
  constructor(q, link = null) {
    this.q = q; this.test = q.has('fresh'); Save.volatile = this.test; this.bus = new Bus(); this.sched = new Sched(); this.locks = new Set(); this.actors = new Set(); this.Save = Save;
    const saved = link ? null : Save.load(), mine = link?.mine(); this.isNew = !saved; this.state = migrate(link ? link.world() : saved ? saved.state : newState()); if (link) for (const k of ['settings', 'tips', 'played', 'last']) { if (mine[k] !== undefined) this.state[k] = mine[k]; else delete this.state[k]; }
    this.away = saved ? Date.now() - saved.at : mine?.last ? Date.now() - mine.last : 0;
    fillDefaults(this.state, newState());
    this.features = {}; for (const f of FEATURES) { this.features[f.id] = f; if (f.defaults) this.state[f.id] = fillDefaults(this.state[f.id] || {}, f.defaults(this.state)); }
    this.state.duo = fillDefaults(this.state.duo || {}, Duo.defaults()); if (link) this.state.who = link.seat; new Duo(this, link);
    if (this.test) this._testState();
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }); this.renderer.domElement.id = 'view'; document.body.prepend(this.renderer.domElement);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace; this.renderer.toneMapping = THREE.NoToneMapping; this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(42, 1, 0.2, 260); this.quality = new Quality(this);
    this.audio = new Audio(this); this.ui = new UI(this); this.time = new Time(this); this.cam = new Cam(this); this.world = new World(this); this.input = new Input(this); this.actionHooks = []; this.uses = {};
    addEventListener('resize', () => this.resize()); this.resize();
  }
  _testState() { const q = this.q, s = this.state; s.started = !q.has('title'); s.flags.intro = !q.has('title'); if (q.get('who')) s.who = q.get('who'); if (q.get('day')) s.time.day = +q.get('day'); if (q.get('hour')) s.time.min = +q.get('hour') * 60; if (q.get('buttons')) s.buttons = +q.get('buttons'); if (q.get('weather')) s.time.forced[s.time.day] = q.get('weather'); s.settings.quality = q.get('q') || 'high'; if (q.has('all')) s.flags.all = true; if (q.has('notips')) s.settings.tips = false; for (const p of (q.get('items') || '').split(',').filter(Boolean)) { const [k, n] = p.split('*'); s.inv[k] = +n || 1; s.seen[baseId(k)] = 1; } }
  makeCreature(kind, look, opts) { return makeCreature(this, kind, look, opts); }
  /** Everything is built here, in order: world and features' init, then start. */
  async boot() {
    const s = this.state, B = s.bears; const mk = (id) => { const b = B[id]; const a = new Actor(this, { id, bear: true, kind: id, look: b.look, name: id === 'bo' ? 'Bo' : 'Ba', voice: id === 'bo' ? 1 : 1.3, colour: id === 'bo' ? '#6d8f4e' : '#D9486E', x: b.x, z: b.z, loc: 'out', creatureOpts: { hero: true, outfit: b.outfit } }); a.heading = 0; return a; };
    this.bears = { bo: mk('bo'), ba: mk('ba') };
    for (const f of Object.values(this.features)) try { await f.init?.(this); } catch (e) { console.error(`[init ${f.id}]`, e); }
    for (const f of Object.values(this.features)) try { await f.start?.(this); } catch (e) { console.error(`[start ${f.id}]`, e); }
    for (const id of ['bo', 'ba']) { const b = B[id], a = this.bears[id]; if (this.world.locs[b.loc]) a.place(b.x, b.z, b.face || 0, b.loc); }
    if (this.q.get('at')) { const [x, z, yaw, dist, pitch] = this.q.get('at').split(',').map(Number); this.player.place(x, z, 0, 'out'); this.partner.place(x + 1.4, z + 0.4, 0, 'out'); if (!isNaN(yaw)) this.cam.want.yaw = yaw; if (!isNaN(dist)) this.cam.want.dist = dist; if (!isNaN(pitch)) this.cam.want.pitch = pitch; }
    this.duo.start(); const loc = this.player.loc; if (loc !== 'out') { const k = { ...this.player.pos }; await this.world.enter(loc, k.x, k.z, this.player.heading, { fade: false, withPartner: false }); } this.cam.snap();
    this.bus.on('minute', (m) => { for (const f of Object.values(this.features)) try { f.minute?.(this, m); } catch (e) { console.error(`[minute ${f.id}]`, e); } });
    const leave = () => this.save(true); addEventListener('pagehide', leave); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
    this._saveT = 0;
  }
  // ---------- who is who
  get who() { return this.state.who; }
  get player() { return this.bears[this.state.who]; }
  get partner() { return this.bears[this.state.who === 'bo' ? 'ba' : 'bo']; }
  /** Play as the other bear. */
  swap() { if (this.duo.on) return; const a = this.player; a.stop(); this.partner.stop(); this.state.who = this.partner.id; const p = this.player; if (p.loc !== this.world.loc) this.world.enter(p.loc, p.pos.x, p.pos.z, p.heading, { withPartner: false }); this.bus.emit('swap', this.state.who); }
  // ---------- stopping the player moving
  lock(t) { this.locks.add(t); this.player?.stop(); } unlock(t) { this.locks.delete(t); }
  get locked() { return this.locks.size > 0; }
  /** Has something opened yet? Time gates come from the design; ?all opens everything. */
  open(id) { if (this.state.flags.all) return true; const d = this.time.day; return { wood: d >= 3, cove: d >= 15, stall: d >= 29, nightmarket: d >= 15, orchard: d >= 1 }[id] ?? !!this.state.flags[id]; }
  // ---------- money and things. Always go through these so sounds, stats and saving happen.
  has(key, n = 1) { return (this.state.inv[key] || 0) >= n; }
  /** Count of an item in any quality. */
  count(id) { let n = 0; for (const k in this.state.inv) if (baseId(k) === id) n += this.state.inv[k]; return n; }
  add(key, n = 1, { quiet = false } = {}) { if (n <= 0) return; const s = this.state; s.inv[key] = (s.inv[key] || 0) + n; const id = baseId(key), first = !s.seen[id]; s.seen[id] = (s.seen[id] || 0) + n; if (!quiet) { this.ui.gain(key, n); this.audio.sfx('pickup'); } this.bus.emit('gain', key, n, first); this.dirty = true; }
  /** Remove n of an item, plain ones first if given a bare id with `any`. Returns true if there were enough. */
  take(key, n = 1, { any = false } = {}) { const inv = this.state.inv; if (any) { if (this.count(key) < n) return false; for (const q of ['', ':1', ':2']) { const k = key + q, u = Math.min(n, inv[k] || 0); if (u) { inv[k] -= u; if (!inv[k]) delete inv[k]; n -= u; } } this.bus.emit('inv'); return true; } if (!this.has(key, n)) return false; inv[key] -= n; if (!inv[key]) delete inv[key]; this.bus.emit('inv'); this.dirty = true; return true; }
  /** Pay. Returns false (with a gentle message) when there are too few buttons. */
  pay(n, why = 'shop') { if (this.state.buttons < n) { this.audio.sfx('nope'); this.ui.toast(`You’ll need ${n - this.state.buttons} more buttons for that`, 'button'); return false; } this.state.buttons -= n; this.stat('spent', n); this.audio.sfx('pay'); this.bus.emit('spend', n, why); this.save(); return true; }
  earn(n, why = 'sale') { n = Math.round(n); this.state.buttons += n; this.stat('earned', n); this.stat('earned_' + why, n); this.audio.sfx('coins'); this.bus.emit('earn', n, why); this.save(); }
  stat(k, n = 1) { this.state.stats[k] = (this.state.stats[k] || 0) + n; }
  /** Home Book stamp, once each. group: crops dishes fish rooms keepsakes stars forage visitors festivals animals friends */
  stamp(group, id) { const s = (this.state.stamps[group] ??= {}); if (s[id]) return false; s[id] = this.time.day; this.bus.emit('stamp', group, id); this.dirty = true; return true; }
  hasStamp(group, id) { return !!this.state.stamps[group]?.[id]; }
  /** Random numbers that are the same each time for this save, day and tag. */
  dayRng(tag, day = this.time.day) { return rng(hashStr(`${this.state.seed}|${day}|${tag}`)); }
  /** Use a spot: walk up to it if needed, face it, act. */
  async useSpot(s) {
    const P = this.player, p = this.world.spotPos(s); if (this._using) return; const reach = Math.max(0.9, s.r * 0.95);
    if (s.stand) { if (P.distTo(s.stand) > 0.25 && !(await P.walkTo(s.stand.x, s.stand.z))) { if (P.distTo(s.stand) > 1.2) return; } } else if (P.distTo(p) > reach) { const t = this.world.gridOf(P.loc).nearestFree(p.x + (P.pos.x - p.x) * 0.02, p.z + (P.pos.z - p.z) * 0.02, s.r + 1.5) || p; await P.walkTo(t.x, t.z, { near: 0.3 }); if (P.distTo(this.world.spotPos(s)) > s.r + 0.8) return; }
    if (!this.world.live(s) || this.locked) return; this._using = true; try { P.stop(); if (s.stand?.face !== undefined) P.heading = s.stand.face; else if (P.distTo(p) > 0.25) await P.faceTo(this.world.spotPos(s), 0.12); await s.act(this, s); } catch (e) { console.error(`[spot ${s.id}]`, e); } finally { this._using = false; }
  }
  // ---------- saving
  /** save() soon, save(true) this instant. */
  save(now = false) { this.dirty = true; if (now) this._write(); }
  _write() { if (this.duo.on) return this.duo.write(); if (!this.state.started) return; for (const id of ['bo', 'ba']) { const a = this.bears[id], b = this.state.bears[id]; b.x = +a.pos.x.toFixed(2); b.z = +a.pos.z.toFixed(2); b.face = +a.heading.toFixed(2); b.loc = a.loc; } for (const f of Object.values(this.features)) f.beforeSave?.(this); this.state.last = Date.now(); const ok = Save.write(this.state); this.dirty = false; this._saveT = 0; if (!ok) this.ui.saved(false); this.bus.emit('saved', ok); return ok; }
  // ---------- the night
  /** Go to the next morning. Features' night(G, news) run with the OLD day still set, then day+1, then morning(G, news). news: push {icon, text}. */
  async nextDay({ allNight = false, text } = {}) {
    if (this._night) return; this._night = true; const D = this.duo, both = D.live, t = this.state.time, season0 = this.time.season; this.lock('night'); this.time.hold('night'); this.bus.emit('dusk');
    const news = [], work = async () => {
      for (const f of Object.values(this.features)) try { await f.night?.(this, news); } catch (e) { console.error(`[night ${f.id}]`, e); }
      t.day += 1; t.min = 360; t.tired = allNight; const changed = this.time.season !== season0; if (changed) this.bus.emit('season', this.time.season);
      for (const f of Object.values(this.features)) try { await f.morning?.(this, news, { allNight, newSeason: changed }); } catch (e) { console.error(`[morning ${f.id}]`, e); }
      this.news = news; this.bus.emit('day', t.day, { allNight, newSeason: changed, news }); if (!D.on) { this._write(); Save.snapshot(this.state); }
    };
    await this.ui.fade(() => (D.on ? D.night(work, both) : work()), text ?? (allNight ? 'Oh my, the sun is coming up already…' : 'Good night, sleep tight…'));
    this._night = false; this.unlock('night'); this.time.release('night'); this.bus.emit('awake', { allNight, newSeason: this.time.season !== season0, news: this.news });
  }
  // ---------- frames
  resize() { this.quality.apply(); const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.fov = 42; this.camera.updateProjectionMatrix(); }
  /** On the frozen pond the bears glide: slow to start, slow to stop, and a soft bump at the fishing hole. */
  _skate(P, m, dt) {
    const L = this.land, out = this.world.loc === 'out' && L?.frozen, on = (a) => out && a.loc === 'out' && L.surface(a.pos.x, a.pos.z) === 'ice';
    for (const a of this.partner.remote ? [P] : [P, this.partner]) { const go = on(a) && a.vel > 0.9; if (go && !a.anim) { a.keepAnim = true; a.play('skate'); } else if (a.anim === 'skate' && (!on(a) || a.vel < 0.45)) { a.keepAnim = false; a.idle(); } else if (a.keepAnim && a.anim !== 'skate') a.keepAnim = false; }
    if (!on(P) || this.locked || P.path || (P.anim && P.anim !== 'skate')) { this._sl = null; return false; }
    const s = (this._sl ??= { x: Math.sin(P.heading) * P.vel, z: Math.cos(P.heading) * P.vel, n: 0 }), l = Math.hypot(m.x, m.z) || 1, top = m.mag > 0 ? 2 + m.mag * 5.2 : 0, k = 1 - Math.exp(-dt * (m.mag > 0 ? 2.1 : 0.85));
    s.x += ((m.x / l) * top - s.x) * k; s.z += ((m.z / l) * top - s.z) * k; const v = Math.hypot(s.x, s.z); if (v < 0.15 && !(m.mag > 0)) { s.x = s.z = 0; return true; }
    P.steer(s.x, s.z, dt); if (!P.vel && v > 0.5) { s.x *= -0.4; s.z *= -0.4; if (v > 2.5) this.audio.sfx('boop', { vol: 0.5 }); }
    s.n += v * dt; if (s.n > 14) { s.n = 0; this.stat('skated'); this.ui.tip('skate', 'Whee! Ice is very slippery, so let go early and glide.'); } return true;
  }
  tick(dt) {
    U.uTime.value += dt; this.duo.tick(dt); this.input.tick(); this.sched.tick(dt); this.time.tick(dt); const P = this.player, m = this.input.move;
    if (this._skate(P, m, dt)) { /* gliding on the pond */ } else if (m.mag > 0 && !this.locked) { if (P.path) P.stop(); const s = (m.mag > 0.82 ? 6 : 1.2 + m.mag * 3.6) * (this.speedMul || 1); P.steer(m.x / (Math.hypot(m.x, m.z) || 1) * s, m.z / (Math.hypot(m.x, m.z) || 1) * s, dt); }
    for (const f of Object.values(this.features)) try { f.update?.(this, dt); } catch (e) { if (!(f._err = (f._err || 0) + 1) || f._err < 4) console.error(`[update ${f.id}]`, e); }
    for (const a of this.actors) a.tick(dt); this.world.tick(dt); this.cam.tick(dt); this.ui.frame(); this.audio.tick(dt); U.uBear.value.set(P.pos.x, P.pos.y, P.pos.z, 0.9);
    this.state.played += dt; this._saveT += dt; if (this._saveT > 10 && (this.state.started || this.duo.on)) { this._write(); }
  }
  /** Minigames with their own scene set G.renderOverride = () => … while they run. */
  render() { if (this.renderOverride) this.renderOverride(); else this.renderer.render(this.scene, this.camera); }
}
