// Pond, brook and sea. One shader does all three: painted colours, a cheap reflected sky, ripples, rain rings, foam and ice.
import * as THREE from 'three';
import { HOME, BROOK, COVE } from '../layout.js';
import { height, WATER, bay } from '../ground.js';
import { U } from '../../gfx/kit.js';
import { rng, clamp, smooth } from '../../core/util.js';
import { L, GLSL } from './shared.js';
import { Grow, leafMat } from './flora.js';

const C = (h) => new THREE.Color(h);
/** A round hole for winter fishing, off the end of the dock. */
export const ICE_HOLE = { x: HOME.pond.x, z: 24.9, r: 0.62 };
/** And another in the brook, close to the bank so that skaters have room to go by. */
export const BROOK_HOLE = { x: -56.55, z: 23.9, r: 0.44 };
const HEAD = `${GLSL.uni} uniform float uTime,uWind,uNight,uSnow,uSeason; uniform vec4 uBear; uniform vec4 uRip[10]; uniform vec3 uDeep,uShal; uniform float uFull; varying vec3 vP; varying vec2 vQ;\n`;
const vertex = (o) => `${HEAD} ${o.attr || ''} void main(){ vec3 p=position; vQ=uv; ${o.vert || ''} vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const COMMON = `
  float rn(vec2 p){ return texture2D(tDab,p).g; }
  float h1(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
  /** Rings from anything that touches the water, and from rain. x,y slope, z brightness */
  vec3 rings(vec2 p){ vec3 o=vec3(0.); for(int i=0;i<10;i++){ vec4 r=uRip[i]; float a=uTime-r.z; if(a<0.||a>2.6) continue; vec2 d=p-r.xy; float l=length(d), R=a*1.05, w=.05+a*.07; float e=(l-R)/w; float k=exp(-e*e)*r.w*(1.-a/2.6); float e2=(l-R*.6)/w; k+=.5*exp(-e2*e2)*r.w*(1.-a/2.6); o.xy+=normalize(d+.0001)*k*.55; o.z+=k; }
    if(uRain>.02) for(int j=0;j<2;j++){ vec2 q=p*(j==0?1.6:2.3)+float(j)*7.3; vec2 id=floor(q), f=fract(q)-.5; float s=h1(id), t=fract(uTime*(.7+.5*s)+s*7.); if(h1(id+3.+floor(uTime*(.7+.5*s)+s*7.))<uRain*.8){ vec2 c=(vec2(h1(id+1.),h1(id+2.))-.5)*.5; float l=length(f-c), e=(l-t*.42)/.045; float k=exp(-e*e)*(1.-t); o.xy+=normalize(f-c+.0001)*k*.5; o.z+=k*.55; } } return o; }
  vec3 skyIn(vec3 r){ float up=clamp(r.y,0.,1.); vec3 c=mix(uSkyH,uSkyT,smoothstep(0.,.75,up)); vec2 q=r.xz/(up+.2); float n=rn(q*.05+uTime*.0009); c=mix(c,mix(uSkyH*1.08,vec3(1.),.4)*(.3+.7*uDay),smoothstep(.62-.36*uCloud,.85-.3*uCloud,n)*.55); 
    if(uStars>.01){ vec2 g=q*13.; vec2 id=floor(g); float s=h1(id); c+=vec3(.9,.95,1.)*smoothstep(.16,0.,length(fract(g)-.5))*step(.9,s)*uStars*(.6+.4*sin(uTime*2.+s*50.)); }
    if(uAurora>.01) c+=mix(vec3(.15,.8,.5),vec3(.5,.3,.9),rn(q*.1))*uAurora*.5*smoothstep(.4,.7,rn(vec2(q.x*.12+uTime*.004,q.y*.03))); return c; }
  vec3 fin(vec3 c){ float d=distance(cameraPosition,vP); return mix(c,uFogC,smoothstep(uFogA,uFogB,d)); }\n`;
const water = (key, o) => { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: o.side ?? THREE.FrontSide, uniforms: { ...U, ...L, ...o.uniforms }, vertexShader: vertex(o), fragmentShader: `${HEAD} ${o.fHead || ''} ${COMMON} void main(){ vec2 p=vP.xz; vec3 V=normalize(cameraPosition-vP); ${o.frag}
    #include <colorspace_fragment>
  }` }); m.customProgramCacheKey = () => 'land:water:' + key; return m; };
/** Shared surface: needs vec2 sl (slope), float depth 0..1, vec3 rg (rings). Leaves c and a. */
const SURF = `vec3 N=normalize(vec3(-sl.x,1.,-sl.y)); vec3 R=reflect(-V,N); R.y=abs(R.y); float fr=.05+.72*pow(1.-max(dot(V,N),0.),3.2); vec3 light=uAmb+uSunC*max(uSunDir.y,0.)*.75; vec3 body=mix(uShal,uDeep,depth)*light*1.02; vec3 sk=skyIn(R)*mix(1.,.86,uDay); vec3 c=mix(body,sk,clamp(fr*.92+.07,0.,1.)); float sp=pow(max(dot(R,uSunDir),0.),130.); float gl=pow(max(dot(normalize(V+uSunDir),N),0.),320.); c+=uSunC*(sp*.9+gl*1.5)*(1.-uCloud*.5);\n`;

export class Water {
  constructor(G, tLeaf) { this.G = G; this.group = new THREE.Group(); this.group.name = 'water'; this.ripI = 0; this.fill = 1; this._pond(); this._brook(); this._sea(); this._lilies(tLeaf); }
  ripple(x, z, amp = 1) { const r = L.uRip.value[this.ripI++ % 10]; r.set(x, z, U.uTime.value, amp); }
  _pond() {
    const P = HOME.pond, N = 48, M = 9, pos = [], idx = []; pos.push(0, 0, 0); for (let j = 1; j <= M; j++) for (let i = 0; i < N; i++) { const a = i / N * 6.2832, k = 1.09 * j / M; pos.push(Math.cos(a) * P.rx * k, 0, Math.sin(a) * P.rz * k); } for (let i = 0; i < N; i++) idx.push(0, 1 + (i + 1) % N, 1 + i); for (let j = 1; j < M; j++) for (let i = 0; i < N; i++) { const a = 1 + (j - 1) * N + i, b = 1 + (j - 1) * N + (i + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 0 ? [pos[i] / P.rx, pos[i + 2] / P.rz] : [])), 2)); g.setIndex(idx);
    this.pondU = { uDeep: { value: C('#2f86a6') }, uShal: { value: C('#8fd3c8') }, uFull: { value: 1 }, uHole: { value: new THREE.Vector3(ICE_HOLE.x, ICE_HOLE.z, ICE_HOLE.r) } };
    const m = water('pond', { uniforms: this.pondU, fHead: 'uniform vec3 uHole;', frag: `
      float e=length(vQ); float hgt=texture2D(tHigh,(p-vec2(-80.,-16.))/vec2(256.,144.)).r; float dep=vP.y-hgt; float depth=smoothstep(.05,.85,dep); vec3 rg=rings(p); vec2 w1=p*.09+uTime*vec2(.006,.004), w2=p*.21-uTime*vec2(.007,.011); vec2 sl=(vec2(rn(w1)-rn(w1+vec2(.01,0.)),rn(w1)-rn(w1+vec2(0.,.01)))*2.2+vec2(rn(w2)-rn(w2+vec2(.01,0.)),rn(w2)-rn(w2+vec2(0.,.01)))*1.3)*(.5+uWind)+rg.xy*.8;
      ${SURF} // soft dark shapes of the bank mirrored along the north edge
      float bank=smoothstep(.45,1.05,e+(rn(p*.13)-.5)*.35)*smoothstep(.2,-.6,vQ.y); c=mix(c,vec3(.20,.42,.24)*light,bank*.42); float dab=texture2D(tDab,p*vec2(.16,.34)+uTime*.004).r-.5; c*=1.+dab*.13; c+=rg.z*.22*light; float rim=smoothstep(.10,.02,dep-.02*sin(uTime*1.2+p.x*3.)); c=mix(c,vec3(.93,.98,.96)*light,rim*.38); float a=mix(.62,.97,depth)+rim*.2;
      // a muddy hollow until the sluice is mended
      if(uFull<.5){ c=mix(vec3(.42,.34,.24),vec3(.33,.27,.20),depth)*light; c=mix(c,skyIn(R),fr*.7+.06); c+=rg.z*.2; a=smoothstep(.0,.06,dep)*.9; }
      // ice: milky, with skate marks, cracks and drifted snow at the rim
      if(uIce>.01){ float hole=smoothstep(uHole.z-.05,uHole.z+.03,length(p-uHole.xy)+.05*(rn(p*.9)-.5)); float cr=abs(rn(p*.075+.13)-.5); float crack=smoothstep(.006,.0,cr)*smoothstep(.38,.62,rn(p*.05+.7)); vec3 ic=mix(vec3(.66,.82,.94),vec3(.84,.93,.99),smoothstep(.3,.7,rn(p*.11)+.25*(texture2D(tDab,p*.3).r-.5))); float sw=0.; for(int i=0;i<4;i++){ float f=float(i); vec2 cn=vec2(40.+2.6*sin(f*2.1),23.2+1.7*cos(f*3.3)); float rr=length((p-cn)*vec2(1.,1.18+.1*f)); sw+=smoothstep(.03,.0,abs(rr-(1.1+.75*f)-.12*sin(atan(p.y-cn.y,p.x-cn.x)*2.+f)))*smoothstep(.3,.6,rn(p*.09+f*.31)); }
        ic=mix(ic,vec3(1.),crack*.6+sw*.5); float ref=pow(1.-max(V.y,0.),2.); vec3 il=ic*light; vec3 RI=reflect(-V,vec3(0.,1.,0.)); il=mix(il,skyIn(RI),.14+.46*ref); float shine=pow(max(dot(normalize(RI+vec3(rn(p*.3)-.5,0.,rn(p*.3+.4)-.5)*.10),uSunDir),0.),38.); il+=uSunC*shine*.7; float sno=smoothstep(.70,1.0,e+.30*(rn(p*.16+.5)-.5))+smoothstep(.62,.78,rn(p*.07+.2))*.8; il=mix(il,vec3(.94,.965,1.)*light,clamp(sno,0.,1.)*uSnow); vec3 dark=mix(vec3(.05,.20,.32),vec3(.10,.32,.44),rn(p*.3+uTime*.02))*light+rg.z*.3; float lip=smoothstep(.16,.0,abs(length(p-uHole.xy)-uHole.z-.05)); il=mix(il,vec3(.97,.985,1.)*light,lip*.8); vec3 iced=mix(dark,il,hole); c=mix(c,iced,uIce); a=mix(a,1.,uIce); }
      gl_FragColor=vec4(fin(c),a);` });
    const q = (this.pond = new THREE.Mesh(g, m)); q.position.set(P.x, WATER.pond, P.z); q.renderOrder = 2; q.name = 'pond'; this.group.add(q);
  }
  _brook() {
    // a ribbon that comes down the hill in the north, runs through the wood and leaves by the south
    const pts = [[-59, -20], [-57.4, -11], ...BROOK.pts, [-53, 84], [-60, 100], [-55, 122]].map(([x, z]) => new THREE.Vector3(x, 0, z)); const cur = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12), n = 150, pos = [], uv = [], idx = [], fall = []; let last = null, dist = 0; const p = new THREE.Vector3(), t = new THREE.Vector3(), prev = new THREE.Vector3(); let yPrev = 99;
    for (let i = 0; i <= n; i++) { cur.getPointAt(i / n, p); cur.getTangentAt(i / n, t); if (i) dist += p.distanceTo(prev); prev.copy(p); let y = p.z < -0.5 ? Math.max(WATER.brook, height(p.x, p.z) + 0.42) : WATER.brook; if (p.z > 72) y = Math.min(WATER.brook, height(p.x, p.z) + 0.5); y = Math.min(y, yPrev); const drop = yPrev === 99 ? 0 : yPrev - y; yPrev = y; const wv = p.z < 0 ? 1.5 : 1.95; const nx = t.z, nz = -t.x; for (const s of [-1, 0, 1]) { pos.push(p.x + nx * wv * s, y, p.z + nz * wv * s); uv.push(s, dist); fall.push(clamp(drop * 2.4)); } const k = i * 3; if (last !== null) for (const s of [0, 1]) idx.push(last + s, k + s, last + s + 1, last + s + 1, k + s, k + s + 1); last = k; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aFall', new THREE.Float32BufferAttribute(fall, 1)); g.setIndex(idx);
    this.brookU = { uDeep: { value: C('#3c8f9e') }, uShal: { value: C('#9ad8c6') }, uFull: { value: 1 }, uHole: { value: new THREE.Vector3(BROOK_HOLE.x, BROOK_HOLE.z, BROOK_HOLE.r) } };
    const m = water('brook', { side: THREE.DoubleSide, uniforms: this.brookU, attr: 'attribute float aFall; varying float vF;', vert: 'vF=aFall;', fHead: 'varying float vF; uniform vec3 uHole;', frag: `
      float hgt=texture2D(tHigh,(p-vec2(-80.,-16.))/vec2(256.,144.)).r; float inn=step(-15.,p.y)*step(p.y,127.); float dep=mix(.4*(1.-vQ.x*vQ.x),vP.y-hgt,inn*step(vF,.1)); float depth=smoothstep(.04,.5,dep); vec3 rg=rings(p); float sp0=uTime*(.55+vF*1.4); vec2 f1=vec2(vQ.x*.12,vQ.y*.07-sp0*.07), f2=vec2(vQ.x*.3,vQ.y*.16-sp0*.2);
      vec2 sl=vec2(rn(f1)-rn(f1+vec2(.012,0.)),rn(f2)-rn(f2+vec2(0.,.012)))*2.6+rg.xy*.7; ${SURF}
      float streak=texture2D(tDab,vec2(vQ.x*.42,vQ.y*.085-sp0*.105)).r; c=mix(c,vec3(.88,.97,.95)*light,smoothstep(.62,.76,streak)*.38); 
      // little falls: white water where stones cross the brook
      float fl=vF; for(int i=0;i<4;i++){ float z0=i==0?6.5:i==1?25.6:i==2?41.5:55.; float d=p.y-z0-.35*sin(p.x*2.1)-.25*(rn(p*.4)-.5); fl=max(fl,smoothstep(-.30,-.02,d)*smoothstep(1.5,.05,d)*.95); }
      float fo=texture2D(tDab,vec2(vQ.x*.5,vQ.y*.22-sp0*.42)).r*.6+texture2D(tDab,vec2(vQ.x*.9+.3,vQ.y*.4-sp0*.62)).r*.4; c=mix(c,vec3(.97,1.,1.)*light,clamp(fl*smoothstep(.36,.58,fo+fl*.12),0.,1.)*.92); float rim=smoothstep(.12,.02,dep+.03*(rn(p*.8+uTime*.03)-.5)); c=mix(c,vec3(.95,1.,.98)*light,rim*.45); c+=rg.z*.22*light;
      float a=mix(.55,.93,depth)+rim*.2+fl*.3; // winter: ice from bank to bank, with a groove or two from other skaters and snow along the edge
      if(uIce>.01){ float hole=smoothstep(uHole.z-.05,uHole.z+.03,length(p-uHole.xy)+.05*(rn(p*.9)-.5)); float cr=abs(rn(p*.075+.13)-.5); float crack=smoothstep(.006,.0,cr)*smoothstep(.38,.62,rn(p*.05+.7)); vec3 ic=mix(vec3(.62,.80,.93),vec3(.83,.93,.99),smoothstep(.3,.7,rn(p*.11)+.25*(texture2D(tDab,p*.3).r-.5))); float sw=0.; for(int i=0;i<3;i++){ float f=float(i); sw+=smoothstep(.022,.0,abs(vQ.x-.34*sin(vQ.y*(.21+.05*f)+f*2.2)-.12*(f-1.)))*smoothstep(.35,.6,rn(vec2(vQ.y*.02+f*.31,f*.2))); }
        ic=mix(ic,vec3(1.),crack*.6+sw*.5); float ref=pow(1.-max(V.y,0.),2.); vec3 il=ic*light; vec3 RI=reflect(-V,vec3(0.,1.,0.)); il=mix(il,skyIn(RI),.14+.46*ref); float shine=pow(max(dot(normalize(RI+vec3(rn(p*.3)-.5,0.,rn(p*.3+.4)-.5)*.10),uSunDir),0.),38.); il+=uSunC*shine*.7; float sno=smoothstep(.62,.90,abs(vQ.x)+.34*(rn(p*.16+.5)-.5))+smoothstep(.62,.78,rn(p*.07+.2))*.5; il=mix(il,vec3(.94,.965,1.)*light,clamp(sno,0.,1.)*uSnow); vec3 dark=mix(vec3(.05,.20,.32),vec3(.10,.32,.44),rn(p*.3+uTime*.02))*light+rg.z*.3; float lip=smoothstep(.13,.0,abs(length(p-uHole.xy)-uHole.z-.04)); il=mix(il,vec3(.97,.985,1.)*light,lip*.8); c=mix(c,mix(dark,il,hole),uIce); a=mix(a,1.,uIce); } gl_FragColor=vec4(fin(c),clamp(a,0.,1.));` });
    const q = (this.brook = new THREE.Mesh(g, m)); q.renderOrder = 2; q.name = 'brook'; this.group.add(q);
  }
  _sea() {
    const xs = [], zs = []; for (let x = -10; x <= 290; x += x > 84 && x < 180 ? 3 : 12) xs.push(x); for (let z = 88; z < 300; z += z < 124 ? 1.6 : 14) zs.push(z); const pos = [], idx = []; for (const z of zs) for (const x of xs) pos.push(x, 0, z); const n = xs.length; for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < n - 1; i++) { if (xs[i + 1] < 84 - Math.max(0, zs[j] - 100) * 0.62 - 26) continue; const a = j * n + i; idx.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((_, i) => (i % 3 === 0 ? [pos[i], pos[i + 2]] : [])), 2)); g.setIndex(idx);
    this.seaU = { uDeep: { value: C('#2a7fb0') }, uShal: { value: C('#8fe0d2') }, uFull: { value: 1 } };
    const m = water('sea', { uniforms: this.seaU, attr: 'varying float vW;', fHead: 'varying float vW;', vert: `float off=smoothstep(96.,112.,p.z); float wv=sin(p.z*.55-uTime*.9+sin(p.x*.07)*1.4)*.5+sin(p.z*.23+p.x*.16-uTime*.6)*.5; vW=wv; p.y+=wv*(.035+.10*off)*(.6+.9*uWind)+.045*sin(uTime*.55);`, frag: `
      float inn=step(p.y,127.)*step(-79.,p.x)*step(p.x,175.); float hgt=texture2D(tHigh,(p-vec2(-80.,-16.))/vec2(256.,144.)).r; float dep=mix(1.6,vP.y-hgt,inn); float depth=smoothstep(.05,1.5,dep); vec3 rg=rings(p); vec2 w1=vec2(p.x*.035+uTime*.004,p.y*.07-uTime*.012), w2=vec2(p.x*.11-uTime*.006,p.y*.19-uTime*.02); vec2 sl=(vec2(rn(w1)-rn(w1+vec2(.01,0.)),rn(w1)-rn(w1+vec2(0.,.01)))*2.4+vec2(rn(w2)-rn(w2+vec2(.01,0.)),rn(w2)-rn(w2+vec2(0.,.01)))*1.6)*(.6+.7*uWind)+rg.xy*.8;
      ${SURF} c=mix(c,vec3(.45,.86,.84)*light,(1.-depth)*.35); float cr=smoothstep(.62,1.05,vW+.7*(texture2D(tDab,p*vec2(.05,.16)+vec2(0.,-uTime*.02)).r-.2)); c=mix(c,vec3(.96,1.,1.)*light,cr*.34*(1.-smoothstep(50.,110.,distance(cameraPosition,vP))));
      // foam: a lacy line that breathes up and down the beach, and a second one behind it
      float lace=texture2D(tDab,p*.42+vec2(uTime*.01,0.)).r*.55+rn(p*.32)*.45; float f0=smoothstep(.115,.01,dep+.05*(lace-.5)); float band=.24+.07*sin(uTime*.55+p.x*.08); float f1=smoothstep(.07,.0,abs(dep-band-.10*(rn(p*.13)-.5)))*smoothstep(.40,.62,lace); c=mix(c,vec3(1.)*light,clamp(f0*.95+f1*.72,0.,1.)); c+=rg.z*.2*light;
      float glit=smoothstep(.80,.93,texture2D(tDab,p*.5+uTime*.03).r*.6+texture2D(tDab,p*.31-uTime*.02).r*.45); vec3 hv=normalize(V+uSunDir); c+=uSunC*glit*pow(max(hv.y,0.),14.)*.9*(1.-uCloud*.6)*uDay; c+=vec3(.5,.62,.95)*glit*uStars*.25;
      float a=mix(.50,.97,smoothstep(.02,.8,dep)); a=max(a,f0*.95+f1*.6); gl_FragColor=vec4(fin(c),clamp(a,0.,1.));` });
    const q = (this.sea = new THREE.Mesh(g, m)); q.position.y = WATER.sea; q.renderOrder = 2; q.name = 'sea'; q.geometry.computeBoundingSphere(); this.group.add(q);
    // rock pools: still little eyes of water
    const ps = COVE.pools.map((o) => { const c = new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2).scale(o.r * 1.02, 1, o.r * 0.94); c.translate(o.x, height(o.x, o.z) + 0.075, o.z); return c; }); const pg = new THREE.BufferGeometry(), all = [], uvs = [], ix = []; for (const c of ps) { const b = all.length / 3; all.push(...c.attributes.position.array); uvs.push(...Array.from(c.attributes.uv.array, (v) => v * 2 - 1)); ix.push(...Array.from(c.index.array, (i) => i + b)); } pg.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); pg.setIndex(ix);
    const pm = water('pool', { uniforms: { uDeep: { value: C('#2f8f9c') }, uShal: { value: C('#7fd6c4') }, uFull: { value: 1 } }, frag: `float e=length(vQ)+.12*(rn(p*.5)-.5); float depth=smoothstep(1.,.2,e); vec3 rg=rings(p); vec2 w1=p*.16+uTime*.008; vec2 sl=vec2(rn(w1)-rn(w1+vec2(.01,0.)),rn(w1)-rn(w1+vec2(0.,.01)))*1.6+rg.xy; ${SURF} vec4 bd=texture2D(tDab,p*.55); c=mix(c,vec3(.95,.74,.62)*light,smoothstep(.35,.45,bd.b)*.4*(1.-fr)); c=mix(c,vec3(.36,.62,.36)*light,smoothstep(.6,.7,bd.g)*.4*(1.-fr)); c+=rg.z*.25*light; c=mix(c,vec3(1.)*light,smoothstep(.10,.0,abs(e-.93))*.35); gl_FragColor=vec4(fin(c),smoothstep(1.02,.9,e)*.95);` });
    const pq = new THREE.Mesh(pg, pm); pq.renderOrder = 2; pq.name = 'pools'; this.group.add(pq);
  }
  _lilies(tLeaf) {
    const g = new Grow('lily'), r = rng('lily pads'), P = HOME.pond; let n = 0; for (let k = 0; k < 400 && n < 17; k++) { const a = r() * 6.28, d = 0.35 + r() * 0.5, x = Math.cos(a) * P.rx * d, z = Math.sin(a) * P.rz * d; if ((Math.abs(x) < 1.7 && z > -1) || this.pads?.some((q) => Math.hypot(q[0] - x, q[1] - z) < 0.72)) continue; (this.pads ??= []).push([x, z]); n++; const R = 0.24 + r() * 0.16, t = r() * 6.28, y = 0.018 + n * 0.0006, sh = 0.85 + r() * 0.2; const c0 = g.v(x, y, z, 0, 1, 0, [0.36 * sh, 0.62 * sh, 0.30 * sh]); let last = null; for (let i = 0; i <= 13; i++) { const q = t + 0.24 + i / 13 * 5.8, w = R * (1 + 0.04 * Math.sin(i * 2.2)); const v = g.v(x + Math.cos(q) * w, y + 0.008, z + Math.sin(q) * w, Math.cos(q) * 0.2, 1, Math.sin(q) * 0.2, [0.50 * sh, 0.76 * sh, 0.36 * sh]); if (last !== null) g.i.push(c0, v, last); last = v; }
      if (n % 3 === 0) { const X = x + 0.06, Z = z + 0.05; for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 7; i++) { const q = i / 7 * 6.28 + ring * 0.45, l = ring ? 0.085 : 0.13, u = ring ? 0.12 : 0.07, w = 0.4; g.poly([[X, y + 0.03, Z, 0.9], [X + Math.cos(q - w) * l * 0.7, y + 0.03 + u * 0.6, Z + Math.sin(q - w) * l * 0.7], [X + Math.cos(q) * l, y + 0.03 + u, Z + Math.sin(q) * l, 1.05], [X + Math.cos(q + w) * l * 0.7, y + 0.03 + u * 0.6, Z + Math.sin(q + w) * l * 0.7]], [Math.cos(q) * 0.3, 0.9, Math.sin(q) * 0.3], ring ? [1, 0.93, 0.95] : [0.98, 0.72, 0.83], 4); } g.poly([0, 1, 2, 3, 4].map((i) => [X + Math.cos(i * 1.257) * 0.03, y + 0.08, Z + Math.sin(i * 1.257) * 0.03]), [0, 1, 0], [1, 0.82, 0.3], 4); } }
    const geo = g.geo(); this.lilyBase = geo; const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); const uBloom = (this.uBloom = { value: 1 }); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uBloom }); s.vertexShader = 'uniform float uTime,uWind,uBloom; attribute float aPart; attribute vec3 aMid;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float ph=floor(position.x*1.1)*2.1+floor(position.z*1.1)*1.7; transformed.y+=sin(uTime*1.1+ph)*.006; transformed.x+=sin(uTime*.5+ph)*.02; if(aPart>3.5) transformed.y-=(1.-uBloom)*.4; }`); }; m.customProgramCacheKey = () => 'land:lily';
    const q = (this.lily = new THREE.Mesh(geo, m)); q.position.set(P.x, WATER.pond, P.z); q.receiveShadow = true; q.renderOrder = 3; q.name = 'lilies'; this.group.add(q);
  }
  /** state: {full: sluice mended, ice 0..1, season} */
  set({ full, ice, season }) {
    this.full = full; L.uIce.value = ice; this.pondU.uFull.value = full ? 1 : 0; this.pond.position.y = full ? WATER.pond : -0.86; this.lily.visible = full && season !== 3 && !(ice > 0.5); this.uBloom.value = season === 1 || season === 0 ? 1 : 0;
    this.pondU.uDeep.value.set(['#3a93ad', '#2b86b0', '#4a8794', '#4d86a8'][season]); this.pondU.uShal.value.set(['#9ad9c4', '#86d6c8', '#b9c79a', '#a9cfe0'][season]); this.brookU.uDeep.value.set(['#3f95a4', '#338c9c', '#548a86', '#4d8caa'][season]); this.seaU.uDeep.value.set(['#3288b8', '#1f7fbc', '#3d7f9e', '#466f9c'][season]); this.seaU.uShal.value.set(['#93e0d4', '#7fe3d6', '#a3d3c0', '#a5cfdd'][season]);
  }
  /** Only draw the waters that could be in sight. */
  update(c) { this.brook.visible = c.x < -14; this.sea.visible = c.z > 38 && c.x > 50; this.group.children[3].visible = c.z > 60 && c.x > 70; this.pond.visible = c.x > 2 && c.x < 84 && c.z < 66; if (!this.pond.visible) this.lily.visible = false; else this.lily.visible = this.full && L.uIce.value < 0.5; }
}
