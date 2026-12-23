// The living creature: body, coat, face, clothes, springs and the frame update. index.js puts the kinds together.
import * as THREE from 'three';
import { U } from '../kit.js';
import { clamp, damp, angDiff, lerp, rng, hashStr } from '../../core/util.js';
import { compile, mesh as meshBody, furLength, cast } from './sdf.js';
import { furMaterial, faceMaterial, clothMaterial } from './shade.js';
import { faceGeometry, EXPR } from './face.js';
import { UP, UP_PARENT, UprightRig, Pose, POSE, ANIMS, findAnim, seated, locomote, idx } from './upright.js';
import { EYES, EYE_COLOURS } from './look.js';
import { wearGeometry } from './wear.js';
import { prop } from './props.js';
export const SPECIES = {};
export const speciesOf = (kind, look) => (SPECIES[kind] || SPECIES.bo)(look || {});
const I4 = new THREE.Matrix4(), _v = new THREE.Vector3(), FLAT = [0, 0, 0, 0];
// ---------------------------------------------------------------- bodies, built once per shape and kept
const bodies = new Map(), KEEP = 60; export const stats = { built: 0, ms: 0, slowest: 0, list: [] };
export function bodyOf(kind, look) {
  const sp = speciesOf(kind, look), key = kind + (sp.shapeKey || ''); let b = bodies.get(key);
  if (!b) {
    const t0 = performance.now(), S = compile(sp.shapes), M = meshBody(S, sp.cell, sp.bones || UP, { wrap: sp.wrap ?? 0.09, soft: sp.soft ?? 3 }), A = (a, n) => new THREE.BufferAttribute(a, n);
    b = { key, M, S, attr: { position: A(M.pos, 3), normal: A(M.nrm, 3), skinIndex: A(M.si, 4), skinWeight: A(M.sw, 4) }, index: A(M.idx, 1), coats: new Map(), faces: new Map() }; bodies.set(key, b); if (bodies.size > KEEP) bodies.delete(bodies.keys().next().value);
    const ms = performance.now() - t0; stats.built++; stats.ms += ms; stats.slowest = Math.max(stats.slowest, ms); stats.list.push([kind, Math.round(ms), M.idx.length / 3]);
  }
  return { b, sp };
}
/** Fur length and colour masks for one look. */
function coatOf(b, sp) {
  const L = sp.look || {}, key = [L.pattern, L.furBody, L.furCheek, sp.coatKey].join(); let c = b.coats.get(key); if (c) return c;
  const M = b.M, len = furLength(M, compile(sp.shapes)), n = M.n, fur = new Uint8Array(n * 4), aux = new Uint8Array(n * 4), bi = Object.fromEntries((sp.bones || UP).map((q, i) => [q, i])), p = [0, 0, 0], nn = [0, 0, 0], max = sp.lenMax || 0.12;
  let at = 0; const v = { w: (name) => { const q = bi[name]; let s = 0; for (let k = 0; k < 4; k++) if (M.si[at * 4 + k] === q) s += M.sw[at * 4 + k]; return s; } }, B = (x) => clamp(x) * 255;
  for (at = 0; at < n; at++) { for (let k = 0; k < 3; k++) { p[k] = M.pos[at * 3 + k]; nn[k] = M.nrm[at * 3 + k]; } v.len = len[at]; v.belly = v.tip = v.dark = v.skin = v.spine = 0; sp.paint?.(p, nn, v); len[at] = v.len; const o = at * 4; fur[o] = B(v.len / max); fur[o + 1] = B(v.belly); fur[o + 2] = B(v.tip); fur[o + 3] = B(v.dark); aux[o] = B(v.skin); aux[o + 2] = M.ao[at] * 255; aux[o + 3] = B(v.spine); }
  const A = (a) => new THREE.BufferAttribute(a, 4, true); c = { len, max, fur: A(fur), aux: A(aux), bare: A(new Uint8Array(n * 4)) }; b.coats.set(key, c); if (b.coats.size > 16) b.coats.delete(b.coats.keys().next().value); return c;
}
// ---------------------------------------------------------------- only the nearest neighbours get real fur
export const crowd = new Set(); let tickAt = -1, builtAt = -1;
function share(G) {
  if (tickAt === U.uTime.value) return; tickAt = U.uTime.value; const near = []; for (const c of crowd) { if (c.seen !== undefined && tickAt - c.seen > 0.5) c.camDist = 1e3; if (c.group === 'npc') near.push(c); }
  near.sort((a, b) => a.camDist - b.camDist); near.forEach((c, i) => (c.allowed = i < (G.quality.now.npcs ?? 6)));
}
const S0 = () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
const spring = (s, tx, ty, tz, k, c, dt) => { s.vx += (-k * s.x - c * s.vx - tx) * dt; s.vy += (-k * s.y - c * s.vy - ty) * dt; s.vz += (-k * s.z - c * s.vz - tz) * dt; s.x = clamp(s.x + s.vx * dt, -1, 1); s.y = clamp(s.y + s.vy * dt, -1, 1); s.z = clamp(s.z + s.vz * dt, -1, 1); };

export class Creature {
  constructor(G, kind, look, opts = {}) {
    this.G = G; this.kind = kind; this.opts = opts; this.look = look || null; this.root = new THREE.Group(); this.rig = new THREE.Group(); this.root.add(this.rig); this.hand = new THREE.Object3D(); this.handL = new THREE.Object3D(); this.mid = new THREE.Object3D(); this.rig.add(this.hand, this.handL, this.mid);
    this.r = rng(hashStr(kind + (opts.seed ?? crowd.size))); this.t = this.r() * 20; this.animT = 0; this.speedMul = 1; this.v = 0; this.ph = this.r() * 6; this.locoW = 0; this.anim = 'idle'; this.loop = true; this.expr = 'neutral'; this.camDist = 5; this.blinkT = 1 + this.r() * 3; this.blink = 0; this.talkW = 0; this.talking = false; this.wetB = 0; this.snowB = 0; this.fluffy = false;
    this.jig = S0(); this.tjig = S0(); this.lagS = S0(); this.lastV = new THREE.Vector3(); this.lastP = new THREE.Vector3(NaN, 0, 0); this.lastYaw = 0; this.spin = 0; this.look3 = null; this.lookY = this.lookP = this.eyeX = this.eyeY = 0; this.f = {}; this.habitT = 6 + this.r() * 8; this.top = new THREE.Vector3(NaN, 0, 0); this.outfit = opts.outfit || null; this.fade = 1;
    crowd.add(this); const sp = speciesOf(kind, look); this.measure(sp); if (sp.hero || opts.now) this.build();
  }
  measure(sp) { const s = (this.opts.scale || 1) * sp.S; this.height = (sp.tall ?? 1.12) * s; this.radius = (sp.wide ?? 0.36) * s; this.scale = s; this.group = this.opts.group || sp.group || (sp.hero ? 'hero' : 'npc'); }
  /** Meshes are made the first time a creature is near, one per frame, so starting the game stays quick. */
  build() {
    if (this.built) return; this.built = true; const { b, sp } = bodyOf(this.kind, this.look); this.b = b; this.sp = sp; this.measure(sp);
    const names = sp.bones || UP, par = sp.parent || UP_PARENT, B = (this.bones = {}); this.boneList = names.map((n) => { const q = new THREE.Bone(); q.name = n; B[n] = q; return q; }); for (const n of names) (par[n] ? B[par[n]] : this.rig).add(B[n]);
    this.skel = new THREE.Skeleton(this.boneList, names.map(() => new THREE.Matrix4())); this.furMat = furMaterial(); this.faceMat = faceMaterial();
    const skinned = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.bind(this.skel, I4); m.castShadow = m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (sp.tall ?? 1.12) * 0.5, 0), (sp.tall ?? 1.12) * 0.95 + 0.2); this.rig.add(m); return m; };
    this.fur = skinned(new THREE.InstancedBufferGeometry(), this.furMat); this.fur.onBeforeShadow = (r, o, c, sc, g) => { g._n = g.instanceCount; g.instanceCount = 1; }; this.fur.onAfterShadow = (r, o, c, sc, g) => { g.instanceCount = g._n; };
    this.cloth = skinned(new THREE.BufferGeometry(), clothMaterial()); this.faceMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.faceMat); this.faceMesh.receiveShadow = true; this.faceMesh.renderOrder = 1; B[sp.faceBone || 'head'].add(this.faceMesh); this.begin(); this.dress();
  }
  begin() { this.pose = new Pose(); this.over = new Pose(); this.cur = new Float32Array(POSE); this.from = new Float32Array(POSE); }
  /** Measurements that animations need: where the mouth, tummy and seat are. */
  gauge() {
    const sp = this.sp, J = sp.J; for (const n of sp.bones || UP) { const p = (sp.parent || UP_PARENT)[n], j = J[n], k = p ? J[p] : [0, 0, 0]; this.bones[n].position.set(j[0] - k[0], j[1] - k[1], j[2] - k[2]); this.skel.boneInverses[this.boneList.indexOf(this.bones[n])].makeTranslation(-j[0], -j[1], -j[2]); }
    if (!sp.up) return; this.solver = new UprightRig(J, this.bones, sp); const A = this.solver.A, H = this.solver.H, sy = J.armL[1], z0 = (y) => (cast(this.b.S, [0, y, 3], [0, 0, -1], 5) || [0, y, 0.2])[2], my = sp.mouth ? sp.mouth.y : J.snout[1], M = z0(my), back = cast(this.b.S, [0, J.hips[1], -3], [0, 0, 1], 5)?.[2] ?? -0.25, tz = z0(J.belly[1]), cz = z0(J.chest[1]);
    this.c = { A, H, breath: sp.breath || 2, lively: sp.lively ?? 1, gait: { kind: 'waddle', roll: 0.6, bounce: 1, stride: 1, lift: 1, rate: 1, ...sp.gait }, restX: (J.handL[0] + 0.015) / A, restY: (J.handL[1] - sy) / A * 1.02, seatX: 0.72, seatY: sp.seatY ?? -0.95, seatZ: (tz + 0.02) / A, my: (my - sy) / A, mz: (M + 0.02) / A, ey: ((sp.eyes?.y ?? my + 0.08) - sy) / A, tz: (tz + 0.03) / A, cz: Math.max(0.2, (cz - 0.02) / A), sitY: (sp.bottom ?? 0.15) / H - 1, sitF: 0.35, sitZ: (tz * 0.62 + 0.10) / H, lieY: (-back * 0.86 + 0.02) / H - 1, swimY: 0.02 / H - 1, speed: 0 };
  }
  /** (Re)apply shape, colours, coat and face after the look changed. */
  dress() {
    const { b, sp } = bodyOf(this.kind, this.look), L = sp.look || {}; this.b = b; this.sp = sp; this.measure(sp); this.gauge();
    const c = (this.coat = coatOf(b, sp)), g = this.fur.geometry; g.setIndex(b.index); for (const n in b.attr) g.setAttribute(n, b.attr[n]); g.setAttribute('aFur', c.fur); g.setAttribute('aAux', c.aux); this._layersFor = -1;
    const u = this.furMat.uniforms, F = sp.fur || {}; sp.cols.forEach((q, i) => u.uCol.value[i].set(q)); u.uLen.value = c.max; u.uScale.value = (F.scale || 1) / 0.24; u.uFuzz.value = F.fuzz ?? 0.4; u.uCurl.value = F.curl || 0; u.uSpine.value = F.spine || 0; u.uFreckle.value = F.freckle || 0; u.uMarble.value = F.marble || 0; u.uSkin.value = F.skin || 0; u.uFlat.value = F.flat ?? 0.55; this.droop = F.droop ?? 0.4;
    if (sp.blush) { const s = cast(b.S, [sp.blush.x, sp.blush.y, 3], [0, 0, -1], 5) || [sp.blush.x, sp.blush.y, 0.1]; u.uBlush.value.set(s[0], s[1], s[2], sp.blush.r); } this.blushOn = sp.blush ? (L.blush === false ? 0 : sp.blush.on ?? 0.55) : 0;
    const fk = [L.nose, sp.coatKey].join(); let f = b.faces.get(fk); if (!f) b.faces.set(fk, (f = faceGeometry(b.S, sp, sp.J[sp.faceBone || 'head']))); this.faceMesh.geometry = f.geo; this.faceInfo = f.info;
    const m = this.faceMat.uniforms, E = (this.E = { ...EYES[0], ...(typeof L.eyes === 'string' ? EYES.find((e) => e.id === L.eyes) : null), ...sp.eyes?.shape }); m.uShape.value.set(E.w, E.h, E.sq || 2.1, E.lash || 0); m.uLid.value.set(E.lid, E.slant, E.low, E.shine); const ec = L.eyeCol && (EYE_COLOURS.find((e) => e.id === L.eyeCol)?.col || (String(L.eyeCol)[0] === '#' && L.eyeCol)); m.uEyeCol.value.set(ec || sp.eyes?.col || '#7a4524');
    m.uLidCol.value.set(sp.lid || (L.pattern === 'spectacles' ? sp.cols[1] : sp.cols[0])); m.uLineCol.value.set(sp.line || '#2a1610'); m.uNoseCol.value.set(sp.nose?.col || '#33201a'); m.uBrowCol.value.set(sp.brow?.col || sp.cols[0]); if (!sp.brow?.col) m.uBrowCol.value.multiplyScalar(0.42); m.uMouth2.value.set(sp.mouth?.teeth || 0, 1, sp.mouth?.line ?? 1, sp.mouth?.thick ?? 0.042);
    this.rig.scale.setScalar(this.scale); this.refit(); this.evaluate(0); this.emote(0.2);
  }
  /** Clothes, horns, beaks and shells: one mesh, and the fur lies flat underneath. */
  refit() {
    const o = this.sp.hero ? this.outfit || {} : { ...this.sp.outfit, ...this.outfit }, w = wearGeometry(this.b, this.sp, o); this.cloth.geometry.dispose(); this.cloth.geometry = w.geo; this.cloth.visible = !!w.geo.index?.count; const n = this.b.M.n; let a = this.coat.bare;
    if (w.cover) { const u = new Uint8Array(n * 4); for (let i = 0; i < n; i++) u[i * 4] = clamp(w.cover[i]) * 255; a = new THREE.BufferAttribute(u, 4, true); } this.fur.geometry.setAttribute('aCover', a);
  }
  // ------------------------------------------------------------ the interface
  /** Start an animation. Returns its length in seconds. */
  play(name, { loop = true, speed = 1, hold = false } = {}) {
    name = name || 'idle'; const a = this.findAnim(name), len = a.len / speed; this.speedMul = speed; this.holdEnd = hold; this.loop = loop && !hold; if (name === this.anim && loop && !this.habit) return len;
    if (this.built) { this.from.set(this.cur); this.fade = 0; } this.anim = name; this.habit = null; this.animT = 0; this.a = a; this.props(); return len;
  }
  findAnim(n) { return findAnim(n); }
  get anims() { return Object.keys(ANIMS); }
  /** Put the right tools into the paws. A held object always wins over the animation's own. */
  props() {
    const a = this.a || this.findAnim(this.anim), s = 1 / this.scale * clamp(this.scale, 0.75, 1.35); for (const h of [this.hand, this.handL, this.mid]) for (const c of [...h.children]) c.removeFromParent();
    if (this.held) (a.carry ? this.mid : this.hand).add(this.held); this.tip = null; const put = (h, id) => { const o = id && prop(id); if (o) { o.scale.setScalar(s); h.add(o); if (o.userData.tip) this.tip = o.children.find((c) => c.name === 'tip'); } };
    if (!this.held || a.carry) put(this.hand, a.prop); put(this.handL, a.propL); put(this.mid, a.both);
  }
  setMove(s) { this.v = s; }
  face(name, dur) { this.expr = EXPR[name] ? name : 'neutral'; this.exprT = dur ?? 1e9; }
  talk(on) { this.talking = !!on; }
  /** Look at a point in the world ({x,y,z}, Object3D or Actor); null to stop. */
  lookAt(p) { this.look3 = p || null; }
  headTop(q) { if (!isNaN(this.top.x)) return q.copy(this.top); return q.copy(this.root.position).setY(this.root.position.y + this.height + 0.2); }
  hold(o) { this.held?.removeFromParent(); this.held = o || null; this.props(); }
  setLook(l) { this.look = l; if (this.built) this.dress(); else this.measure(speciesOf(this.kind, l)); }
  setOutfit(o) { this.outfit = o; if (this.built) this.refit(); }
  /** Press the fur down round a point (a hug, a stroke). A place on the ground counts as the chest. */
  press(p, dur = 1.1, k = 1) { if (!this.built || !p) return; const q = p.pos || p, r = this.root.position; _v.set(q.x, q.y ?? 0, q.z); if (_v.y < r.y + 0.2 * this.height) { const dx = _v.x - r.x, dz = _v.z - r.z, d = Math.hypot(dx, dz) || 1; _v.set(r.x + dx / d * this.radius * 0.9, r.y + this.height * 0.45, r.z + dz / d * this.radius * 0.9); } const i = (this._pi = 1 - (this._pi || 0)); this.furMat.uniforms.uPress.value[i].set(_v.x, _v.y, _v.z, k); (this._press ??= [0, 0])[i] = dur; }
  setFluffy(on) { this.fluffy = !!on; }
  setWet(k) { this.wetB = clamp(k); }
  dispose() { crowd.delete(this); if (!this.built) return; this.fur.geometry.dispose(); this.furMat.dispose(); this.faceMat.dispose(); this.cloth.geometry.dispose(); this.cloth.material.dispose(); this.skel.dispose(); }
  // ------------------------------------------------------------ every frame
  update(dt, o = {}) {
    this.camDist = o.camDist ?? this.camDist; this.seen = U.uTime.value; share(this.G);
    if (!this.built) { if (this.camDist > 46 || builtAt === U.uTime.value) return; builtAt = U.uTime.value; this.build(); }
    this.t += dt; this._skip = (this._skip || 0) + dt; if (this.camDist > 18 && (this._odd = !this._odd)) return; const step = Math.min(this._skip, 0.1); this._skip = 0; this.motion(step); this.evaluate(step); this.emote(step); this.coatFrame(step, o);
  }
  /** Springs that make ears, cheeks, tail and fur lag behind. */
  motion(dt) {
    const r = this.root, p = r.position; if (isNaN(this.lastP.x) || p.distanceTo(this.lastP) > 2 || dt <= 0) { this.lastP.copy(p); this.lastV.set(0, 0, 0); this.lastYaw = r.rotation.y; if (dt <= 0) return; }
    const vx = (p.x - this.lastP.x) / dt, vy = (p.y - this.lastP.y) / dt + (this.bobV || 0), vz = (p.z - this.lastP.z) / dt; this.lastP.copy(p); const ax = clamp((vx - this.lastV.x) / dt, -40, 40), ay = clamp((vy - this.lastV.y) / dt, -60, 60), az = clamp((vz - this.lastV.z) / dt, -40, 40); this.lastV.set(vx, vy, vz);
    const dy = angDiff(this.lastYaw, r.rotation.y); this.lastYaw = r.rotation.y; this.spin = damp(this.spin, clamp(dy / dt, -9, 9), 9, dt); const c = Math.cos(r.rotation.y), s = Math.sin(r.rotation.y), lx = ax * c - az * s, lz = ax * s + az * c, k = this.G.state?.settings?.calm ? 0.35 : 1;
    spring(this.jig, (lx * 0.9 + this.spin * 1.4) * k, ay * 0.55 * k, lz * 0.9 * k, 210, 11, dt); spring(this.tjig, (lx * 0.8 + this.spin * 2.2) * k, ay * 0.6 * k, lz * 0.8 * k, 130, 8, dt); const L = this.lagS; L.x = damp(L.x, clamp(vx * 0.11, -0.6, 0.6), 7, dt); L.y = damp(L.y, clamp(vy * 0.16, -0.5, 0.5), 9, dt); L.z = damp(L.z, clamp(vz * 0.11, -0.6, 0.6), 7, dt);
  }
  /** Which animation is running, and how far. Handles ends, little habits and crossfades for every kind of body. */
  clock(dt) {
    this.a ||= this.findAnim(this.anim); let a = this.habit ? this.findAnim(this.habit) : this.a; const cut = () => { this.from.set(this.cur); this.fade = 0; this.animT = 0; }; this.animT += dt * this.speedMul;
    if (this.animT >= a.len) { if (this.habit) { this.habit = null; cut(); a = this.a; } else this.animT = this.loop ? this.animT % a.len : a.len; }
    if (this.anim === 'idle' && !this.habit && this.v < 0.1 && !this.talking && this.sp.habits && !this.quiet && !this.G.state?.settings?.calm && (this.habitT -= dt) < 0) { this.habitT = 9 + this.r() * 12; this.habit = this.sp.habits[Math.floor(this.r() * this.sp.habits.length)]; cut(); a = this.findAnim(this.habit); }
    if (this.habit && (this.v > 0.1 || this.talking)) { this.habit = null; cut(); a = this.a; } return a;
  }
  gaze(dt) {
    let ty = 0, tp = 0; const l = this.look3, r = this.root; if (l) { const q = l.pos ? _v.copy(l.pos).setY(l.pos.y + (l.creature?.height ?? 1) * 0.75) : l.isObject3D ? l.getWorldPosition(_v) : _v.set(l.x, l.y ?? r.position.y + this.height * 0.7, l.z); const dx = q.x - r.position.x, dz = q.z - r.position.z; ty = angDiff(r.rotation.y, Math.atan2(dx, dz)); tp = -Math.atan2(q.y - r.position.y - this.height * 0.72, Math.hypot(dx, dz) + 0.2); if (Math.abs(ty) > 2.2) ty = tp = 0; }
    const d = dt || 1; this.lookY = damp(this.lookY, clamp(ty, -0.95, 0.95), 7, d); this.lookP = damp(this.lookP, clamp(tp, -0.5, 0.5), 7, d); this.eyeX = damp(this.eyeX, clamp((ty - this.lookY) * 1.4 + ty * 0.35, -1, 1), 12, d); this.eyeY = damp(this.eyeY, clamp(-tp, -1, 1) * 0.6, 12, d);
  }
  evaluate(dt) {
    const c = this.c, P = this.pose, a = this.clock(dt); c.speed = this.v; const w = (this.locoW = damp(this.locoW, a.loco ? 0 : clamp((this.v - 0.05) / 0.5), 11, dt || 1)), t = a === ANIMS.idle ? this.t : Math.min(this.animT, a.len); this.ph += dt * (4.2 + this.v * 2.35) * c.gait.rate / Math.sqrt(this.scale) * (this.v > 0.05 ? 1 : 0.4);
    P.rest(c); P.sniff = P.pucker = P.wink = 0; a.f(t, P, c); if (a.seat && this.v < 0.1) seated(P, c, t);
    if (w > 0.01) { const Q = this.over; Q.rest(c); locomote(Q, c, this.ph, this.v); const arms = a.up && a !== ANIMS.idle && !this.habit, A = P.a, B = Q.a; for (let i = 0; i < POSE; i++) if (!(arms && ((i >= idx.R && i < idx.FR) || (i >= idx.HD && i < idx.HD + 3)))) A[i] = lerp(A[i], B[i], w); }
    if (this.fade < 1) { this.fade = Math.min(1, this.fade + dt / 0.24); const k = this.fade * this.fade * (3 - 2 * this.fade), A = P.a; for (let i = 0; i < POSE; i++) A[i] = lerp(this.from[i], A[i], k); }
    this.gaze(dt); this.cur.set(P.a); const was = this.bob ?? 0; this.bob = (P.a[1] * c.H + P.a[idx.SQ] * 0.5) * this.scale; this.bobV = dt > 0 ? clamp((this.bob - was) / dt, -4, 4) : 0;
    const X = (this._x ??= { ears: {} }), e = this.sp.ears; X.lookY = this.lookY; X.lookP = this.lookP; X.ears.R = e ? e[0] : FLAT; X.ears.L = e ? e[1] : FLAT; X.jig = this.jig; X.tjig = this.tjig; const S = this.solver; S.apply(this.cur, X);
    const q = this.cur[idx.SQ], s = this.scale; this.rig.scale.set(s * (1 - q * 0.55), s * (1 + q), s * (1 - q * 0.55)); this.hand.position.copy(S.handPos.R); this.hand.quaternion.copy(S.q.R); this.handL.position.copy(S.handPos.L); this.handL.quaternion.copy(S.q.L); this.mid.position.copy(S.handPos.R).add(S.handPos.L).multiplyScalar(0.5); this.mid.quaternion.copy(S.chestQ);
    this.pMouth = P.mouth; this.pClose = P.close; this.pSniff = P.sniff; this.pPucker = P.pucker; this.pWink = P.wink; this.autoFace = a.face; this.crown(dt);
  }
  crown(dt) { const h = this.bones.head; if (this._drawn) { _v.set(0, this.sp.crown ?? 0.42, 0).applyMatrix4(h.matrixWorld); _v.y += 0.06; const T = this.top, d = dt || 1; if (isNaN(T.x) || _v.distanceTo(T) > 1.5) T.copy(_v); else { T.x = damp(T.x, _v.x, 14, d); T.z = damp(T.z, _v.z, 14, d); T.y = damp(T.y, _v.y, 7, d); } } this._drawn = true; }
  /** Blinks, expressions, mouth. */
  emote(dt) {
    const m = this.faceMat.uniforms, f = this.f, sp = this.sp; if (this.expr !== 'neutral' && this.exprT < 1e8 && (this.exprT -= dt) < 0) this.expr = 'neutral';
    const e = EXPR[this.expr !== 'neutral' ? this.expr : this.autoFace] || EXPR.neutral, k = (n, v, s = 14) => (f[n] = damp(f[n] ?? v, v, s, dt));
    this.blinkT -= dt; if (this.blinkT < 0) { this.blink = 1; this.blinkT = this.r() < 0.18 ? 0.22 : 2.2 + this.r() * 3.6; } this.blink = Math.max(0, this.blink - dt * 6.5); const close = Math.min(1, Math.max(k('close', Math.max(e.close || 0, this.pClose || 0), 18), Math.sin(this.blink * Math.PI))); this.talkW = damp(this.talkW, this.talking ? 1 : 0, 12, dt); const tm = this.talkW * (0.25 + 0.55 * Math.abs(Math.sin(this.t * 11.3) * Math.sin(this.t * 7.1 + 1)));
    m.uNow.value.set(Math.max(close, k('wink', Math.max(e.wink || 0, this.pWink || 0))), close, k('joy', e.joy || 0), k('pupil', e.pupil ?? 1)); m.uLookE.value.set(clamp(this.eyeX + k('lx', e.lookX || 0), -1, 1), clamp(this.eyeY + k('ly', e.lookY || 0), -1, 1), 0, k('tears', e.tears || 0)); m.uHeart.value.x = k('heart', e.heart || 0); m.uLid.value.x = clamp(this.E.lid + k('lid', e.lid || 0));
    const pm = Math.max(0, this.pMouth || 0), pu = this.pPucker || 0, open = Math.max(k('open', e.open || 0), tm, pm); m.uMouth.value.set(k('smile', e.smile ?? sp.smile ?? 0.8) * (1 - pu * 0.7), Math.max(k('one', e.one || 0), clamp((pm - 0.4) * 2)), open * (pm > 0.5 ? 1.35 : 1), (sp.mouth?.w ?? 0.55) * k('w', e.w || 1) * (1 - 0.5 * pu));
    const B = sp.brow, sn = this.pSniff || 0; m.uBrow.value.set(k('brow', e.brow || 0) + sn * 0.2, k('angle', e.angle || 0), B ? k('browOn', Math.max(e.browOn || 0, (B.on ?? 0) * (e.close ? 0.5 : 1))) : 0, B?.thick ?? 0.15); this.furMat.uniforms.uBlushOn.value = this.blushOn * k('blush', 1 + (e.blush || 0)); const s = this.bones.snout; if (s && sp.up) s.position.y = sp.J.snout[1] - sp.J.head[1] + sn * 0.006;
  }
  /** Layers, weather and light touches for the coat. */
  coatFrame(dt, o) {
    const G = this.G, u = this.furMat.uniforms, q = G.quality.now, sp = this.sp, d = this.camDist; let N = o.layers ?? (sp.noFur ? 0 : { hero: q.fur, npc: this.allowed === false ? 0 : q.furNpc, farm: q.furFarm }[this.group] ?? 0);
    if (o.layers === undefined && N) { if (d > 20) N = 0; else if (d > 8) N = Math.max(3, Math.round(N * (1 - (d - 8) / 14))); } if (N !== this._layersFor) { this._layersFor = N; this.fur.geometry.instanceCount = N + 1; u.uLayers.value = N; }
    const ppm = (o.viewH || G.renderer.domElement.height) / (2 * Math.max(0.4, d) * Math.tan((o.fov || G.camera.fov) * Math.PI / 360)); u.uLod.value = clamp(Math.log2(256 * u.uScale.value / (ppm * this.scale)) - 0.75, 0, 4.2);
    const out = o.outdoors ?? G.world?.loc === 'out', w = G.time?.weather, swim = this.anim === 'swim', tw = swim ? 1 : out && (w === 'rain' || w === 'storm') ? 0.9 * clamp(U.uWet.value * 1.5) : 0, ts = out && w === 'snow' ? 0.9 * clamp(U.uSnow.value + 0.4) : 0; this.wetB = tw > this.wetB ? damp(this.wetB, tw, swim ? 3 : 0.12, dt) : Math.max(tw, this.wetB - dt * 0.02); this.snowB = damp(this.snowB, ts, ts > this.snowB ? 0.08 : 0.5, dt);
    u.uWetB.value = this.wetB; u.uSnowB.value = this.snowB; const cu = this.cloth.material.uniforms; cu.uWetB.value = this.wetB; cu.uSnowB.value = this.snowB; u.uPuff.value = this.puff = damp(this.puff ?? 1, this.fluffy ? 1.28 : 1, 3, dt || 1);
    const wind = out ? U.uWind.value : 0, L = this.lagS; u.uDroop.value.set(0, -this.droop, 0); u.uLag.value.set(L.x, L.y, L.z); u.uSpin.value.set(0, clamp(this.spin * 0.10, -0.7, 0.7), 0); u.uWindV.value.set(0.42 * wind, 0, 0.22 * wind); u.uRoot.value.copy(this.root.position);
    if (this._press) for (let i = 0; i < 2; i++) { this._press[i] -= dt; const p = u.uPress.value[i]; if (this._press[i] < 0.5) p.w = Math.max(0, Math.min(p.w, this._press[i] * 2)); }
  }
}
