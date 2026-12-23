// Dug earth and bramble leaves: two small painted textures and the materials that use them. Everything here is made for tablets:
// one draw call for all the soil, flat leaf cards instead of modelled leaves.
import * as THREE from 'three';
import { patch } from '../../gfx/kit.js';
import { rng } from '../../core/util.js';

// ---------------------------------------------------------------- soil
/** 128 px, tiles without a seam. R: crumbs, G: broad blotches, B: little stones and bits of straw. */
function crumbs() {
  const N = 128, d = new Uint8Array(N * N * 4), r = rng('earth'), lat = (n) => { const g = Array.from({ length: n * n }, () => r()); return (x, y) => { const X = x / N * n, Y = y / N * n, i = Math.floor(X), j = Math.floor(Y), f = X - i, k = Y - j, u = f * f * (3 - 2 * f), v = k * k * (3 - 2 * k), q = (a, b) => g[(b % n) * n + (a % n)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
  const a = lat(8), b = lat(18), c = lat(38), e = lat(64), w = lat(5), bits = new Float32Array(N * N);
  for (let s = 0; s < 46; s++) { const x = r() * N, y = r() * N, t = r() * 6.28, long = s % 3 === 0 ? 4 : 0, R = 0.9 + r() * 1.1; for (let q = -long; q <= long; q++) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (Math.hypot(i, j) <= (long ? 0.6 : R)) bits[((Math.round(y + Math.sin(t) * q + j) + N * 4) % N) * N + ((Math.round(x + Math.cos(t) * q + i) + N * 4) % N)] = long ? 1 : 0.7; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, clod = Math.abs(b(x, y) - 0.5) * 2; d[i * 4] = 255 * Math.min(1, a(x, y) * 0.24 + (1 - clod) * 0.3 + c(x, y) * 0.3 + e(x, y) * 0.16); d[i * 4 + 1] = 255 * (w(x, y) * 0.65 + a(x, y) * 0.35); d[i * 4 + 2] = 255 * bits[i]; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
/** A flat square of soil; the vertex shader raises the furrows. n: squares along a side. */
export const soilGeo = (n) => { const g = new THREE.PlaneGeometry(1, 1, n, n).rotateX(-Math.PI / 2); g.deleteAttribute('uv'); return g; };
/** What the shader needs to know about one tile, packed in the copy's colour: watered, fed, and which sides touch more soil (1 west, 2 east, 4 north, 8 south). */
export const soilTint = (wet, fed, sides) => new THREE.Color(wet ? 1 : 0, fed ? 1 : 0, sides / 16);
export function soilMat() {
  const mat = patch(new THREE.MeshLambertMaterial(), { key: 'fearth', snow: false, uniforms: { tEarth: { value: crumbs() } },
    vertHead: `varying vec2 vL; varying vec4 vSide; varying vec2 vWF; varying float vH;
      float edgeOf(vec2 p, vec4 s){ vec4 d = vec4(p.x+.5,.5-p.x,p.y+.5,.5-p.y)+s; return min(min(d.x,d.y),min(d.z,d.w)); }
      float mound(vec2 w){ float bend = .045*sin(w.x*2.3+w.y*.7)+.03*sin(w.x*5.3+1.); float f = .5+.5*cos(12.566*(w.y-.5+bend)); float l = sin(w.x*9.1+w.y*4.3)*sin(w.y*11.7-w.x*3.1);
        return .04+f*(.078+.018*sin(w.x*3.7+floor(w.y*2.)*2.1))+l*.015; }
      float earth(vec2 p, vec2 w, vec4 s){ return mix(-.012, mound(w), smoothstep(.02,.22,edgeOf(p,s))); }\n`,
    vert: `{ transformed.y = vH; }`,
    fragHead: 'uniform sampler2D tEarth; varying vec2 vL; varying vec4 vSide; varying vec2 vWF; varying float vH;\n',
    frag: `{ vec3 a = texture2D(tEarth, vWP.xz*.83).rgb; vec3 b = texture2D(tEarth, vWP.zx*.37+.31).rgb; float a2 = texture2D(tEarth, vWP.xz*.83+vec2(.012,.016)).r;
      vec4 d = vec4(vL.x+.5,.5-vL.x,vL.y+.5,.5-vL.y)+vSide; float e = min(min(d.x,d.y),min(d.z,d.w)); if (e < (b.r-.28)*.2+(a.r-.5)*.08) discard;
      float crumb = a.r*.65+b.r*.35, up = clamp(vH*8.,0.,1.); vec3 c = mix(vec3(.105,.052,.028), vec3(.37,.205,.115), clamp(crumb*.85+up*.62-.3,0.,1.));
      c = mix(c, c*vec3(1.16,1.0,.84), b.g); c *= 1.+(a.r-a2)*1.9; c = mix(c, vec3(.42,.34,.26), a.b*.5);
      c = mix(c, mix(c*.62, vec3(.05,.035,.022), .25), vWF.y*smoothstep(.42,.62,b.r)); c = mix(c, vec3(.55,.43,.2), vWF.y*b.b*.75);
      c *= mix(vec3(1.), vec3(.47,.44,.46), vWF.x); c *= .72+.28*smoothstep(.0,.16,e);
      float sn2 = uSnow*smoothstep(.44,.68,b.r*.6+b.g*.25+a.r*.15+up*.1)*.72; diffuseColor.rgb = mix(c, vec3(.93,.95,1.), sn2); }` });
  const old = mat.onBeforeCompile; mat.onBeforeCompile = (s) => { old(s); s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', `vec3 objectNormal;
      { vL = position.xz; vWF = vec2(0.); vSide = vec4(0.); vec2 o = vec2(0.);
      #ifdef USE_INSTANCING
        o = instanceMatrix[3].xz;
      #endif
      #ifdef USE_INSTANCING_COLOR
        vWF = instanceColor.rg; float m = floor(instanceColor.b*16.+.5); vSide = vec4(mod(m,2.),mod(floor(m/2.),2.),mod(floor(m/4.),2.),floor(m/8.));
      #endif
        vec2 w = o+vL; vH = earth(vL,w,vSide); float hx = earth(vL+vec2(.04,0.),w+vec2(.04,0.),vSide), hz = earth(vL+vec2(0.,.04),w+vec2(0.,.04),vSide); objectNormal = normalize(vec3((vH-hx)*25.,1.,(vH-hz)*25.)); }`)
    .replace('#include <color_vertex>', 'vColor = vec4(1.);'); };
  return mat;
}

// ---------------------------------------------------------------- bramble leaves
/** Four squares: two sprays of toothed leaves, one with blossom, and a solid mat of leaves for the body of the bush, with a plain white corner for everything else. */
function sprays() {
  const N = 256, H = N / 2, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), r = rng('spray');
  const leaf = (x, y, a, l, w, tone) => {
    g.save(); g.translate(x, y); g.rotate(a); const grey = (k) => { const v = Math.round(255 * Math.min(1, tone * k)); return `rgb(${v},${v},${v})`; };
    for (const side of [-1, 1]) { g.fillStyle = grey(side < 0 ? 0.86 : 1.04); g.beginPath(); g.moveTo(0, 0); const T = 6; for (let i = 1; i <= T; i++) { const t = i / T, p = Math.sin(Math.pow(t, 0.72) * Math.PI) * w * side; g.lineTo(p * 1.02 + side * (i < T ? 1.6 : 0), -l * (t - 0.05)); if (i < T) g.lineTo(p * 0.86, -l * (t + 0.012)); } g.lineTo(0, -l); g.closePath(); g.fill(); }
    g.strokeStyle = grey(1.3); g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -l * 0.93); g.stroke(); g.lineWidth = 0.8; for (let i = 1; i < 5; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -l * i * 0.17); g.lineTo(s * w * 0.68, -l * (i * 0.17 + 0.17)); g.stroke(); } g.restore();
  };
  for (let q = 0; q < 3; q++) {
    g.save(); g.beginPath(); const X = (q % 2) * H, Y = (q >> 1) * H; g.rect(X, Y, H, H); g.clip(); g.translate(X + H / 2, Y + H / 2);
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + q, d = i < 5 ? 22 + r() * 8 : 6 + r() * 8, l = (i < 5 ? 33 : 30) * (0.85 + r() * 0.25); leaf(Math.sin(a) * d * 0.75, -Math.cos(a) * d * 0.75, a + (r() - 0.5) * 0.6, l, l * 0.34, 0.7 + i * 0.034 + r() * 0.06); }
    if (q === 2) for (const [x, y] of [[-15, -12], [17, 6], [-4, 21]]) { g.fillStyle = '#fff6f8'; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + Math.sin(k * 1.257) * 5.5, y + Math.cos(k * 1.257) * 5.5, 4.8, 4.8, 0, 0, 7); g.fill(); } g.fillStyle = '#e8c45a'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
    g.restore();
  }
  g.save(); g.beginPath(); g.rect(H, H, H, H); g.clip(); g.fillStyle = '#5c5c5c'; g.fillRect(H, H, H, H); for (let i = 0; i < 95; i++) { const l = 25 + r() * 10; leaf(H + r() * H, H + r() * (H + 14), r() * 6.28, l, l * 0.34, 0.46 + (i / 95) * 0.44 + r() * 0.08); } g.restore(); g.fillStyle = '#fff'; g.fillRect(N - 26, N - 26, 26, 26); const px = g.getImageData(0, 0, N, N).data, d = new Uint8Array(px.length); for (let i = 0; i < px.length; i += 4) { const k = px[i + 3] > 8; for (let j = 0; j < 3; j++) d[i + j] = k ? px[i + j] : 165; d[i + 3] = px[i + 3]; }
  const t = new THREE.DataTexture(d, N, N); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t;
}
let SPRAY; export const spray = () => (SPRAY ??= sprays());
const SOLID = [0.955, 0.955];
/** Take a finished kit shape and hang leaf cards on it. puffs: [x,y,z,r,squash]; n cards of that size. blossom: how many of them flower. */
export function withLeaves(geo, body, puffs, n, size, { seed = 1, blossom = 0.1, low = '#417a36', high = '#a8dc68', top = 1 } = {}) {
  const g = geo, P = Array.from(g.attributes.position.array), Nn = Array.from(g.attributes.normal.array), src = g.attributes.color, C = [], U = [], I = g.index ? Array.from(g.index.array) : P.slice(0, P.length / 3).map((_, i) => i), r = rng('leaves' + seed);
  for (let i = 0; i < src.count; i++) { C.push(src.getX(i), src.getY(i), src.getZ(i)); U.push(...SOLID); }
  // the body: every triangle shows its own piece of the leafy mat, so nothing has to be cut out and little is drawn twice
  { const q = body.index ? body.toNonIndexed() : body, bp = q.attributes.position, bn = q.attributes.normal, bc = q.attributes.color; for (let i = 0; i < bp.count; i += 3) { const cx = 0.68 + r() * 0.1, cy = 0.68 + r() * 0.1, t0 = r() * 6.28; for (let j = 0; j < 3; j++) { const k = i + j; I.push(P.length / 3); P.push(bp.getX(k), bp.getY(k), bp.getZ(k)); Nn.push(bn.getX(k), bn.getY(k), bn.getZ(k)); C.push(bc.getX(k), bc.getY(k), bc.getZ(k)); U.push(cx + Math.cos(t0 + j * 2.094) * 0.13, cy + Math.sin(t0 + j * 2.094) * 0.13); } } }
  const lo = new THREE.Color(low), hi = new THREE.Color(high), col = new THREE.Color(), d = new THREE.Vector3(), t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), nn = new THREE.Vector3(), tot = puffs.reduce((s, q) => s + q[3] * q[3], 0);
  for (let made = 0, tries = 0; made < n && tries < n * 20; tries++) {
    let w = r() * tot, q = puffs[0]; for (const p of puffs) { q = p; if ((w -= p[3] * p[3]) < 0) break; } const u = r() * 1.35 - 0.35, an = r() * 6.283, s = Math.sqrt(1 - Math.min(1, u * u)); d.set(Math.cos(an) * s, u, Math.sin(an) * s); const x = q[0] + d.x * q[3], y = q[1] + d.y * q[3] * q[4], z = q[2] + d.z * q[3];
    if (y < 0.07 || puffs.some((p) => p !== q && Math.hypot(x - p[0], (y - p[1]) / p[4], z - p[2]) < p[3] * 0.82)) continue; const cell = r() < blossom ? 2 : made % 2; made++;
    t.set(r() - 0.5, r() * 0.9 - 0.1, r() - 0.5).multiplyScalar(1.25).add(d).normalize(); a.set(0, 1, 0).cross(t).normalize(); b.copy(t).cross(a); const ro = r() * 6.283, c = Math.cos(ro), e = Math.sin(ro), S = size * (0.78 + r() * 0.5) / 2, base = P.length / 3, h = Math.min(1, Math.max(0, y / top)); nn.copy(d).setY(d.y + 0.35).normalize(); col.copy(lo).lerp(hi, Math.min(1, h * 0.85 + r() * 0.25)); const cr = r() * 0.08;
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const f = i * c - j * e, k = i * e + j * c; P.push(x + (a.x * f + b.x * k) * S, y + (a.y * f + b.y * k) * S, z + (a.z * f + b.z * k) * S); Nn.push(nn.x, nn.y, nn.z); if (cell === 2) C.push(0.75 + cr, 0.95, 0.62); else C.push(col.r + cr, col.g, col.b); U.push((cell % 2) * 0.5 + (i * 0.49 + 0.5) * 0.5, (cell >> 1) * 0.5 + (j * 0.49 + 0.5) * 0.5); } I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.setIndex(I); return o;
}
