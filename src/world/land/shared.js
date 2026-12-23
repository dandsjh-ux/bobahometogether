// Things every landscape file shares: uniforms, hand-made textures, and a way to add shader parts to three's own materials.
import * as THREE from 'three';
import { U } from '../../gfx/kit.js';
import { rng, clamp, smooth } from '../../core/util.js';

const C = (h) => new THREE.Color(h);
const blank = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); blank.needsUpdate = true;
/** Landscape uniforms. sky.js drives the light ones, terrain.js the textures. */
export const L = {
  tDab: { value: blank }, tStone: { value: blank }, tMask: { value: blank }, tMask2: { value: blank }, tHigh: { value: blank },
  uSunDir: { value: new THREE.Vector3(0.4, 0.8, 0.3) }, uSunC: { value: C('#ffffff') }, uAmb: { value: C('#ffffff') }, uAmb2: { value: C('#ffffff') },
  uFogC: { value: C('#bfe6f5') }, uFogA: { value: 45 }, uFogB: { value: 150 }, uSkyT: { value: C('#7cc7ee') }, uSkyH: { value: C('#d8f0f8') },
  uRain: { value: 0 }, uFlash: { value: 0 }, uAurora: { value: 0 }, uIce: { value: 0 }, uHaze: { value: 0 }, uCloud: { value: 0.3 }, uStars: { value: 0 }, uDay: { value: 1 },
  uFocus: { value: new THREE.Vector3() }, uLine: { value: new THREE.Vector4(0, 0, 0, 0) },
  uRip: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, -99, 0)) },
};
export const MASK = { x: -80, z: -16, w: 256, d: 144 };
/** GLSL helpers used in several shaders. */
export const GLSL = {
  uni: `uniform sampler2D tDab,tStone,tMask,tMask2,tHigh; uniform vec3 uSunDir,uSunC,uAmb,uAmb2,uFogC,uSkyT,uSkyH,uFocus; uniform float uFogA,uFogB,uRain,uFlash,uAurora,uIce,uHaze,uCloud,uStars,uDay; uniform vec4 uLine;\n`,
  mask: `vec2 maskUv(vec2 p){ return (p-vec2(${MASK.x}.,${MASK.z}.))/vec2(${MASK.w}.,${MASK.d}.); }
    float sdfOf(float v){ return (v-.5)*3.2; }\n`,
  bayer: `float bayer(vec2 p){ ivec2 q=ivec2(mod(p,4.)); int i=q.x+q.y*4; float m[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); return (m[i]+.5)/16.; }\n`,
  /** Things between the camera and the bear melt away in a soft round window. uLine.xyz = bear chest, w = strength */
  peek: `float peek(vec3 p){ vec3 a=cameraPosition, d=uLine.xyz-a; float L=length(d); d/=L; float t=dot(p-a,d); float r=length(p-a-d*t); float rad=mix(2.6,1.15,clamp(t/L,0.,1.)); float k=(1.-smoothstep(rad*.62,rad,r))*(1.-smoothstep(L-1.5,L-.7,t)); float near=1.-smoothstep(1.2,3.2,distance(p,a)); return max(k*.93,near)*uLine.w; }\n`,
  light: `vec3 litBy(vec3 n){ return uAmb*(.5+.5*n.y)+uAmb2*(.5-.5*n.y)+uSunC*max(dot(n,uSunDir),0.); }
    vec3 fogged(vec3 c,float d){ return mix(c,uFogC,smoothstep(uFogA,uFogB,d)); }\n`,
};
/** Adds shader parts to a three material. Parts: vHead, vert (after begin_vertex, may change `transformed`), norm (after beginnormal_vertex), fHead, frag (after color_fragment), fragN (normal), end (before fog) */
export function inject(mat, key, { vHead = '', vert = '', norm = '', fHead = '', frag = '', fragN = '', end = '', emissive = '', uniforms = {} } = {}) {
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U, L, uniforms);
    const com = 'uniform float uTime,uWind,uNight,uSnow,uWet,uSeason; uniform vec4 uBear;\n' + GLSL.uni + GLSL.mask;
    s.vertexShader = com + 'varying vec3 vWP; varying vec3 vWN;\n' + vHead + s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + norm).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp=vec4(transformed,1.); vec3 wn=objectNormal;
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp; wn=mat3(instanceMatrix)*wn;
        #endif
        vWP=(modelMatrix*wp).xyz; vWN=normalize(mat3(modelMatrix)*wn); }`);
    s.fragmentShader = com + GLSL.bayer + GLSL.peek + 'varying vec3 vWP; varying vec3 vWN;\n' + fHead + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + frag).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + fragN)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + emissive).replace('#include <opaque_fragment>', '#include <opaque_fragment>\n' + end);
  };
  mat.customProgramCacheKey = () => 'land:' + key; return mat;
}

// ---------------------------------------------------------------- numbers that look like nature
const PERM = new Float32Array(65536); { const r = rng(4711); for (let i = 0; i < 65536; i++) PERM[i] = r(); }
const H = (x, y) => PERM[((x & 255) << 8) | (y & 255)];
/** Smooth value noise 0..1. wrap: repeat length in cells (for textures that tile). */
export function noise(x, y, wrap = 256) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), w = (n) => ((n % wrap) + wrap) % wrap; const i0 = w(i), i1 = w(i + 1), j0 = w(j), j1 = w(j + 1); return (H(i0, j0) * (1 - a) + H(i1, j0) * a) * (1 - b) + (H(i0, j1) * (1 - a) + H(i1, j1) * a) * b; }
export function fbm(x, y, oct = 4, wrap = 256) { let s = 0, k = 0.5, t = 0; for (let o = 0; o < oct; o++) { s += noise(x, y, wrap) * k; t += k; k *= 0.5; x *= 2; y *= 2; wrap *= 2; } return s / t; }

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function dataTex(bytes, w, h, { repeat = true, mips = true, aniso = 4 } = {}) { const t = new THREE.DataTexture(bytes, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.generateMipmaps = mips; t.anisotropy = aniso; t.needsUpdate = true; return t; }
export { dataTex, canvas };

/** Tiling paint texture. R: soft brush dabs, G: slow noise, B: pebbles and specks, A: little leaf shapes (value = which leaf). */
export function makeDabs(N = 512) {
  const r = rng(91), out = new Uint8Array(N * N * 4);
  const pass = (draw, bg) => { const c = canvas(N, N), g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = bg; g.fillRect(0, 0, N, N); draw(g); return g.getImageData(0, 0, N, N).data; };
  const tile = (g, x, y, R, f) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { if (x + dx < -R || x + dx > N + R || y + dy < -R || y + dy > N + R) continue; g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
  // dabs: thousands of short curved strokes, light and dark, all leaning a little the same way
  const dabs = pass((g) => { g.lineCap = 'round'; for (let i = 0; i < 5200; i++) { const x = r() * N, y = r() * N, l = 7 + r() * 15, a = -Math.PI / 2 + (r() - 0.5) * 1.5, v = r() < 0.5 ? 60 + r() * 50 : 150 + r() * 95, w = 2 + r() * 3.4, b = (r() - 0.5) * 7; tile(g, x, y, 24, () => { g.rotate(a); g.strokeStyle = `rgba(${v},${v},${v},${0.18 + r() * 0.3})`; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l / 2, b, l, 0); g.stroke(); }); } }, '#808080');
  const specks = pass((g) => { for (let i = 0; i < 420; i++) { const x = r() * N, y = r() * N, s = 1.6 + r() * r() * 7.5, a = r() * 3; const v = 110 + r() * 145; tile(g, x, y, 14, () => { g.rotate(a); g.fillStyle = `rgb(${v * 0.62},${v * 0.62},${v * 0.62})`; g.beginPath(); g.ellipse(0.8, 1.2, s, s * 0.72, 0, 0, 7); g.fill(); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, s, s * 0.72, 0, 0, 7); g.fill(); }); } }, '#000');
  const leaves = pass((g) => { for (let i = 0; i < 520; i++) { const x = r() * N, y = r() * N, s = 5 + r() * 6, a = r() * 7, v = 70 + Math.floor(r() * 185); tile(g, x, y, 16, () => { g.rotate(a); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.1, -s * 0.75, s, 0); g.quadraticCurveTo(-s * 0.1, s * 0.75, -s, 0); g.fill(); }); } }, '#000');
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = (j * N + i) * 4; out[k] = dabs[k]; out[k + 1] = 255 * clamp((fbm(i / N * 6, j / N * 6, 5, 6) - 0.5) * 1.9 + 0.5); out[k + 2] = specks[k]; out[k + 3] = leaves[k]; }
  return dataTex(out, N, N);
}
/** Tiling round cobbles. R: height (0 gap … 1 middle), G: which stone, B: painted light from the top left, A: ripples in sand. */
export function makeStones(N = 512, cells = 15) {
  const r = rng(17), P = []; for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) P.push([i + 0.5 + (r() - 0.5) * 0.62 + (j % 2 ? 0.25 : -0.25), j + 0.5 + (r() - 0.5) * 0.5, r(), 0.85 + r() * 0.3]);
  const F = new Float32Array(N * N), out = new Uint8Array(N * N * 4), W = (n) => ((n % cells) + cells) % cells;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i / N * cells, y = j / N * cells, ci = Math.floor(x), cj = Math.floor(y); let a = 9, b = 9, id = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const q = P[W(cj + dj) * cells + W(ci + di)], ox = (Math.floor((ci + di) / cells)) * cells, oy = Math.floor((cj + dj) / cells) * cells; const d = Math.hypot(x - q[0] - ox, (y - q[1] - oy) * 1.08) / q[3]; if (d < a) { b = a; a = d; id = q[2]; } else if (d < b) b = d; }
    F[j * N + i] = smooth((b - a) / 0.42); out[(j * N + i) * 4 + 1] = 40 + id * 200;
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * N + i, dx = F[j * N + ((i + 3) % N)] - F[j * N + ((i - 3 + N) % N)], dy = F[((j + 3) % N) * N + i] - F[((j - 3 + N) % N) * N + i]; out[k * 4] = F[k] * 255; out[k * 4 + 2] = 255 * clamp(0.5 + (dx + dy) * 0.42); const u = i / N, v = j / N, wv = Math.sin((v * 9 + 0.35 * Math.sin(u * 6.283 * 2) + 0.2 * Math.sin(u * 6.283 * 3 + 2)) * 6.283); out[k * 4 + 3] = 255 * clamp(0.5 + 0.5 * wv * (0.4 + 0.6 * noise(u * 8, v * 8, 8))); }
  return dataTex(out, N, N);
}
/** Leaf cards. Four pictures: round leaves, small leaves, twigs with frost, willow strands. RGB = shade, A = shape. */
export function makeLeaves(N = 512) {
  const r = rng(5), a = canvas(N, N), s = canvas(N, N), A = a.getContext('2d', { willReadFrequently: true }), S = s.getContext('2d', { willReadFrequently: true }), h = N / 2; A.fillStyle = '#000'; A.fillRect(0, 0, N, N); S.fillStyle = '#9a9a9a'; S.fillRect(0, 0, N, N);
  const both = (x, y, rot, f, v) => { for (const [g, c] of [[A, '#fff'], [S, `rgb(${v},${v},${v})`]]) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = g.strokeStyle = c; f(g); g.restore(); } };
  const leaf = (l, w) => (g) => { g.beginPath(); g.moveTo(-l * 0.5, 0); g.bezierCurveTo(-l * 0.3, -w, l * 0.25, -w, l * 0.5, 0); g.bezierCurveTo(l * 0.25, w, -l * 0.3, w, -l * 0.5, 0); g.fill(); };
  const clip = (cx, cy, f) => { for (const g of [A, S]) { g.save(); g.beginPath(); g.rect(cx, cy, h, h); g.clip(); } f(); A.restore(); S.restore(); };
  const K = N / 512;
  clip(0, 0, () => { for (let i = 0; i < 150; i++) { const q = Math.sqrt(r()) * 92 * K * (0.75 + 0.25 * Math.sin(i)), t = r() * 7, l = (30 + r() * 22) * K; both(h / 2 + Math.cos(t) * q, h / 2 + Math.sin(t) * q, t + (r() - 0.5) * 1.6, leaf(l, l * 0.42), 130 + i * 0.5 + r() * 50); } });
  clip(h, 0, () => { for (let i = 0; i < 170; i++) { const q = Math.sqrt(r()) * 98 * K, t = r() * 7, l = (16 + r() * 14) * K; both(h * 1.5 + Math.cos(t) * q, h / 2 + Math.sin(t) * q, r() * 7, leaf(l, l * 0.5), 130 + i * 0.45 + r() * 50); } });
  clip(0, h, () => { const tw = (x, y, an, len, w, d) => { const X = x + Math.cos(an) * len, Y = y + Math.sin(an) * len; both(0, 0, 0, (g) => { g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); }, 150 + d * 30); if (d < 3) { for (let i = 0; i < 3; i++) tw(x + (X - x) * (0.4 + i * 0.3), y + (Y - y) * (0.4 + i * 0.3), an + (i % 2 ? 0.7 : -0.7) * (0.7 + r() * 0.5), len * 0.6, w * 0.66, d + 1); } }; for (let i = 0; i < 7; i++) tw(h / 2, h * 1.5, i * 0.9 + r() * 0.4, 58 * K, 6.5 * K, 0); });
  clip(h, h, () => { for (let i = 0; i < 8; i++) { const x0 = h + (16 + i * 32) * K, ln = (200 + r() * 50) * K; both(0, 0, 0, (g) => { g.lineWidth = 3.4 * K; g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0 + (r() - 0.5) * 24 * K, h + ln * 0.5, x0, h + ln); g.stroke(); }, 120); for (let j = 0; j < 16; j++) { const l = (20 + r() * 9) * K * (1 - j * 0.018); both(x0 + (j % 2 ? 7 : -7) * K, h + (j / 16) * ln + 5 * K, Math.PI / 2 + (j % 2 ? -0.5 : 0.5), leaf(l, l * 0.3), 135 + r() * 100); } } });
  const x = A.getImageData(0, 0, N, N).data, y = S.getImageData(0, 0, N, N).data, out = new Uint8Array(N * N * 4); for (let i = 0; i < out.length; i += 4) { out[i] = out[i + 1] = out[i + 2] = y[i]; out[i + 3] = x[i]; }
  const t = dataTex(out, N, N, { repeat: false }); return t;
}
/** Small round things drawn on a canvas: paw, soft dot, petal, leaf, flake, ring, flutter wings. 4 x 2 pictures. */
export function makeSprites(N = 128) {
  const c = canvas(N * 4, N * 2), g = c.getContext('2d'), cell = (i, j, f) => { g.save(); g.translate(i * N + N / 2, j * N + N / 2); g.scale(N / 128, N / 128); f(); g.restore(); };
  const dot = (x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
  g.fillStyle = '#fff';
  cell(0, 0, () => { dot(0, 16, 30, 24); dot(-33, -12, 11, 14, -0.4); dot(-12, -30, 11, 15, -0.12); dot(12, -30, 11, 15, 0.12); dot(33, -12, 11, 14, 0.4); });
  cell(1, 0, () => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 60); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); });
  cell(2, 0, () => { g.beginPath(); g.moveTo(0, 46); g.bezierCurveTo(-52, 10, -38, -48, -6, -40); g.lineTo(0, -30); g.lineTo(6, -40); g.bezierCurveTo(38, -48, 52, 10, 0, 46); g.fill(); });
  cell(3, 0, () => { g.beginPath(); g.moveTo(0, -52); g.bezierCurveTo(40, -20, 36, 26, 0, 40); g.bezierCurveTo(-36, 26, -40, -20, 0, -52); g.fill(); g.lineWidth = 5; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(0, 38); g.lineTo(3, 58); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -36); g.lineTo(0, 38); g.stroke(); });
  cell(0, 1, () => { g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineWidth = 9; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -48); g.moveTo(0, -28); g.lineTo(-13, -42); g.moveTo(0, -28); g.lineTo(13, -42); g.stroke(); g.restore(); } });
  cell(1, 1, () => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.ellipse(0, 0, 50, 50, 0, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 0, 32, 32, 0, 0, 7); g.stroke(); });
  cell(2, 1, () => { g.beginPath(); g.moveTo(-60, 0); g.bezierCurveTo(-30, -60, 50, -62, 52, -20); g.bezierCurveTo(54, 0, 20, 6, 4, 4); g.bezierCurveTo(30, 12, 34, 44, 4, 48); g.bezierCurveTo(-24, 50, -40, 20, -60, 0); g.fill(); g.fillStyle = 'rgba(0,0,0,.28)'; dot(26, -28, 12, 10); dot(2, 28, 9, 8); });
  cell(3, 1, () => { g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * 1.2566); dot(0, -28, 17, 24); g.restore(); } g.fillStyle = 'rgba(0,0,0,.35)'; dot(0, 0, 11, 11); });
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.premultiplyAlpha = false; return t;
}
export const SPRITE = { paw: [0, 0], dot: [1, 0], petal: [2, 0], leaf: [3, 0], flake: [0, 1], ring: [1, 1], wing: [2, 1], flower: [3, 1] };
/** UV offset of a sprite: canvas textures are flipped, so row 0 is at the top. */
export const spriteUv = (id) => [SPRITE[id][0] / 4, SPRITE[id][1] ? 0 : 0.5];
