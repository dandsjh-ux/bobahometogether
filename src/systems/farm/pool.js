// Draws thousands of small things in a handful of draw calls. One InstancedMesh for each type of thing, holding only the copies
// that stand on plots the camera can see. Copies can wobble and pop without rebuilding anything.
import * as THREE from 'three';
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _box = new THREE.Box3(), _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _c = new THREE.Color();
// Eight-metre patches: 64 of them, and one more for anything outside the homestead.
const PATCH = 8, SIDE = 8, OUT = SIDE * SIDE, FAR = 40;
const plotOf = (x, z) => (x < 0 || z < 0 || x >= 64 || z >= 64 ? OUT : Math.floor(z / PATCH) * SIDE + Math.floor(x / PATCH));
export class Pool {
  constructor(G, group) { this.G = G; this.group = group; this.types = new Map(); this.items = new Map(); this.vis = new Uint8Array(OUT + 1).fill(1); this.defs = {}; }
  /** make: () => ({geo, far?, mat, cast, receive, tint}); far is a lighter shape for patches a long way off, called the first time the type is used. */
  def(type, make) { this.defs[type] = make; }
  has(id) { return this.items.has(id); }
  _type(name) {
    let t = this.types.get(name); if (t) return t; const d = this.defs[name](); t = { name, ...d, items: new Set(), mesh: null, fmesh: null, cap: 0, dirty: true }; this.types.set(name, t); return t;
  }
  _mat(o, out) { const s = o.s ?? 1; _s.set(s * (o.sx ?? 1), s * (o.sy ?? 1), s * (o.sz ?? o.sx ?? 1)); return out.compose(_p.set(o.x, o.y ?? 0, o.z), _q.setFromEuler(_e.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), _s); }
  /** Place or replace a copy. o: {x,y,z,ry,s,sx,sy,tint:'#hex'} */
  put(id, type, o) {
    const was = this.items.get(id); if (was && was.type.name !== type) this.drop(id); const t = this._type(type); let it = was && was.type === t ? was : { id, type: t, m: new Float32Array(16), i: -1 };
    it.o = o; it.plot = plotOf(o.x, o.z); this._mat(o, _m).toArray(it.m); if (t.tint) { _c.set(o.tint ?? '#ffffff'); it.c = [_c.r, _c.g, _c.b]; }
    this.items.set(id, it); if (!t.items.has(it)) { t.items.add(it); t.dirty = true; } else this._write(it); return it;
  }
  drop(id) { const it = this.items.get(id); if (!it) return; this.items.delete(id); it.type.items.delete(it); it.type.dirty = true; it.gone = true; }
  clear(prefix) { for (const id of [...this.items.keys()]) if (id.startsWith(prefix)) this.drop(id); }
  /** Change a copy for a moment: k holds offsets {dx,dy,dz,rx,rz,ry,s,sx,sy}. pose(id) puts it back. */
  pose(id, k) { const it = this.items.get(id); if (!it) return; const o = it.o; if (k) this._mat({ x: o.x + (k.dx || 0), y: (o.y || 0) + (k.dy || 0), z: o.z + (k.dz || 0), rx: (o.rx || 0) + (k.rx || 0), ry: (o.ry || 0) + (k.ry || 0), rz: (o.rz || 0) + (k.rz || 0), s: (o.s ?? 1) * (k.s ?? 1), sx: (o.sx ?? 1) * (k.sx ?? 1), sy: (o.sy ?? 1) * (k.sy ?? 1) }, _m); else this._mat(o, _m); _m.toArray(it.m); this._write(it); }
  tint(id, r, g, b) { const it = this.items.get(id); if (!it || !it.c) return; it.c[0] = r; it.c[1] = g; it.c[2] = b; this._write(it); }
  _write(it) { const t = it.type; if (t.dirty || it.i < 0 || !it.mesh) return; const m = it.mesh; m.instanceMatrix.array.set(it.m, it.i * 16); m.instanceMatrix.needsUpdate = true; if (t.tint) { m.instanceColor.array.set(it.c, it.i * 3); m.instanceColor.needsUpdate = true; } }
  _mesh(t, geo, old, far) {
    if (old) { old.removeFromParent(); old.dispose(); } const m = new THREE.InstancedMesh(geo, (far && t.farMat) || t.mat, t.cap); m.castShadow = far ? !!t.farCast : (t.cast ?? true); m.receiveShadow = t.receive ?? true; m.frustumCulled = false; m.name = 'farm_' + t.name; if (t.order) m.renderOrder = t.order;
    if (t.tint) m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(t.cap * 3), 3); this.group.add(m); return m;
  }
  _build(t) {
    t.dirty = false; if (!t.mesh || t.items.size > t.cap) { t.cap = Math.max(16, Math.ceil(t.items.size * 1.4)); t.mesh = this._mesh(t, t.geo, t.mesh); if (t.far) t.fmesh = this._mesh(t, t.far, t.fmesh, true); }
    let n = 0, f = 0; for (const it of t.items) { const v = this.vis[it.plot]; if (!v) { it.i = -1; continue; } const far = v === 2 && t.fmesh, m = (it.mesh = far ? t.fmesh : t.mesh), i = (it.i = far ? f++ : n++); m.instanceMatrix.array.set(it.m, i * 16); if (t.tint) m.instanceColor.array.set(it.c, i * 3); }
    for (const [m, k] of [[t.mesh, n], [t.fmesh, f]]) if (m) { m.count = k; m.visible = k > 0; if (!k) continue; m.instanceMatrix.needsUpdate = true; if (t.tint) m.instanceColor.needsUpdate = true; }
  }
  /** Which patches can the camera see, and which are near enough for the full shape? Then rebuild whatever changed. */
  update(cam) {
    _fr.setFromProjectionMatrix(_pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let ch = false; const NEAR = { high: 17, standard: 12, light: 7 }[this.G.quality.name] || 12; const cx = cam.position.x, cz = cam.position.z;
    for (let i = 0; i <= OUT; i++) { let v = 1; if (i < OUT) { const x = (i % SIDE) * PATCH, z = Math.floor(i / SIDE) * PATCH; _box.min.set(x - 2, -0.5, z - 2); _box.max.set(x + PATCH + 2, 3.4, z + PATCH + 2); const d = Math.hypot(Math.max(x - cx, 0, cx - x - PATCH), Math.max(z - cz, 0, cz - z - PATCH)), w = this.vis[i]; v = d < FAR && _fr.intersectsBox(_box) ? (d < (w === 1 ? NEAR + 1.5 : NEAR) ? 1 : 2) : 0; } if (v !== this.vis[i]) { this.vis[i] = v; ch = true; } }
    for (const t of this.types.values()) if (t.dirty || (ch && t.items.size)) this._build(t);
  }
}
