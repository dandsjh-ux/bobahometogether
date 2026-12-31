// Hand-made corners: the gate and clearing of Whispering Wood, stepping stones, fallen logs, and Shell Cove's rope and driftwood.
import * as THREE from 'three';
import { Kit, MAT, WOODC, STONEC, U } from '../../gfx/kit.js';
import { WOOD_CLEARING } from '../layout.js';
import { height } from '../ground.js';
import { rng } from '../../core/util.js';
import { L, GLSL } from './shared.js';

const MOSS = '#7fae55';
/** Stones across the brook in the south of the wood. */
export const STONES = { z: 46, x: [-55.3, -56.35, -57.4, -58.45] };
/** A painted board with words. */
function board(text, w, h) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = '#f7e6c4'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#c79a63'; g.lineWidth = 7; g.setLineDash([22, 15]); g.strokeRect(17, 17, c.width - 34, c.height - 34); g.fillStyle = '#5a3b2e'; g.textAlign = 'center'; g.textBaseline = 'middle'; const L2 = text.split('\n'), px = Math.min(66, c.height / (L2.length + 0.9)); g.font = `700 ${px}px "Baloo 2", sans-serif`; L2.forEach((s, i) => g.fillText(s, c.width / 2, c.height / 2 + (i - (L2.length - 1) / 2) * px * 1.1 + 4, c.width - 60));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t }));
}
export class Places {
  constructor(G) { this.G = G; this.group = new THREE.Group(); this.group.name = 'places'; this._gate(); this._wood(); this._rope(); this._cove(); this.sync(true); }
  _gate() {
    const g = (this.gate = new THREE.Group()); g.position.set(-2.2, 0, 32); const k = new Kit(); // leaves open towards the wood
    for (const z of [-1.9, 1.9]) { k.cyl(0.2, 0.25, 1.75, { z, color: WOODC.dark, top: '#a87a52', seg: 9 }); k.blob(0.27, { z, y: 1.58, s: [1, 0.6, 1], color: MOSS, top: '#a9cf6d', detail: 1 }); k.blob(0.2, { z: z * 1.05, y: -0.03, x: 0.18, color: MOSS, detail: 1 }); }
    k.tube([[0, 1.7, -1.9], [0, 2.3, -1.1], [0, 2.5, 0], [0, 2.3, 1.1], [0, 1.7, 1.9]], 0.085, { color: WOODC.dark, top: '#a87a52', rad: 7, seg: 18 }); const r = rng(8); for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9 * Math.PI; k.blob(0.13 + r() * 0.07, { x: (r() - 0.5) * 0.1, y: 1.62 + Math.sin(t) * 0.82, z: -Math.cos(t) * 1.8, s: [1, 0.7, 1.2], color: '#6fa14c', top: '#a9cf6d', detail: 1, seed: i + 1 }); }
    // low mossy fence out to the hedges on both sides
    for (const s of [-1, 1]) { for (const q of [2.9, 3.9, 4.9]) k.cyl(0.075, 0.09, 0.95, { z: s * q, color: WOODC.dark, seg: 7 }); for (const y of [0.38, 0.72]) k.tube([[0, y, s * 1.95], [0, y - 0.03, s * 3.4], [0, y + 0.02, s * 5.2]], 0.05, { color: WOODC.mid, rad: 6, seg: 5 }); }
    g.add(k.mesh()); this.leaves = [-1, 1].map((s) => { const q = new Kit(); q.at({ z: -s * 0 }, () => { for (let i = 0; i < 5; i++) q.box(0.07, 1.02 + 0.16 * Math.sin((i + 0.5) / 5 * 1.57), 0.27, { y: 0.1, z: s * (0.18 + i * 0.32) * -1, color: i % 2 ? WOODC.mid : WOODC.light, noise: 0.05 }); for (const y of [0.32, 0.86]) q.box(0.05, 0.11, 1.62, { x: 0.05, y, z: -s * 0.84, color: WOODC.dark }); q.blob(0.13, { y: 1.02, z: -s * 0.5, s: [0.8, 0.5, 1.6], color: MOSS, detail: 1 }); }); const m = q.mesh(); m.position.z = s * 1.72; g.add(m); return m; });
    const sg = (this.gateSign = new THREE.Group()), b = board('Shh…\nthe wood is sleeping', 1.3, 0.66), kb = new Kit(); kb.box(1.42, 0.78, 0.05, { color: WOODC.dark }); const bk = kb.mesh(); b.position.set(0, 0.39, 0.032); sg.add(bk, b); sg.position.set(0.16, 0.62, 0); sg.rotation.y = Math.PI / 2; g.add(sg); this.group.add(g);
    this.G.world.addSpot({ id: 'land:woodgate', x: -1.7, z: 32, r: 2, h: 1.2, icon: 'question', label: 'Read the sign', when: () => !this.woodOpen, act: () => this.G.ui.narrate('Shhh. The wood is still fast asleep. It will wake up on the third morning of spring.', { title: 'A mossy gate', art: 'mushroom' }) });
  }
  _rope() {
    const g = (this.rope = new THREE.Group()); g.position.set(133, height(133, 66), 66); const k = new Kit(); for (const x of [-4.8, -2.4, 2.4, 4.8]) { k.cyl(0.11, 0.13, 1.1, { x, color: '#c9a678', top: '#e8cda2', seg: 8 }); k.torus(0.13, 0.035, { x, y: 0.92, rx: 1.57, color: '#f3e6c8', seg: 10, rad: 5 }); } g.add(k.mesh());
    const r = new Kit(), sag = (a, b) => [0, 0.25, 0.5, 0.75, 1].map((t) => [a + (b - a) * t, 0.92 - Math.sin(t * Math.PI) * 0.22, 0]); r.tube(sag(-4.8, -2.4), 0.035, { color: '#f3e6c8' }); r.tube(sag(2.4, 4.8), 0.035, { color: '#f3e6c8' }); g.add(r.mesh()); const m = new Kit(); m.tube(sag(-2.4, 2.4), 0.035, { color: '#f3e6c8', seg: 14 }); this.ropeMid = new THREE.Group(); this.ropeMid.add(m.mesh()); const b = board('Shell Cove\nopens in summer', 1.35, 0.66), kb = new Kit(); kb.box(1.47, 0.78, 0.05, { y: 0.18, z: 0, color: '#8fb8c4' }); b.position.set(0, 0.57, -0.033); b.rotation.y = Math.PI; this.ropeMid.add(kb.mesh(), b); g.add(this.ropeMid); this.group.add(g);
    this.G.world.addSpot({ id: 'land:coverope', x: 133, z: 65.4, r: 1.9, h: 0.9, icon: 'question', label: 'Read the sign', when: () => !this.coveOpen, act: () => this.G.ui.narrate('The path to Shell Cove is having a rest. It will open on the very first day of summer.', { title: 'A rope across the path', art: 'shell' }) });
  }
  _wood() {
    const W = this.G.world, k = new Kit(), glow = new Kit(), r = rng('clearing'), c = WOOD_CLEARING, solid = [];
    const cap = (x, z, h, R, col, top) => { k.cyl(R * 0.24, R * 0.34, h, { x, z, color: '#ead9bf', top: '#fff4e2', seg: 10 }); k.lathe([[0.001, 0.02], [R * 0.9, 0], [R, R * 0.07], [R * 0.97, R * 0.24], [R * 0.78, R * 0.5], [R * 0.44, R * 0.68], [0.001, R * 0.74]], { x, z, y: h - 0.05, color: col, top, seg: 20 }); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.22 + 0.075 * i, s = R * (0.13 - 0.007 * i); glow.ball(s, { center: true, x: x + Math.cos(a) * q * R, z: z + Math.sin(a) * q * R, y: h - 0.05 + R * 0.74 * Math.sqrt(Math.max(0, 1 - q * q * 0.92)), s: [1, 0.35, 1], color: '#fff3dc', seg: 8 }); } solid.push({ x, z, r: R * 0.4 + 0.1 }); };
    for (const [a, d, h, R, col, top] of [[0.35, 5.5, 1.35, 1.05, '#c94f42', '#e8776a'], [0.72, 6.1, 0.72, 0.6, '#d9714e', '#f0a07c'], [2.0, 5.7, 1.7, 1.2, '#8f6cb4', '#b99ad6'], [2.45, 5.9, 0.8, 0.62, '#a985c9', '#cdb4e4'], [3.75, 5.7, 1.1, 0.9, '#d9973f', '#f2c676'], [5.0, 5.6, 1.5, 1.1, '#c94f42', '#ee8d7f'], [5.4, 5.9, 0.65, 0.5, '#d9973f', '#f2c676']]) cap(c.x + Math.cos(a) * d, c.z + Math.sin(a) * d, h, R, col, top);
    for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + 0.4; const x = c.x + Math.cos(a) * 2.3, z = c.z + Math.sin(a) * 2.3; k.cyl(0.27, 0.31, 0.34, { x, z, color: WOODC.dark, seg: 10 }); k.cyl(0.265, 0.265, 0.02, { x, z, y: 0.335, color: '#e3bf8d', seg: 10, shade: 0 }); solid.push({ x, z, r: 0.28 }); }
    // fallen logs with moss and shelf mushrooms
    for (const [x, z, a, len] of [[-20, 25.5, 0.5, 3.4], [-19.5, 47, -0.7, 3], [-38.5, 45.5, 1.1, 3.2], [-43, 21, 0.2, 2.8], [-64, 24, 1.3, 3], [-61.5, 45, -0.3, 2.6]]) { k.at({ x, z, ry: a, y: height(x, z) }, () => { k.cyl(0.3, 0.34, len, { x: -len / 2, y: 0.3, rz: -1.5708, color: WOODC.deep, top: WOODC.dark, seg: 10 }); k.cyl(0.27, 0.27, 0.02, { x: len / 2, y: 0.3, rz: -1.5708, color: '#dcb685', seg: 10, shade: 0 }); for (let i = 0; i < 4; i++) k.blob(0.26, { x: (i - 1.5) * len * 0.23, y: 0.4, z: (r() - 0.5) * 0.12, s: [1.5, 0.45, 1], color: MOSS, top: '#a9cf6d', detail: 1, seed: i + 1 }); for (let i = 0; i < 3; i++) k.ball(0.13, { center: true, x: (i - 1) * 0.42, y: 0.34, z: 0.33, s: [1, 0.35, 0.8], color: '#e8a563', top: '#ffd9a0', seg: 8 }); }); for (let i = 0; i < 4; i++) { const t = (i / 3 - 0.5) * (len - 0.4); solid.push({ x: x + Math.cos(a) * t, z: z - Math.sin(a) * t, r: 0.42 }); } }
    // stones where the brook tumbles, and a dry way over
    const tb = new Kit(); for (const z of [6.5, 25.6, 41.5, 55]) for (let i = 0; i < 5; i++) { const x0 = [-54.5, -56.8, -55.5, -54.5][[6.5, 25.6, 41.5, 55].indexOf(z)]; tb.blob(0.24 + r() * 0.14, { x: x0 + (i - 2) * 0.66, z: z + (r() - 0.5) * 0.35, y: -0.62, color: STONEC.dark, top: STONEC.light, detail: 1, seed: i + 2 }); } this.tumble = tb.mesh(); this.group.add(this.tumble); // under the ice in winter
    for (const x of STONES.x) k.cyl(0.42, 0.5, 0.86, { x, z: STONES.z + (r() - 0.5) * 0.14, y: -0.84, color: STONEC.dark, top: STONEC.light, seg: 9 }); W.open((STONES.x[0] + STONES.x[3]) / 2, STONES.z, 5.6, 1.5); W.addFloor((x, z) => (Math.abs(z - STONES.z) < 0.75 && x > -59 && x < -54.7 ? 0.02 : null));
    this.group.add(k.mesh(), glow.mesh(MAT.glow, { cast: false })); W.grid.block('land:wood', solid);
    // light that finds its way down
    const pos = [], uv = [], ix = []; for (const [x, z, w, a] of [[0.5, -1, 1.5, 0.2], [-2.2, 1.2, 1.1, 0.5], [2.6, 1.8, 0.9, -0.1], [-0.6, 3.1, 1.2, 0.35]]) for (const t of [0, 1.05, 2.1]) { const b = pos.length / 3, ca = Math.cos(a + t), sa = Math.sin(a + t); for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const W2 = w * (y ? 0.45 : 1) * 0.5; pos.push(c.x + x + ca * s * W2 + y * 2.2, y * 7.5, c.z + z + sa * s * W2 + y * 1.4); uv.push(s * 0.5 + 0.5, y); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); this.shafts = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...L, uTime: U.uTime }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `${GLSL.uni} uniform float uTime; varying vec2 vU; void main(){ float e=smoothstep(0.,.5,vU.x)*smoothstep(1.,.5,vU.x)*smoothstep(0.,.25,vU.y)*smoothstep(1.,.45,vU.y); float m=.7+.3*sin(uTime*.4+vU.x*5.); vec3 c=mix(vec3(.45,.6,1.),vec3(1.,.93,.66),uDay); gl_FragColor=vec4(c,e*m*.20*(1.-uCloud*.6)*(.4+.6*uDay));
      #include <colorspace_fragment>
    }` })); this.shafts.renderOrder = 7; this.shafts.name = 'shafts'; this.group.add(this.shafts);
  }
  _cove() {
    const k = new Kit(), solid = []; for (const [x, z, a, l] of [[121, 87.5, 0.4, 2.8], [158.5, 90, -0.5, 3.2], [104, 82, 1, 2.2]]) { k.at({ x, z, ry: a, y: height(x, z) }, () => { k.tube([[-l / 2, 0.16, 0], [-l * 0.2, 0.24, 0.08], [l * 0.2, 0.2, -0.05], [l / 2, 0.32, 0.05]], 0.15, { color: '#c3ad93', top: '#e8d9c3', rad: 7, seg: 9 }); k.tube([[l * 0.12, 0.2, 0], [l * 0.28, 0.5, 0.22], [l * 0.34, 0.74, 0.2]], 0.06, { color: '#c3ad93', top: '#e8d9c3' }); k.tube([[-l * 0.25, 0.22, 0], [-l * 0.33, 0.42, -0.28]], 0.05, { color: '#c3ad93' }); }); for (const t of [-0.35, 0, 0.35]) solid.push({ x: x + Math.cos(a) * l * t, z: z - Math.sin(a) * l * t, r: 0.36 }); }
    this.group.add(k.mesh()); this.G.world.grid.block('land:cove', solid);
  }
  /** Open what should be open today. */
  sync(now) {
    this.tumble.position.y = this.G.time.season === 3 ? -0.34 : 0;
    const G = this.G, g = G.world.grid, w = !!G.open('wood'), c = !!G.open('cove');
    if (w !== this.woodOpen) { this.woodOpen = w; const set = (t) => this.leaves.forEach((m, i) => (m.rotation.y = (i ? -1 : 1) * 1.45 * t)); this.gateSign.visible = !w; if (now) set(w ? 1 : 0); else G.sched.tween(1.6, (t) => set(w ? t : 1 - t)); }
    if (c !== this.coveOpen) { this.coveOpen = c; this.ropeMid.visible = !c; }
    g.block('land:woodgate', w ? [{ x: -2.2, z: 28.6, w: 0.5, d: 3.4 }, { x: -2.2, z: 35.4, w: 0.5, d: 3.4 }] : { x: -2.2, z: 32, w: 0.5, d: 10.5 }); g.block('land:coverope', c ? [{ x: 129.4, z: 66, w: 2.6, d: 0.5 }, { x: 136.6, z: 66, w: 2.6, d: 0.5 }] : { x: 133, z: 66, w: 10.5, d: 0.5 });
  }
}
