// The ground itself: one gently folded mesh, painted by a shader from baked maps (paths, sand, shade) and tiling brush strokes.
// Also the grass that grows on it: one draw call that follows the bears about.
import * as THREE from 'three';
import { BOUNDS } from '../layout.js';
import { height, outside, brookDist, pondDist, WATER } from '../ground.js';
import { clamp, smooth, rng } from '../../core/util.js';
import { L, MASK, GLSL, inject, dataTex, noise } from './shared.js';
import { EARTH, COBBLE, PADS, sandAt, grassAt } from './plan.js';

const C = (h) => new THREE.Color(h);
/** Ground paint for each season. */
const PAL = [
  { a: '#9fd06a', b: '#b9df7e', c: '#7fbe5a', d: '#dff0a0', wood: '#7fae55', wood2: '#a3bd68', litter: '#a8c26a', litter2: '#c9d98a', earth: '#d9b98a', earth2: '#b98f62' },
  { a: '#63b24c', b: '#7cc457', c: '#469a45', d: '#a9d868', wood: '#4f8f45', wood2: '#73a550', litter: '#6d9c4a', litter2: '#8fb65a', earth: '#dcbd88', earth2: '#bb9360' },
  { a: '#c9a24c', b: '#d9b45c', c: '#a98f45', d: '#ecc873', wood: '#a7793c', wood2: '#c4924a', litter: '#d9822f', litter2: '#b9492c', earth: '#cfa677', earth2: '#a27a54' },
  { a: '#a9b98e', b: '#bcc7a0', c: '#8fa582', d: '#d3d9b8', wood: '#8a8f76', wood2: '#a8a68c', litter: '#a08a6c', litter2: '#8a7660', earth: '#c0a98c', earth2: '#94806a' },
];
const P = {}; for (const k in PAL[0]) P[k] = { value: C(PAL[0][k]) };
const palU = { uGA: P.a, uGB: P.b, uGC: P.c, uGD: P.d, uWA: P.wood, uWB: P.wood2, uLA: P.litter, uLB: P.litter2, uEA: P.earth, uEB: P.earth2, uLitter: { value: 0 }, uPetal: { value: 0 } };
const c1 = new THREE.Color(), c2 = new THREE.Color();
/** Season paint: w = [[season, weight], …] */
export function setSeason(mix, dayOfSeason, season) {
  for (const k in P) { P[k].value.setRGB(0, 0, 0); for (const [s, w] of mix) { c1.set(PAL[s][k]); P[k].value.r += c1.r * w; P[k].value.g += c1.g * w; P[k].value.b += c1.b * w; } }
  palU.uLitter.value = season === 2 ? clamp(0.35 + dayOfSeason * 0.09) : season === 3 ? 0.55 : 0; palU.uPetal.value = season === 0 ? clamp(0.3 + dayOfSeason * 0.08) : 0;
}

/** Bake the maps. Map 1: R earth path, G cobble, B sand (distances), A grass length. Map 2: R wood floor, G shade under trees, B leaf litter, A fallen petals. */
export function bakeMaps(trees, hedges, small) {
  const W = small ? 768 : 1024, Hh = W * MASK.d / MASK.w, m1 = new Uint8Array(W * Hh * 4), W2 = 512, H2 = 288, m2 = new Uint8Array(W2 * H2 * 4), sx = MASK.w / W, enc = (d) => 255 * clamp(0.5 - d / 3.2);
  const lines = (list, ch) => { for (const s of list) for (let i = 0; i < s.p.length - 1; i++) { const [ax, az] = s.p[i], [bx, bz] = s.p[i + 1], R = s.w + 1.7, vx = bx - ax, vz = bz - az, q = vx * vx + vz * vz; const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - MASK.x) / sx)), i1 = Math.min(W - 1, Math.ceil((Math.max(ax, bx) + R - MASK.x) / sx)), j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - MASK.z) / sx)), j1 = Math.min(Hh - 1, Math.ceil((Math.max(az, bz) + R - MASK.z) / sx)); for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = MASK.x + (k + 0.5) * sx, z = MASK.z + (j + 0.5) * sx, t = clamp(((x - ax) * vx + (z - az) * vz) / q), v = enc(Math.hypot(x - ax - vx * t, z - az - vz * t) - s.w), o = (j * W + k) * 4 + ch; if (v > m1[o]) m1[o] = v; } } };
  lines(EARTH, 0); lines(COBBLE, 1);
  for (const q of PADS) { const R = q.r + 3; for (let j = Math.floor((q.z - R - MASK.z) / sx); j <= (q.z + R - MASK.z) / sx; j++) for (let k = Math.floor((q.x - R - MASK.x) / sx); k <= (q.x + R - MASK.x) / sx; k++) { const e = Math.hypot(MASK.x + (k + 0.5) * sx - q.x, MASK.z + (j + 0.5) * sx - q.z), v = enc(q.ring ? Math.abs(e - q.r) - q.ring : e - q.r), o = (j * W + k) * 4 + 1; if (v > m1[o]) m1[o] = v; } }
  for (let j = 0; j < Hh; j++) for (let k = 0; k < W; k++) { const x = MASK.x + (k + 0.5) * sx, z = MASK.z + (j + 0.5) * sx, o = (j * W + k) * 4; m1[o + 2] = z > 72 && x > 80 ? enc(-sandAt(x, z)) : 0; let g = grassAt(x, z, 0); if (g > 0) { const p = Math.max(m1[o], m1[o + 1], m1[o + 2]); if (p > 118) g = 0; if (x < -40 && brookDist(x, z) < 1.7) g = 0; } m1[o + 3] = 255 * clamp(g); }
  // map 2: soft round blobs
  const s2 = MASK.w / W2, blob = (x, z, r, ch, v) => { const i0 = Math.max(0, Math.floor((x - r - MASK.x) / s2)), i1 = Math.min(W2 - 1, Math.ceil((x + r - MASK.x) / s2)), j0 = Math.max(0, Math.floor((z - r - MASK.z) / s2)), j1 = Math.min(H2 - 1, Math.ceil((z + r - MASK.z) / s2)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(MASK.x + (i + 0.5) * s2 - x, MASK.z + (j + 0.5) * s2 - z) / r; if (d >= 1) continue; const o = (j * W2 + i) * 4 + ch, a = v * smooth(1 - d); m2[o] = m2[o] + (255 - m2[o]) * a; } };
  for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) { const x = MASK.x + (i + 0.5) * s2, z = MASK.z + (j + 0.5) * s2; const n = (noise(x * 0.2, z * 0.2 + 8) - 0.5) * 6; let f = 0; if (x < 3) f = smooth((-3.5 - x + n) / 5) * smooth((x + 90) / 6); const o = outside(x, z); f = Math.max(f, 0.75 * smooth((o - 5 + n) / 9)); m2[(j * W2 + i) * 4] = 255 * f; }
  for (const t of trees) { blob(t.x, t.z, 2.3 * t.s, 1, 0.42); blob(t.x, t.z, 0.9, 1, 0.3); if (t.id === 'blossom') blob(t.x, t.z, 4.6 * t.s, 3, 0.95); if (t.id !== 'pine') blob(t.x, t.z, 4 * t.s, 2, t.id === 'maple' ? 0.9 : 0.6); }
  for (const h of hedges) blob(h.x, h.z, 1.5, 1, 0.42);
  const t1 = dataTex(m1, W, Hh, { repeat: false }), t2 = dataTex(m2, W2, H2, { repeat: false }); L.tMask.value = t1; L.tMask2.value = t2;
  // heights for things that live only on the graphics chip
  const hw = 512, hh = 288, hs = MASK.w / hw, hd = new Uint16Array(hw * hh), half = THREE.DataUtils.toHalfFloat; for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) hd[j * hw + i] = half(height(MASK.x + (i + 0.5) * hs, MASK.z + (j + 0.5) * hs)); const th = new THREE.DataTexture(hd, hw, hh, THREE.RedFormat, THREE.HalfFloatType); th.magFilter = th.minFilter = THREE.LinearFilter; th.needsUpdate = true; L.tHigh.value = th;
}

const lineUp = (parts) => { const o = []; for (const [a, b, step] of parts) { const n = Math.round((b - a) / step); for (let i = 0; i < n; i++) o.push(a + (b - a) * i / n); } o.push(parts[parts.length - 1][1]); return o; };
export function makeGround() {
  const xs = lineUp([[-152, -80, 5], [-80, -62, 2.2], [-62, -48.5, 0.62], [-48.5, -8, 3.4], [-8, 0, 1.6], [0, 33, 4.2], [33, 47, 0.7], [47, 64, 4], [64, 82, 3], [82, 98, 1.8], [98, 166, 2.7], [166, 184, 1.8], [184, 250, 5]]);
  const zs = lineUp([[-80, -14, 5], [-14, 0, 1.5], [0, 17.4, 3], [17.4, 29.6, 0.68], [29.6, 63, 3], [63, 78, 1.15], [78, 100, 2], [100, 126, 3], [126, 206, 6]]);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  inject(mat, 'ground', { uniforms: palU, fHead: `uniform vec3 uGA,uGB,uGC,uGD,uWA,uWB,uLA,uLB,uEA,uEB; uniform float uLitter,uPetal;
    vec3 stain(vec3 a, vec3 b, float t){ return mix(a,b,clamp(t,0.,1.)); }\n`, frag: `
    vec2 p=vWP.xz; vec2 mu=maskUv(p); vec4 m1=texture2D(tMask,mu), m2=texture2D(tMask2,mu);
    vec4 far1=texture2D(tDab,p*.0113+.3), far2=texture2D(tDab,mat2(.8,.6,-.6,.8)*p*.031);
    vec4 dA=texture2D(tDab,p*.27), dB=texture2D(tDab,mat2(.6,.8,-.8,.6)*p*.113+.37), dC=texture2D(tDab,mat2(.96,.28,-.28,.96)*p*.61);
    float close=1.-smoothstep(14.,34.,distance(cameraPosition,vWP));
    float dab=(dA.r-.5)*(.55+.45*close)+(dB.r-.5)*.7+(dC.r-.5)*.4*close;
    // grass: two greens in slow drifts, darker and lighter brush marks on top
    vec3 g=mix(uGA,uGB,smoothstep(.3,.7,far2.g)); g=mix(g,uGC,smoothstep(.52,.82,far1.g)*.62); g=mix(g,uGD,smoothstep(.12,.34,dab)*.42); g=mix(g,uGC*.93,smoothstep(.08,.36,-dab)*.5);
    // mown rings on the village green
    float gr=distance(p,vec2(132.,30.)); g*=1.+(.035*sin(gr*3.6)*(1.-smoothstep(8.4,9.2,gr)));
    // the floor of the wood and the hills: moss, needles and old leaves
    vec3 w=mix(uWA,uWB,smoothstep(.35,.66,far2.g+dab*.3)); w=mix(w,uLA*.86,smoothstep(.45,.6,dB.a)*.34); w*=1.+dab*.42; g=mix(g,w,m2.r*.92);
    float wig=(far2.g-.5)*.5+(dB.g-.5)*.75+(dA.r-.5)*.34;
    // earth paths with soft ruts and small stones
    float e=sdfOf(m1.r)+wig*.8, eOn=smoothstep(-.13,.12,e); vec3 ea=mix(uEB,uEA,smoothstep(-.1,.55,e)); ea*=1.+(dA.r-.5)*.26+(dB.r-.5)*.2; ea=mix(ea,uEA*1.12,smoothstep(.3,.5,dA.b)*.55*close); ea=mix(ea,uEB*.94,smoothstep(.62,.8,dB.g)*.35);
    g=mix(g,g*.83,smoothstep(-.5,-.1,e)*(1.-eOn)); g=mix(g,ea,eOn);
    // cobbles: warm, uneven, with grass creeping into the gaps at the edge
    float c=sdfOf(m1.g)+wig*.62; vec4 st=texture2D(tStone,(p+vec2(far2.g,dB.g)*.5)*.2); float cEdge=smoothstep(-.02,.5,c); float stone=smoothstep(.12,.4,st.r)*step(.5-cEdge*.62,st.g+.08*st.r);
    vec3 co=mix(vec3(.52,.45,.39),vec3(.71,.63,.54),st.g); co=mix(co,vec3(.57,.54,.60),step(.72,fract(st.g*7.3))*.6); co*=.66+.68*st.b; co*=1.+(dA.r-.5)*.16; vec3 gap=mix(mix(vec3(.46,.38,.31),uGC*.8,.45),g,1.-cEdge);
    float cOn=smoothstep(-.1,.02,c); g=mix(g,mix(gap,co,stone),cOn);
    // sand, damp near the water, with wind ripples
    float s=sdfOf(m1.b)+wig*.95, sOn=smoothstep(-.16,.16,s); vec3 sa=mix(vec3(.93,.80,.57),vec3(.985,.895,.70),smoothstep(.3,.72,far2.g+dab*.22)); sa*=.955+.085*texture2D(tStone,mat2(.94,.34,-.34,.94)*p*.105).a+(dC.r-.5)*.07; sa=mix(sa,vec3(1.,.96,.87),smoothstep(.55,.9,dA.b)*.35*close);
    float wash=vWP.y+.9; sa=mix(sa,sa*vec3(.70,.64,.60),(1.-smoothstep(.02,.24+.05*sin(p.x*.4+uTime*.25),wash))*step(70.,p.y)); g=mix(g,sa,sOn);
    // beds of the pond and the brook
    float bed=smoothstep(-.035,-.2,vWP.y)*(1.-sOn)*step(-14.,p.y)*step(p.y,74.); vec3 mud=mix(vec3(.45,.36,.26),vec3(.60,.50,.36),dB.r+dA.r-.5); mud=mix(mud,mix(vec3(.62,.60,.58),vec3(.78,.70,.60),dA.b),smoothstep(.36,.42,dA.b)); g=mix(g,mud,bed);
    // fallen leaves in autumn, petals in spring
    float hard=max(eOn,cOn)*.45; float lf=dA.a; float lk=smoothstep(.2,.3,lf)*step(1.-uLitter*(.25+.75*m2.b)*(1.-hard),fract(lf*5.7+far2.g*1.3)); vec3 lc=mix(uLA,uLB,step(.5,fract(lf*9.1))); lc=mix(lc,uGD,step(.8,fract(lf*3.7))*.7); g=mix(g,lc,lk*(1.-bed)*(1.-sOn)*.92*(uSeason<1.5?0.:1.));
    float pk=smoothstep(.2,.3,dC.a)*step(1.-uPetal*m2.a*.62,fract(dC.a*6.1+far1.g)); g=mix(g,vec3(1.,.80,.86),pk*(1.-bed)*.95);
    // painted shade under trees and hedges
    g*=1.-.40*m2.g*(1.-.35*uSnow);
    // rain darkens, puddles shine
    float pud=smoothstep(.66,.90,far2.g+wig*.22)*max(eOn,cOn)*uWet; g*=1.-.20*uWet; g=mix(g,mix(uSkyH,uSkyT,.35)*(uAmb+.25*uSunC)*.95,pud*.5);
    // snow settles in drifts: thin on trodden paths, deep on lawns
    float trod=max(eOn,cOn)*.62+bed*.2; float sn=smoothstep(0.,.28,uSnow*1.42-trod*.72-(1.-far2.g)*.34-dB.r*.2-.05-m2.g*.12+max(0.,normalize(vWN).y-.9)*.3); vec3 sc=mix(vec3(.86,.91,.985),vec3(.985,.99,1.),smoothstep(.36,.62,far2.g+dab*.18)); sc=mix(sc,g*.42+vec3(.46,.48,.53),min(trod*1.15,1.)*.75); sc*=1.-.16*m2.g; float gl=step(.985,fract(dC.r*31.+dA.g*17.))*close; sc+=gl*.12*(.5+.5*sin(uTime*2.+dA.g*90.))*uDay; float sOff=bed>.5&&vWP.y<-.16?0.:1.; g=mix(g,sc,sn*sOff*(1.-smoothstep(-.12,-.02,-wash)*step(70.,p.y)*0.)*(p.y>76.?smoothstep(.1,.6,wash):1.));
    // slow cloud shadows, and northern lights falling on the snow
    float cl=texture2D(tDab,p*.0065+vec2(uTime*.0016,uTime*.0007)).g; g*=1.-.13*uCloud*smoothstep(.5,.72,cl)*uDay;
    float au=texture2D(tDab,vec2(p.x*.012+uTime*.004,p.y*.004)).g; g+=uAurora*(vec3(.10,.42,.30)*smoothstep(.45,.75,au)+vec3(.26,.12,.40)*smoothstep(.45,.75,1.-au))*(.25+.75*sn);
    diffuseColor.rgb=max(g,0.);` });
  const group = new THREE.Group(); group.name = 'ground'; const eps = 0.35;
  const cut = (arr, vals) => { const o = [0]; for (const v of vals) o.push(arr.reduce((b, a, i) => (Math.abs(a - v) < Math.abs(arr[b] - v) ? i : b), 0)); o.push(arr.length - 1); return o; };
  const cx = cut(xs, [-8, 64, 128]), cz = cut(zs, [31]);
  for (let b = 0; b < cz.length - 1; b++) for (let a = 0; a < cx.length - 1; a++) {
    const nx = cx[a + 1] - cx[a] + 1, nz = cz[b + 1] - cz[b] + 1, pos = new Float32Array(nx * nz * 3), nor = new Float32Array(nx * nz * 3), idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = xs[cx[a] + i], z = zs[cz[b] + j], y = height(x, z), k = (j * nx + i) * 3; pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; const dx = height(x + eps, z) - height(x - eps, z), dz = height(x, z + eps) - height(x, z - eps), q = Math.hypot(dx, dz, 2 * eps); nor[k] = -dx / q; nor[k + 1] = 2 * eps / q; nor[k + 2] = -dz / q; if (i < nx - 1 && j < nz - 1) { const o = j * nx + i; idx.push(o, o + nx, o + 1, o + 1, o + nx, o + nx + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m);
  }
  return group;
}

// ---------------------------------------------------------------- grass
const WIN = 40; // metres across: a square of grass that wraps round the point the camera looks at
export class Grass {
  constructor() { this.mesh = null; }
  build(density) {
    this.mesh?.geometry.dispose(); const r = rng(77), blades = 6, n = Math.round(6400 * density), pos = [], hue = [], idx = [];
    for (let b = 0; b < blades; b++) { const a = b / blades * 6.28 + r(), q = 0.03 + r() * 0.07, x = Math.cos(a) * q, z = Math.sin(a) * q, h = 0.62 + r() * 0.38, lean = 0.12 + r() * 0.2, w = 0.028 + r() * 0.014, t = r() * 6.28, k = pos.length / 3; const X = Math.cos(t) * w, Z = Math.sin(t) * w; pos.push(x - X, 0, z - Z, x + X, 0, z + Z, x + Math.cos(a) * lean * 0.45 + X * 0.8, h * 0.55, z + Math.sin(a) * lean * 0.45 + Z * 0.8, x + Math.cos(a) * lean, h, z + Math.sin(a) * lean); hue.push(0, 0, 0.55, 1); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(hue, 1)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
    const seed = new Float32Array(n * 4); for (let i = 0; i < n; i++) { seed[i * 4] = r() * WIN; seed[i * 4 + 1] = r() * WIN; seed[i * 4 + 2] = r(); seed[i * 4 + 3] = r(); } g.setAttribute('aS', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    if (!this.mesh) {
      const mat = inject(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), 'grass', { uniforms: palU, vHead: 'attribute vec4 aS; attribute float aT; varying float vT; varying vec3 vR; varying vec2 vG;\n', vert: `
        vec2 b=aS.xy+floor((uFocus.xz-aS.xy)/${WIN}.+.5)*${WIN}.; vec4 mk=texture2D(tMask,maskUv(b)); float edge=1.-smoothstep(${WIN / 2 - 5}.,${WIN / 2 - 0.5},max(abs(b.x-uFocus.x),abs(b.y-uFocus.z)));
        float patchy=texture2D(tDab,b*.05).g; float inMap=step(-79.,b.x)*step(b.x,175.)*step(-15.,b.y)*step(b.y,127.); float g=mix(.7,mk.a,inMap); float path=max(mk.r,max(mk.g,mk.b)); float on=step(.06,g)*step(path,.47)*step(aS.z,.25+.95*smoothstep(.28,.62,patchy)+step(.8,g));
        float hh=texture2D(tHigh,maskUv(b)).r; on*=step(-.12,hh); float len=(.09+.34*g)*(.7+.6*aS.w)*(1.-.45*uSnow)*edge*on;
        float a=aS.w*6.28, ca=cos(a), sa=sin(a); vec3 q=position; q.xz=mat2(ca,-sa,sa,ca)*q.xz*(.75+.9*g)*step(.001,len); q.y*=len; float k=aT*aT*len;
        float gust=sin(uTime*1.6+b.x*.32+b.y*.45)+.5*sin(uTime*3.3+b.x*.8-b.y*.3); q.x+=gust*k*(.16+.62*uWind); q.z+=gust*k*(.08+.3*uWind);
        vec2 d=b-uBear.xz; float push=(1.-smoothstep(.1,uBear.w,length(d)))*aT; q.xz+=normalize(d+.001)*push*len*.9; q.y*=1.-push*.45;
        transformed=q+vec3(b.x,hh-.01,b.y); vT=aT; vR=vec3(patchy,aS.z,mk.a); vG=b;` , fHead: 'uniform vec3 uGA,uGB,uGC,uGD,uWA,uWB,uLA,uLB,uEA,uEB; uniform float uLitter,uPetal; varying float vT; varying vec3 vR; varying vec2 vG;\n', frag: `
        vec4 far1=texture2D(tDab,vG*.0113+.3), far2=texture2D(tDab,mat2(.8,.6,-.6,.8)*vG*.031); vec4 m2=texture2D(tMask2,maskUv(vG)); vec3 g=mix(uGA,uGB,smoothstep(.3,.7,far2.g)); g=mix(g,uGC,smoothstep(.52,.82,far1.g)*.62); g=mix(g,mix(uWA,uWB,.5),m2.r*.8);
        g=mix(g*.80,mix(g*1.06,uGD,.42+.3*vR.y),vT); g*=1.-.32*m2.g; g*=1.-.2*uWet; g=mix(g,vec3(.93,.96,1.),uSnow*(.35+.6*vT)); diffuseColor.rgb=g;`, fragN: 'normal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);' });
      this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.name = 'grass';
    } else this.mesh.geometry = g;
    this.mesh.receiveShadow = density > 0.4;
  }
}
