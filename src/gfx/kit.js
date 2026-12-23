// Shared modelling kit: soft, rounded, vertex-painted shapes merged into few meshes, plus the shared materials.
// Everything solid in the world should use MAT.paint so snow, rain and light treat it the same way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { hash01 } from '../core/util.js';

/** Uniforms shared by every material. The sky module drives them. */
export const U = {
  uTime: { value: 0 }, uWind: { value: 0.35 },   // wind 0..1
  uNight: { value: 0 },                          // 0 day … 1 night, windows glow with this
  uSnow: { value: 0 }, uWet: { value: 0 },       // 0..1 snow lying, wetness
  uSeason: { value: 0 },                         // 0..3
  uBear: { value: new THREE.Vector4(0, 0, 0, 1) }, // player x,y,z and push radius, for grass that parts
};
const common = 'uniform float uTime,uWind,uNight,uSnow,uWet,uSeason; uniform vec4 uBear;\n';
/** Adds the shared uniforms and optional shader parts to any built-in material. */
export function patch(mat, { vert = '', vertHead = '', frag = '', fragHead = '', key = '', snow = true, uniforms = {} } = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, uniforms);
    s.vertexShader = common + 'varying vec3 vWN; varying vec3 vWP;\n' + vertHead + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp = vec4(transformed,1.); vec3 wn = objectNormal;
        #ifdef USE_INSTANCING
          wp = instanceMatrix*wp; wn = mat3(instanceMatrix)*wn;
        #endif
        vWP = (modelMatrix*wp).xyz; vWN = normalize(mat3(modelMatrix)*wn); }`);
    s.fragmentShader = common + 'varying vec3 vWN; varying vec3 vWP;\n' + fragHead + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${snow ? 'float sn = uSnow*smoothstep(.45,.8,normalize(vWN).y); diffuseColor.rgb = mix(diffuseColor.rgb*(1.-.22*uWet), vec3(.95,.97,1.), sn);' : ''}\n` + frag);
  };
  mat.customProgramCacheKey = () => key + (snow ? 's' : 'n');
  return mat;
}
export const MAT = {
  /** Vertex-coloured, matt, takes snow. The default for everything. */
  paint: patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'paint' }),
  /** Same, both sides (leaves, cloth). */
  paint2: patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { key: 'paint2' }),
  /** Same without snow (indoor furniture, food, characters' props). */
  indoor: patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: 'indoor', snow: false }),
  /** A little shine: jam, glaze, wet clay, metal. */
  gloss: patch(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x554a40 }), { key: 'gloss', snow: false }),
  /** Plants: vertices sway by their height above the mesh origin, and lean away from the bear. */
  sway: patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), {
    key: 'sway', vert: `{ vec4 o = vec4(0.,0.,0.,1.);
      #ifdef USE_INSTANCING
        o = instanceMatrix*o;
      #endif
      o = modelMatrix*o; float h = max(position.y,0.); float k = h*h*.22+h*.05;
      float g = sin(uTime*1.7+o.x*.35+o.z*.5)+.5*sin(uTime*3.1+o.x*.9);
      transformed.x += g*k*(.12+.5*uWind); transformed.z += .6*g*k*(.1+.35*uWind);
      vec2 d = o.xz-uBear.xz; float q = 1.-smoothstep(.0,uBear.w,length(d)); transformed.xz += normalize(d+vec2(.001))*q*min(h,.6)*.7; transformed.y -= q*h*.25; }`,
  }),
  /** Windows and lanterns: vertex colour by day, warm glow at night. */
  glow: patch(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 1 }), { key: 'glow', snow: false }),
  glass: patch(new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: 0.32, shininess: 120, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false }), { key: 'glass', snow: false }),
};
{ const old = MAT.glow.onBeforeCompile; MAT.glow.onBeforeCompile = (s) => { old(s); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = mix(vec3(0.), vec3(1.,.72,.36)*1.25, uNight);'); }; }

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _c = new THREE.Color(), _c2 = new THREE.Color();
const cache = new Map(); const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
/** Paint a geometry with one colour. top: colour blended in towards the top. shade: darkening at the bottom 0..1. noise: brightness jitter. */
export function paint(geo, color, { top, shade = 0.16, noise = 0.03 } = {}) {
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox, p = geo.attributes.position, a = new Float32Array(p.count * 3), H = max.y - min.y || 1;
  _c.set(color); if (top) _c2.set(top);
  for (let i = 0; i < p.count; i++) {
    const t = (p.getY(i) - min.y) / H; let r = _c.r, g = _c.g, b = _c.b;
    if (top) { r += (_c2.r - r) * t; g += (_c2.g - g) * t; b += (_c2.b - b) * t; }
    const k = 1 - shade * (1 - t) * (1 - t) + (noise ? (hash01(Math.round(p.getX(i) * 50), Math.round(p.getY(i) * 50), Math.round(p.getZ(i) * 50)) - 0.5) * 2 * noise : 0);
    a[i * 3] = r * k; a[i * 3 + 1] = g * k; a[i * 3 + 2] = b * k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); return geo;
}
/** Merge painted geometries into one. */
export function merge(list) {
  const out = list.filter(Boolean).map((g) => { if (!g.index) { g = g.clone(); g.setIndex([...Array(g.attributes.position.count).keys()]); } for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(n)) { g = g.clone(); g.deleteAttribute(n); } if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.color) paint(g, '#ffffff'); return g; });
  return mergeGeometries(out, false);
}
/**
 * Builder. All sizes in metres. Options for every shape: x,y,z (position of the shape's BASE centre), rx,ry,rz, color, top, shade, noise, s (scale or [x,y,z]).
 *   const k = new Kit(); k.box(1, .5, .6, { y: .4, color: '#a86' }); k.cyl(.1, .12, .4, { x: .3, color: '#642' });
 *   group.add(k.mesh());                    // one Mesh with MAT.paint, casts and receives shadows
 */
export class Kit {
  constructor() { this.parts = []; this.stack = [new THREE.Matrix4()]; }
  /** Everything built inside fn is placed relative to this transform. */
  at(o, fn) { const m = this.stack[this.stack.length - 1].clone().multiply(this._mat(o)); this.stack.push(m); fn(this); this.stack.pop(); return this; }
  _mat({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }) { const sc = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s); return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')).clone(), sc); }
  add(geo, o = {}) { const g = geo.clone(); if (!o.keep) paint(g, o.color || '#ffffff', o); g.applyMatrix4(_m.copy(this.stack[this.stack.length - 1]).multiply(this._mat(o))); this.parts.push(g); return this; }
  /** Rounded box, standing on its base. round: corner radius. */
  box(w, h, d, o = {}) { const r = Math.min(o.round ?? 0.04, w / 2.01, h / 2.01, d / 2.01); const g = memo(`b${w},${h},${d},${r}`, () => { const q = r > 0.004 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d); return q.translate(0, h / 2, 0); }); return this.add(g, o); }
  /** Cylinder or cone frustum: top radius, bottom radius, height. */
  cyl(rt, rb, h, o = {}) { const n = o.seg ?? 12; return this.add(memo(`c${rt},${rb},${h},${n},${!!o.open}`, () => new THREE.CylinderGeometry(rt, rb, h, n, 1, !!o.open).translate(0, h / 2, 0)), o); }
  cone(r, h, o = {}) { return this.cyl(0.001, r, h, o); }
  /** Sphere sitting on its base; use s:[x,y,z] to squash. center:true to place by its middle. */
  ball(r, o = {}) { const n = o.seg ?? 12; return this.add(memo(`s${r},${n},${!!o.center}`, () => new THREE.SphereGeometry(r, n, n < 5 ? 2 : n < 7 ? 3 : Math.max(4, Math.round(n * 0.7))).translate(0, o.center ? 0 : r, 0)), o); }
  /** Lumpy blob for bushes, rocks, snow. bump 0..1 */
  blob(r, o = {}) { const { bump = 0.18, detail = 2, seed = 1 } = o; return this.add(memo(`o${r},${bump},${detail},${seed}`, () => { const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone().normalize(), k = 1 + bump * (Math.sin(n.x * 4 + seed) * Math.cos(n.y * 3.7 + seed * 2) + 0.6 * Math.sin(n.z * 6 + seed * 3)) * 0.6; v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); } const q = weld(g); q.translate(0, r * 0.82, 0); return q; }), o); }
  /** Spin an outline [[radius, height], …] round the y axis: pots, bowls, bells. */
  lathe(pts, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), o.seg ?? 16), o); }
  /** Tube through points [[x,y,z], …] */
  tube(pts, r, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed), o.seg ?? pts.length * 4, r, o.rad ?? 7, !!o.closed), o); }
  /** Flat outline [[x,y], …] pushed out by depth. Good for signs, hearts, gables. */
  slab(pts, depth, o = {}) { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: o.bevel !== 0, bevelSize: o.bevel ?? 0.02, bevelThickness: o.bevel ?? 0.02, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return this.add(g, o); }
  torus(R, r, o = {}) { return this.add(new THREE.TorusGeometry(R, r, o.rad ?? 7, o.seg ?? 18, o.arc ?? Math.PI * 2), o); }
  geo() { return merge(this.parts); }
  mesh(mat = MAT.paint, { cast = true, receive = true } = {}) { const m = new THREE.Mesh(this.parts.length ? this.geo() : new THREE.BufferGeometry(), mat); m.castShadow = cast; m.receiveShadow = receive; return m; }
}
/** Join vertices at the same place and give smooth normals. */
export function weld(g) {
  const p = g.attributes.position, map = new Map(), idx = [], pos = [];
  for (let i = 0; i < p.count; i++) { const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`; if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(p.getX(i), p.getY(i), p.getZ(i)); } idx.push(map.get(k)); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(g.index ? Array.from(g.index.array, (i) => idx[i]) : idx); q.computeVertexNormals(); return q;
}
/** Many copies in one draw call. places: [{x,y,z,ry,s}] */
export function scatter(geo, mat, places, { cast = true, receive = true } = {}) {
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, places.length)); m.count = places.length; m.castShadow = cast; m.receiveShadow = receive;
  places.forEach((p, i) => setPlace(m, i, p)); m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); return m;
}
export function setPlace(mesh, i, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }) { const sc = Array.isArray(s) ? s : [s, s, s]; mesh.setMatrixAt(i, _m.compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), new THREE.Vector3(...sc))); }
export function dispose(obj) { obj.traverse((o) => { if (o.geometry && !o.userData.shared) o.geometry.dispose(); }); obj.removeFromParent(); }
/** Season colours from the design. Index with G.time.season. */
export const SEASON_COL = [
  { ground: '#A8D672', feature: '#F7B7C8', sky: '#BFE6F5', accent: '#FFD65C' }, { ground: '#5FB548', feature: '#FF8A5C', sky: '#7CCBF2', accent: '#FFC933' },
  { ground: '#D98A3D', feature: '#B5482F', sky: '#F2D9A6', accent: '#7A9E4B' }, { ground: '#EEF5FB', feature: '#9DB8D9', sky: '#4B5D8C', accent: '#FFB65C' },
];
export const WOODC = { light: '#d9ab74', mid: '#b98350', dark: '#8a5c3a', deep: '#6b4530' };
export const STONEC = { light: '#cfc6ba', mid: '#aca296', dark: '#867c74' };
