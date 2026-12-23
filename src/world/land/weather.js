// Everything that falls or drifts: rain and its splashes, snowflakes, petals, leaves and golden motes.
// Each is one draw call; the graphics chip moves the pieces in a box that travels with the camera.
import * as THREE from 'three';
import { U } from '../../gfx/kit.js';
import { rng, clamp } from '../../core/util.js';
import { L, GLSL, spriteUv } from './shared.js';

const C = (h) => new THREE.Color(h);
/** A cloud of little quads. n pieces; the shader gets aS (four random numbers) and `position` (corner -0.5..0.5). */
export function specks(key, n, { vert, frag, head = '', fHead = '', uniforms = {}, blend = THREE.NormalBlending, tex, seed = 3 }) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const r = rng(seed + key.length * 31), a = new Float32Array(n * 4); for (let i = 0; i < a.length; i++) a[i] = r(); g.setAttribute('aS', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: blend, fog: false, uniforms: { ...U, ...L, tSpr: { value: tex }, ...uniforms }, vertexShader: `${GLSL.uni} ${GLSL.mask} uniform float uTime,uWind; attribute vec4 aS; varying vec2 vU; varying float vA; varying vec3 vC,vP; ${head}
    vec3 right(){ return vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]); } vec3 upv(){ return vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); } float ground(vec2 p){ return texture2D(tHigh,maskUv(p)).r; }
    void main(){ vU=position.xy+.5; vA=1.; vC=vec3(1.); vec3 w; float on=1.; ${vert} vP=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); if(on<.5) gl_Position=vec4(2.,2.,2.,1.); }`,
  fragmentShader: `${GLSL.uni} uniform sampler2D tSpr; uniform float uTime; varying vec2 vU; varying float vA; varying vec3 vC,vP; ${fHead} void main(){ ${frag}
    #include <colorspace_fragment>
  }` }); m.customProgramCacheKey = () => 'land:specks:' + key; const q = new THREE.Mesh(g, m); q.frustumCulled = false; q.renderOrder = 8; q.name = key; q.visible = false; q.n = n; return q;
}
const uvOf = (id) => { const [x, y] = spriteUv(id); return `vec2(${x.toFixed(2)},${y.toFixed(2)})+vU*vec2(.25,.5)`; };

export class Weather {
  constructor(G, spr) {
    this.G = G; const g = (this.group = new THREE.Group()); g.name = 'weather'; const fogA = 'float fo=smoothstep(uFogA,uFogB,distance(cameraPosition,vP));';
    this.rain = specks('rain', 1100, { tex: spr, vert: `vec3 b=vec3(26.,15.,26.); vec3 v=vec3(uWind*3.4,-15.-4.*aS.y,uWind*1.2); vec3 q=vec3(aS.x*b.x,aS.z*b.y,aS.w*b.z)+v*uTime; vec3 o=uFocus+vec3(0.,5.,0.); w=o+mod(q-o+b*.5,b)-b*.5; if(w.y<ground(w.xz)) on=0.; vec3 d=normalize(v); w+=d*position.y*(.42+.3*aS.x)+right()*position.x*.014;`, frag: `float a=(1.-abs(vU.x*2.-1.))*smoothstep(0.,.35,vU.y)*.36; gl_FragColor=vec4(mix(uSkyH,vec3(1.),.45)*(uAmb+.2*uSunC)*1.05,a);` });
    this.splash = specks('splash', 230, { tex: spr, seed: 9, vert: `float sp=1.5+aS.z, t=fract(uTime*sp+aS.x*9.), cy=floor(uTime*sp+aS.x*9.); vec2 h=vec2(fract(sin(cy*12.9+aS.y*78.2)*43758.5),fract(sin(cy*39.3+aS.z*11.1)*24634.6)); vec2 p=uFocus.xz+(h-.5)*24.; float gd=ground(p); vec4 mk=texture2D(tMask,maskUv(p)); float hard=step(.45,max(mk.r,mk.g)); float R=(.05+.20*t)*(1.+.3*hard); w=vec3(p.x+position.x*R*2.,gd+.025,p.y+position.y*R*2.); vA=(1.-t)*(.30+.45*hard); if(gd<-.14) on=0.;`, frag: `float a=texture2D(tSpr,${uvOf('ring')}).a*vA; gl_FragColor=vec4(mix(uSkyH,vec3(1.),.5)*(uAmb+.2*uSunC),a);` });
    this.snow = specks('flakes', 1000, { tex: spr, seed: 5, vert: `vec3 b=vec3(28.,14.,28.); float fall=.75+.7*aS.y; vec3 q=vec3(aS.x*b.x+sin(uTime*(.5+aS.y)+aS.z*40.)*.7+uTime*uWind*1.7,aS.z*b.y-uTime*fall,aS.w*b.z+cos(uTime*(.4+aS.x)+aS.w*30.)*.6); vec3 o=uFocus+vec3(0.,4.5,0.); vec3 e=mod(q-o+b*.5,b)-b*.5; w=o+e; if(w.y<ground(w.xz)) on=0.; float a=uTime*(aS.y-.5)*2.+aS.x*6.; vec2 c=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy; vA=smoothstep(14.,9.,max(abs(e.x),abs(e.z)))*(.7+.3*aS.y)*smoothstep(1.5,3.5,distance(cameraPosition,w)); w+=(right()*c.x+upv()*c.y)*(.06+.095*aS.x*aS.x); vC=vec3(step(.6,aS.x));`, frag: `float a=mix(texture2D(tSpr,${uvOf('dot')}).a*1.25,texture2D(tSpr,${uvOf('flake')}).a,vC.x)*vA; if(a<.01) discard; ${fogA} gl_FragColor=vec4(min(vec3(1.),vec3(.97,.985,1.)*(uAmb*1.05+uSunC*.35)+.05),a*(1.-fo*.7));` });
    this.driftU = { uCa: { value: C('#fff') }, uCb: { value: C('#fff') }, uSort: { value: 0 } };
    this.drift = specks('drift', 150, { tex: spr, seed: 21, uniforms: this.driftU, head: 'uniform vec3 uCa,uCb; uniform float uSort; varying float vL;', fHead: 'uniform float uSort; varying float vL;', vert: `vec3 b=vec3(26.,7.,26.); float ph=aS.x*50.; float fall=uSort>1.5?-.05+.1*aS.y:.42+.35*aS.y; vec3 q=vec3(aS.x*b.x+uTime*(.35+uWind*3.1)*(.7+.6*aS.y)+sin(uTime*.9+ph)*.5,aS.z*b.y-uTime*fall+sin(uTime*1.3+ph)*.22,aS.w*b.z+uTime*uWind*.9+cos(uTime*.8+ph)*.5); vec3 o=uFocus+vec3(0.,2.6,0.); vec3 e=mod(q-o+b*.5,b)-b*.5; w=o+e; w.y=max(w.y,ground(w.xz)+.03); float s=(uSort>1.5?.075:uSort>.5?.15:.085)*(.75+.6*aS.y); float a=uTime*(1.2+aS.y*2.)+ph, t=uTime*(1.6+aS.x)+ph*2.; vec3 ax=vec3(cos(a),sin(t)*.5,sin(a)), ay=normalize(cross(ax,vec3(sin(t*.7),.4,cos(t*.7)))); if(uSort>1.5){ ax=right(); ay=upv(); } w+=(ax*position.x+ay*position.y)*s; vL=.82+.3*abs(sin(t)); vA=smoothstep(13.,9.,max(abs(e.x),abs(e.z))); vC=mix(uCa,uCb,step(.5,fract(aS.x*13.)));`, frag: `float a=(uSort>1.5?texture2D(tSpr,${uvOf('dot')}).a:uSort>.5?texture2D(tSpr,${uvOf('leaf')}).a:texture2D(tSpr,${uvOf('petal')}).a)*vA; if(a<.02) discard; ${fogA} gl_FragColor=vec4(vC*vL*(uAmb+uSunC*.55),a*(1.-fo));` });
    g.add(this.rain, this.splash, this.snow, this.drift); this.k = 1; this.thunder = 9; this.base = 0.2;
  }
  /** What drifts today. */
  dress(season, id) { const u = this.driftU, set = (s, a, b) => { u.uSort.value = s; u.uCa.value.set(a); u.uCb.value.set(b); }; if (id === 'haze') set(2, '#ffe9a8', '#fff6d2'); else if (season === 0) set(0, '#ffc4d6', '#ffe4ec'); else if (season === 1) set(2, '#fffdf2', '#fff7d4'); else set(1, '#e39a3c', '#c9502f'); this.base = { sun: [0.3, 0.12, 0.28, 0][season], breeze: 1, haze: 0.5, rain: season === 2 ? 0.2 : 0, storm: season === 2 ? 0.4 : 0, snow: 0, fog: 0.05 }[id] ?? 0.2; }
  update(dt, sky) {
    const G = this.G, q = sky.wx, k = 0.35 + 0.65 * this.k, set = (m, a) => { m.visible = a > 0.01; if (m.visible) m.geometry.instanceCount = Math.max(1, Math.round(m.n * clamp(a * k))); };
    set(this.rain, q.rain); set(this.splash, q.rain); set(this.snow, q.snow); set(this.drift, this.base * (G.state.settings.calm ? 0.4 : 1)); L.uRain.value = q.rain;
    // soft lightning, then thunder a little later
    if (sky.id === 'storm' && q.rain > 0.5) { this.thunder -= dt; if (this.thunder < 0) { this.thunder = 11 + Math.random() * 14; const out = G.world.loc === 'out'; if (out) sky.flash = G.state.settings.calm ? 0.25 : 1; G.sched.after(1.1 + Math.random() * 1.6, () => G.audio.sfx('thunder', { vol: out ? 0.6 : 0.35 })); } }
  }
}
