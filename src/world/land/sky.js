// Sun, moon, sky and the colour of the air. One dome, one shadow-casting light, one soft sky light.
import * as THREE from 'three';
import { U } from '../../gfx/kit.js';
import { clamp, lerp, smooth, damp, hash01 } from '../../core/util.js';
import { L, GLSL } from './shared.js';

const C = (h) => new THREE.Color(h);
const set = (top, hor, sun, sunI, sky, gnd, hemi) => ({ top: C(top), hor: C(hor), sun: C(sun), sunI, sky: C(sky), gnd: C(gnd), hemi });
/** For each season: the middle of the day and the golden hour. Dawn, dusk and night are tinted from these. */
const DAY = [
  { noon: set('#7fc8ee', '#cfeaf3', '#fff2d2', 2.35, '#dcefff', '#bcd69a', 1.72), gold: set('#a9c5e4', '#ffdcb8', '#ffcb8c', 2.75, '#e8dcf0', '#d4b98a', 1.6) },
  { noon: set('#4fb4ea', '#b4e2f6', '#fff0c4', 2.6, '#d2ecff', '#a8d080', 1.62), gold: set('#8fb6e6', '#ffd39a', '#ffc27a', 3.05, '#f0dcd8', '#d6b98a', 1.62) },
  { noon: set('#9cc9e2', '#f4dfb4', '#ffe6b4', 2.3, '#f3ead8', '#dcae72', 1.6), gold: set('#b9b3cf', '#ffc68c', '#ffb872', 2.7, '#f0d6c6', '#d2a478', 1.5) },
  { noon: set('#9fc4e6', '#dfeaf5', '#fff0dc', 1.75, '#dbe8fb', '#cfdcf0', 1.72), gold: set('#8f9fd0', '#ffd6c0', '#ffc8a2', 1.95, '#cfd4f2', '#c7c4dc', 1.4) },
];
const DAWN = [set('#9fb2dd', '#ffd9cf', '#ffd2b4', 1.85, '#dcdcf4', '#c2bfa8', 1.62), set('#9db6e2', '#ffdcc0', '#ffd0a8', 1.95, '#dedef4', '#c4be98', 1.6), set('#a7aed2', '#ffd2b4', '#ffc69c', 1.8, '#e0d6e4', '#c8ae90', 1.55), set('#8595c8', '#f3cfd6', '#ffc6b8', 1.05, '#c4cdf0', '#b6bcd8', 1.35)];
const DUSK = [set('#4d63ab', '#d9a9c4', '#c9a0c8', 0.7, '#a9b0e8', '#8e88b0', 1.42), set('#4668b4', '#e9ad9f', '#d6a0a8', 0.75, '#aab6ec', '#8f8aac', 1.42), set('#5a5f9f', '#e59f86', '#d49a90', 0.7, '#b0aadc', '#96849c', 1.38), set('#4b5d8c', '#8f9fd2', '#a9b2e6', 0.65, '#9fb2ea', '#8c9acb', 1.5)];
const NIGHT = [set('#16275c', '#3b5698', '#b4c8ff', 1.12, '#6f8be0', '#4a5f9e', 1.55), set('#132a66', '#3a60a8', '#b8ccff', 1.16, '#6f92e6', '#4a68a2', 1.6), set('#1b2456', '#4a558f', '#bcc6fa', 1.1, '#7a88d6', '#565e98', 1.55), set('#1a2c5e', '#506cab', '#c4d4ff', 1.16, '#7c97e2', '#5f74b4', 1.36)];
const GREY = set('#8fa3b4', '#c3ced6', '#e6edf2', 1.0, '#d3dfe8', '#aab4a8', 1.72), STORM = set('#5d6c86', '#8f9fb2', '#c6d2e4', 0.8, '#aebccf', '#87928c', 1.6), SNOWY = set('#a9b9d2', '#dde6f0', '#eef3fb', 1.05, '#dfe8f6', '#cfd9ea', 1.8), MIST = set('#b9c9d8', '#dfe7ec', '#f4f1ea', 1.0, '#e2e9ef', '#c8cfd0', 1.72), HAZE = set('#9cc6dc', '#ffe6bb', '#ffe2a6', 2.35, '#fbeed2', '#d9c287', 1.66);
/** What each kind of weather does: [paint, how much, shadow strength, clouds, fog start, fog end, wind] */
const WX = { sun: [null, 0, 1, 0.42, 46, 172, 0.28], breeze: [null, 0, 0.95, 0.75, 46, 172, 0.95], haze: [HAZE, 0.62, 0.72, 0.15, 20, 122, 0.12], rain: [GREY, 0.8, 0.22, 1, 24, 112, 0.5], storm: [STORM, 0.88, 0.14, 1, 20, 96, 1], snow: [SNOWY, 0.76, 0.3, 0.95, 20, 92, 0.34], fog: [MIST, 0.82, 0.2, 0.9, 7, 52, 0.08] };
const SUNSET = [19.5, 20, 18.5, 17.5];
const cur = set('#fff', '#fff', '#fff', 1, '#fff', '#fff', 1), tmp = set('#fff', '#fff', '#fff', 1, '#fff', '#fff', 1);
const mixIn = (a, b, t) => { if (t <= 0) return; for (const k of ['top', 'hor', 'sun', 'sky', 'gnd']) a[k].lerp(b[k], t); a.sunI = lerp(a.sunI, b.sunI, t); a.hemi = lerp(a.hemi, b.hemi, t); };
const copy = (a, b) => { for (const k of ['top', 'hor', 'sun', 'sky', 'gnd']) a[k].copy(b[k]); a.sunI = b.sunI; a.hemi = b.hemi; };
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), UP = new THREE.Vector3(0, 1, 0);
const LAMP = [C('#fff0d8'), C('#ffd9a6'), C('#fff6e8'), C('#e9c9b0'), C('#d9b99a'), C('#a8806c')], FLASH = C('#e8ecff'), WOODSKY = ['#d2f0cc', '#d2f0cc', '#f0dcb0', '#d4e0f8'].map(C), WOODFOG = ['#b9dcae', '#8fc48c', '#e0b878', '#c3d2e8'].map(C);
const CAVE = C('#54433d'), CAVE_N = C('#2f2838');

export class Sky {
  constructor(G) {
    this.G = G; const sun = (this.sun = new THREE.DirectionalLight(0xffffff, 2)), hemi = (this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.6)); sun.castShadow = true; sun.shadow.normalBias = 0.045; sun.shadow.bias = -0.0004; sun.shadow.radius = 2.2; G.scene.add(sun, sun.target, hemi);
    this.indoor = false; this.wx = { grey: 0, shadow: 1, cloud: 0.4, fa: 46, fb: 172, wind: 0.3, rain: 0, snow: 0, haze: 0, fog: 0, bow: 0 }; this.flash = 0; this.dir = new THREE.Vector3(0.4, 0.8, 0.3); this.moonDir = new THREE.Vector3(); this.tint = new THREE.Color(1, 1, 1); this.place = 0; this.colours = cur;
    G.scene.fog = new THREE.Fog('#bfe6f5', 46, 172); G.scene.background = new THREE.Color('#bfe6f5'); this.dome = this._dome(); G.world.out.add(this.dome);
  }
  shadowSize(px) { const s = this.sun.shadow, R = (this.R = px >= 1024 ? 21 : 16); if (s.mapSize.x !== px) { s.mapSize.set(px, px); s.map?.dispose(); s.map = null; } const c = s.camera; c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 80; c.updateProjectionMatrix(); }
  _dome() {
    this.dU = { uMoon: { value: new THREE.Vector3(0, 1, 0) }, uSunV: { value: new THREE.Vector3(0, 1, 0) }, uPhase: { value: 0 }, uSunCol: { value: C('#fff3cf') }, uBow: { value: 0 }, uSeaDir: { value: 0 }, uHill: { value: C('#88b070') }, uHill2: { value: C('#a9c6b8') }, uTime: U.uTime, uSnow: U.uSnow };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { ...L, ...this.dU }, vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `
      ${GLSL.uni} uniform vec3 uMoon,uSunV,uSunCol,uHill,uHill2; uniform float uPhase,uBow,uSeaDir,uTime,uSnow; varying vec3 vD;
      float h2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 d=normalize(vD); float up=d.y; vec3 c=mix(uSkyH,uSkyT,smoothstep(-.02,.42,pow(max(up,0.),.72)));
        float sd=max(dot(d,uSunV),0.); c+=uSunCol*(pow(sd,900.)*1.6+pow(sd,24.)*.22+pow(sd,5.)*.10)*uDay*(1.-uCloud*.55);
        // stars and moon
        if(uStars>.01&&up>0.){ vec2 q=d.xz/(up+.55)*46.; vec2 id=floor(q); float r=h2(id); vec2 o=fract(q)-.5-(vec2(h2(id+7.),h2(id+13.))-.5)*.7; float tw=.65+.35*sin(uTime*(1.+r*3.)+r*40.); float st=smoothstep(.09+.05*r,0.,length(o))*step(.80,r)*tw; c+=mix(vec3(.8,.88,1.),vec3(1.,.9,.7),h2(id+3.))*st*uStars*smoothstep(0.,.22,up);
          float mw=texture2D(tDab,d.xz/(up+.6)*.35+.2).g; c+=vec3(.10,.13,.24)*uStars*smoothstep(.45,.8,mw)*smoothstep(.45,.0,abs(d.x*.7+d.z*.5-.1)); }
        { vec3 mx=normalize(cross(uMoon,vec3(.02,1.,.05))), my=cross(mx,uMoon); vec2 q=vec2(dot(d,mx),dot(d,my))/.062; float r=length(q); if(dot(d,uMoon)>0.&&uStars>.01){ float disk=smoothstep(1.,.93,r); float z=sqrt(max(0.,1.-r*r)); float ph=uPhase*6.2832; vec3 sl=vec3(sin(ph),0.,-cos(ph)); float lit=smoothstep(-.06,.12,dot(vec3(q,z),sl)); float crat=texture2D(tDab,q*.16+.5).g; vec3 mc=mix(vec3(.24,.30,.52),mix(vec3(.93,.92,.86),vec3(1.,.985,.93),crat),lit); c=mix(c,mc,disk*uStars*(1.-uCloud*.6)); c+=vec3(.55,.65,.95)*exp(-r*.55)*.32*uStars*(.35+.65*lit)*(1.-uCloud*.5); } }
        // painted clouds
        if(up>.0){ vec2 q=d.xz/(up+.16); float n=texture2D(tDab,q*.055+vec2(uTime*.0009,0.)).g*.62+texture2D(tDab,q*.16+vec2(uTime*.0013,.3)).g*.38; float cv=smoothstep(.62-.36*uCloud,.80-.28*uCloud,n)*smoothstep(.0,.13,up); float lit=texture2D(tDab,q*.055+uSunV.xz*.012+vec2(uTime*.0009,0.)).g; vec3 cc=mix(uSkyH*1.03+.02,mix(vec3(1.),uSkyH,.35),clamp(.55+(n-lit)*5.,0.,1.)); cc=mix(uSkyT*1.5+.02,cc,uDay*.85+.15); c=mix(c,cc,cv*(.86-.25*uStars)); }
        // northern lights
        if(uAurora>.01&&up>.0){ vec2 q=d.xz/(up+.25); float w=texture2D(tDab,vec2(q.x*.10+uTime*.003,q.y*.02)).g; float band=0.; for(int i=0;i<3;i++){ float f=float(i); float y=q.y*.5+f*.55+.9+(w-.5)*2.4+.25*sin(q.x*1.7+uTime*.12+f); band+=exp(-y*y*9.)*(.65+.35*texture2D(tDab,vec2(q.x*.9+f*.3+uTime*.01,.2)).r); } vec3 ac=mix(vec3(.22,.95,.62),vec3(.55,.35,.95),smoothstep(.15,.75,up+.2*w)); c+=ac*band*uAurora*.62*smoothstep(.0,.2,up); }
        // hills behind the hills
        { float a=atan(d.x,-d.z); float sea=smoothstep(.25,.75,uSeaDir)*smoothstep(1.35,.95,abs(abs(a)-3.14159)); float n1=texture2D(tDab,vec2(a*.18,.11)).g, n2=texture2D(tDab,vec2(a*.42,.61)).g, tr=texture2D(tDab,vec2(a*3.4,.33)).g; float r1=.015+.115*n1, r2=.0+.075*n2+.012*tr; r1=mix(r1,-.03,sea); r2=mix(r2,-.05,sea); vec3 far1=mix(uSkyH,uHill2,.42), far2=mix(uSkyH,uHill,.62); c=mix(c,far1,smoothstep(.004,-.004,up-r1)); c=mix(c,far2,smoothstep(.004,-.004,up-r2)); c=mix(c,uFogC,smoothstep(.035,-.03,up)); }
        if(uBow>.01){ float an=acos(clamp(dot(d,-uSunV),-1.,1.)); float b=(an-.70)/.055; if(b>0.&&b<1.){ vec3 rb=clamp(abs(mod((1.-b)*4.6+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); c+=rb*uBow*.32*sin(b*3.1416)*smoothstep(-.02,.06,up); } }
        c+=vec3(.75,.8,1.)*uFlash*.55; gl_FragColor=vec4(c,1.); 
        #include <colorspace_fragment>
      }` });
    const q = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), m); q.frustumCulled = false; q.renderOrder = 60; q.name = 'sky'; return q;
  }
  /** Weather settles towards today's, faster when the day has just begun. */
  weather(id, rain, dt, now) {
    const w = WX[id] || WX.sun, k = now ? 1 : 1 - Math.exp(-dt * 0.5), q = this.wx, wet = id === 'rain' || id === 'storm'; const calm = wet ? rain : 1; // the rain may pause
    const go = (n, v) => { q[n] += (v - q[n]) * k; }; go('grey', w[1] * (wet ? 0.25 + 0.75 * calm : 1)); go('shadow', wet ? lerp(0.85, w[2], calm) : w[2]); go('cloud', wet ? lerp(0.6, w[3], calm) : w[3]); go('fa', wet ? lerp(40, w[4], calm) : w[4]); go('fb', wet ? lerp(160, w[5], calm) : w[5]); go('wind', w[6]); go('rain', wet ? rain : 0); go('snow', id === 'snow' ? 1 : 0); go('haze', id === 'haze' ? 1 : 0); go('fog', id === 'fog' ? 1 : 0);
    if (w[0] && this.paintOf !== w[0]) this.paintOf = w[0]; this.id = id;
  }
  update(dt) {
    const G = this.G, T = G.time, h = T.min / 60, s = T.season, d = T.dark, q = this.wx, st = SUNSET[s], dawn = h < 9 || h > 27.5; const D = DAY[s];
    // --- colours of the hour
    copy(cur, D.noon); const m = h < 10 ? 1 - smooth((h - 6.6) / 2.8) : 0; mixIn(cur, DAWN[s], m * 0.8); if (h < 27) mixIn(cur, D.gold, smooth((h - (st - 2.6)) / 2.1)); if (this.paintOf) mixIn(cur, this.paintOf, q.grey * (1 - d * 0.55));
    if (dawn) { mixIn(cur, DAWN[s], smooth(d * 2.2)); mixIn(cur, NIGHT[s], smooth(d * 1.8 - 0.72)); } else { mixIn(cur, DUSK[s], smooth(d * 2.4)); mixIn(cur, NIGHT[s], smooth(d * 1.9 - 0.75)); }
    if (d > 0.5 && this.paintOf) { cur.hor.lerp(cur.top, q.grey * 0.25 * d); }
    // --- where the sun and moon stand (they move in small steps so that shadows keep still)
    const hh = Math.floor(T.min / 2) / 30, f = clamp((hh - 5.2) / (st + 1.7 - 5.2), 0.02, 0.98), high = [0.86, 0.98, 0.76, 0.6][s]; const A = Math.PI * f; v1.set(Math.cos(A) * 0.92, 0.30 + Math.sin(A) * high, 0.30 + Math.sin(A) * 0.34).normalize();
    const nh = hh < 12 ? hh + 24 : hh, nf = clamp((nh - st - 0.4) / (30.6 - st - 0.4), 0.02, 0.98); v2.set(Math.cos(Math.PI * nf) * 0.75, 0.66 + 0.25 * Math.sin(Math.PI * nf), 0.42).normalize(); this.dU.uSunV.value.set(v1.x, v1.y - 0.32 - 0.25 * d, v1.z).normalize(); this.dU.uMoon.value.set(Math.cos(Math.PI * nf) * 0.9, 0.16 + 0.42 * Math.sin(Math.PI * nf), -0.75).normalize();
    const moon = d > 0.52; this.dir.copy(moon ? v2 : v1); const cross = clamp(Math.abs(d - 0.52) / 0.3, 0, 1); const dos = T.dayOfSeason; this.dU.uPhase.value = ((dos - 13.5 + 14) % 14) / 14; const full = 0.5 + 0.5 * Math.cos(this.dU.uPhase.value * 6.2832);
    let sunI = cur.sunI * (0.25 + 0.75 * cross) * (moon ? 0.82 + 0.3 * full : 1), hemi = cur.hemi;
    // --- the wood is green and dim, with light that finds its way down
    const inWood = clamp((-9 - G.cam.pos.x) / 7) * (G.world.loc === 'out' ? 1 : 0); this.place += (inWood - this.place) * Math.min(1, dt * 1.5); const wd = this.place;
    L.uDay.value = 1 - d; L.uStars.value = smooth((d - 0.45) / 0.5) * (1 - q.grey * 0.85); L.uCloud.value = q.cloud; U.uNight.value = d; L.uHaze.value = q.haze * (1 - d); L.uSkyT.value.copy(cur.top); L.uSkyH.value.copy(cur.hor);
    const au = s === 3 && q.grey < 0.4 && hash01(G.state.seed, 'aurora', T.day) < 0.6 ? smooth((d - 0.75) / 0.25) * (h < 28 ? 1 : 0) : 0; L.uAurora.value = damp(L.uAurora.value, au, 0.8, dt);
    // --- lights
    this.flash = Math.max(0, this.flash - dt * 1.7); const fl = smooth(this.flash); L.uFlash.value = fl; const sun = this.sun, hem = this.hemi;
    if (this.indoor) {
      const lamp = d; sun.color.copy(LAMP[0]).lerp(LAMP[1], lamp); sun.intensity = lerp(1.55, 0.95, lamp); hem.color.copy(LAMP[2]).lerp(LAMP[3], lamp); hem.groundColor.copy(LAMP[4]).lerp(LAMP[5], lamp); hem.intensity = lerp(1.85, 1.5, lamp); this.dir.set(0.42, 1, 0.55).normalize(); sun.shadow.intensity = 0.7; G.scene.background.copy(CAVE).lerp(CAVE_N, d); G.scene.fog.near = 200; G.scene.fog.far = 400; G.scene.fog.color.copy(G.scene.background);
    } else {
      sun.color.copy(cur.sun); sun.intensity = sunI * (1 - 0.16 * wd); hem.color.copy(cur.sky); hem.groundColor.copy(cur.gnd); if (wd > 0.01) { hem.color.lerp(_w.copy(WOODSKY[s]).multiply(cur.sky).multiplyScalar(1.08), wd * 0.6); } hem.intensity = hemi * (1 - 0.05 * wd) * (1 + 0.55 * fl); if (L.uAurora.value > 0.01) { const t = 0.5 + 0.5 * Math.sin(U.uTime.value * 0.16); hem.color.lerp(v3c(0.45 + 0.35 * t, 0.95 - 0.3 * t, 0.85), L.uAurora.value * 0.22); }
      sun.shadow.intensity = lerp(0.12, 0.86, q.shadow) * (0.3 + 0.7 * cross) * (moon ? 0.7 : 1);
      const fc = G.scene.fog.color.copy(cur.hor); if (wd > 0.01) fc.lerp(_w.copy(WOODFOG[s]).multiplyScalar(lerp(1, 0.34, d)), wd * 0.42 * (1 - 0.5 * q.grey)); if (d > 0.3) fc.lerp(cur.top, 0.18 * d); fc.lerp(FLASH, fl * 0.35); G.scene.fog.near = lerp(q.fa, q.fa * 0.62, wd) * lerp(1, 0.8, d) - 4 * m; G.scene.fog.far = lerp(q.fb, Math.min(q.fb, 105), wd) * lerp(1, 0.86, d) - 22 * m; G.scene.background.copy(fc);
      L.uFogC.value.copy(fc); L.uFogA.value = G.scene.fog.near; L.uFogB.value = G.scene.fog.far;
      this.dU.uHill.value.set(['#8fbf6e', '#5fa860', '#c98f4a', '#c9d6ea'][s]).multiplyScalar(lerp(1, 0.22, d)); this.dU.uHill2.value.set(['#a9cfb0', '#86bcaa', '#c9a88a', '#b9c8e4'][s]).multiplyScalar(lerp(1, 0.26, d)); this.dU.uSunCol.value.copy(cur.sun); const cp = G.camera.position; this.dU.uSeaDir.value = clamp((cp.z - 56) / 26) * clamp((cp.x - 60) / 24);
    }
    // plain copies for the shaders that do their own lighting (three divides light by pi)
    L.uSunC.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI); L.uAmb.value.copy(hem.color).multiplyScalar(hem.intensity / Math.PI); L.uAmb2.value.copy(hem.groundColor).multiplyScalar(hem.intensity / Math.PI); L.uSunDir.value.copy(this.dir);
    this._follow();
  }
  /** Keep the shadow map round the bears, moving in whole texels so edges do not crawl. */
  _follow() {
    const G = this.G, c = G.cam, t = c.taken || { x: c.pos.x, y: c.pos.y, z: c.pos.z, yaw: c.yaw, dist: c.dist }, ahead = this.indoor ? 0 : Math.min(5, t.dist * 0.4); v3.set(t.x - Math.sin(t.yaw) * ahead, this.indoor ? t.y : 0, t.z - Math.cos(t.yaw) * ahead);
    m4.lookAt(this.dir, v2.set(0, 0, 0), UP); const e = m4.elements, tx = (2 * this.R) / this.sun.shadow.mapSize.x; let a = v3.x * e[0] + v3.y * e[1] + v3.z * e[2], b = v3.x * e[4] + v3.y * e[5] + v3.z * e[6]; const cc = v3.x * e[8] + v3.y * e[9] + v3.z * e[10]; a = Math.round(a / tx) * tx; b = Math.round(b / tx) * tx;
    v3.set(e[0] * a + e[4] * b + e[8] * cc, e[1] * a + e[5] * b + e[9] * cc, e[2] * a + e[6] * b + e[10] * cc); this.sun.target.position.copy(v3); this.sun.position.copy(v3).addScaledVector(this.dir, 40); this.sun.target.updateMatrixWorld();
  }
}
const _c = new THREE.Color(), _w = new THREE.Color(); const v3c = (r, g, b) => _c.setRGB(r, g, b);
