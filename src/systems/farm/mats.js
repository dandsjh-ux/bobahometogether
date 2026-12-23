// Materials of the farm: plants that sway and take the season's colour, petals tinted per copy, soil, soft tile marks, tree tops that can fade.
import * as THREE from 'three';
import { patch } from '../../gfx/kit.js';
import { soilMat, spray } from './earth.js';

// Same movement as MAT.sway, plus parting round the bear. soft: how strongly.
const SWAY = (soft = 1) => `{ vec4 o = vec4(0.,0.,0.,1.);
  #ifdef USE_INSTANCING
    o = instanceMatrix*o;
  #endif
  o = modelMatrix*o; float h = max(position.y,0.); float k = h*h*.2+h*.05;
  float g = sin(uTime*1.7+o.x*.35+o.z*.5)+.5*sin(uTime*3.1+o.x*.9);
  transformed.x += g*k*(.12+.5*uWind)*${soft.toFixed(2)}; transformed.z += .6*g*k*(.1+.35*uWind)*${soft.toFixed(2)};
  vec2 d = o.xz-uBear.xz; float q = 1.-smoothstep(.1,uBear.w,length(d)); transformed.xz += normalize(d+vec2(.001))*q*min(h,.6)*.55*${soft.toFixed(2)}; transformed.y -= q*h*.22*${soft.toFixed(2)}; }`;
// Green things turn amber in autumn and dusty blue-green in winter. Anything that is not green keeps its colour.
const SEASON = `{ vec3 c0 = diffuseColor.rgb; float lum = dot(c0, vec3(.3,.6,.1)); float gr = smoothstep(.0,.08, c0.g-max(c0.r*1.02,c0.b));
  vec3 summer = c0*vec3(.72,.93,.72); vec3 autumn = vec3(.95,.55,.16)*(lum*1.7+.02); vec3 winter = vec3(.66,.72,.62)*(lum*1.35+.03);
  vec3 t = c0; t = mix(t, summer, clamp(1.-abs(uSeason-1.),0.,1.)); t = mix(t, autumn, clamp(1.-abs(uSeason-2.),0.,1.)); t = mix(t, winter, clamp(1.-abs(uSeason-3.),0.,1.));
  diffuseColor.rgb = mix(c0, t, gr*.85); }\n`;
const SNOWDUST = (k) => `{ float sn2 = uSnow*smoothstep(.35,.9,normalize(vWN).y)*${k.toFixed(2)}; diffuseColor.rgb = mix(diffuseColor.rgb*(1.-.18*uWet), vec3(.95,.97,1.), sn2); }\n`;
/** Thin leaves look best lit the same from both sides. */
const thin = (mat) => { const old = mat.onBeforeCompile, k = mat.customProgramCacheKey(); mat.onBeforeCompile = (s) => { old(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal); nonPerturbedNormal = normal;'); }; mat.customProgramCacheKey = () => k + 't'; return mat; };
const lam = (o = {}) => new THREE.MeshLambertMaterial({ vertexColors: true, ...o });
/** Copies whose vertex colour is magenta (s,0,s) take the copy's own colour. */
function keyTint(mat, name) {
  const old = mat.onBeforeCompile; mat.onBeforeCompile = (s) => {
    old(s); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `vColor = vec4(1.);
      #ifdef USE_COLOR
        vColor.rgb = color.rgb;
      #endif
      #ifdef USE_INSTANCING_COLOR
        if (color.g < .004 && color.r > .02) vColor.rgb = instanceColor.rgb*(color.r*1.05);
      #endif`);
  }; const k = mat.customProgramCacheKey(); mat.customProgramCacheKey = () => k + name; return mat;
}
let LEAFY, LEAFYFAR, SOIL;
const bushMat = (cut) => thin(patch(lam({ map: spray(), alphaTest: cut ? 0.42 : 0 }), { key: 'fleafy' + (cut ? 1 : 0), vert: SWAY(0.3), snow: false, frag: SEASON + 'diffuseColor.rgb *= mix(vec3(1.), vec3(.8,.56,.5), clamp(1.-abs(uSeason-2.),0.,1.));\n' + SNOWDUST(0.9) }));
export const FM = {
  /** Wild plants: long grass, brambles, leaves. */
  wild: thin(patch(lam({ side: THREE.DoubleSide }), { key: 'fwild', vert: SWAY(1), snow: false, frag: SEASON + SNOWDUST(0.7) })),
  /** Stiff things with leaves on: bramble arches, mossy logs, hedgy bits. */
  stiff: thin(patch(lam({ side: THREE.DoubleSide }), { key: 'fstiff', vert: SWAY(0.25), snow: false, frag: SEASON + SNOWDUST(0.95) })),
  /** Stones, logs and walls with moss on: greens follow the season, nothing moves. */
  solid: patch(lam(), { key: 'fsolid', snow: false, frag: SEASON + SNOWDUST(0.95) }),
  /** Crops: they belong to their season, so no season colour. */
  crop: thin(patch(lam({ side: THREE.DoubleSide }), { key: 'fcrop', vert: SWAY(0.8), snow: false, frag: SNOWDUST(0.3) })),
  flower: keyTint(thin(patch(lam({ side: THREE.DoubleSide }), { key: 'fflower', vert: SWAY(0.9), snow: false, frag: SNOWDUST(0.35) })), 'k'),
  /** Brambles: stiff canes and flat leaf cards cut out of a small picture. Made on first use, as it paints the picture. */
  get leafy() { return (LEAFY ??= bushMat(true)); },
  /** The same for bushes further off: painted leaves only, nothing to cut out, so hidden parts cost nothing. */
  get leafyFar() { return (LEAFYFAR ??= bushMat(false)); },
  /** Tilled earth: furrows, crumbs and ragged edges, see earth.js. */
  get soil() { return (SOIL ??= soilMat()); },
  chip: patch(lam(), { key: 'fchip', snow: false }),
};
/** Tree tops: the copy's red channel is how solid it is, so trees between camera and bear can melt away. */
FM.canopy = patch(lam({ side: THREE.DoubleSide }), { key: 'fcanopy', vert: SWAY(0.35), snow: false, fragHead: 'varying float vFade;\n', vertHead: 'varying float vFade;\n', frag: `{ vec2 q = floor(mod(gl_FragCoord.xy,4.)); float b = mod(q.x*5.+q.y*7.+q.x*q.y*3., 16.)/16.; if (b > vFade*1.02-.01) discard; }` + SNOWDUST(1) });
{ const old = FM.canopy.onBeforeCompile; FM.canopy.onBeforeCompile = (s) => { old(s); s.vertexShader = s.vertexShader.replace('#include <color_vertex>', `vColor = vec4(1.); vFade = 1.;
    #ifdef USE_COLOR
      vColor.rgb = color.rgb;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vFade = instanceColor.r;
    #endif`); }; }
/** Soft rounded squares on the ground that show which tiles are chosen. */
export const markMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
  vertexShader: 'varying vec2 vUv; varying vec3 vC; void main(){ vUv=uv; vC=instanceColor; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 vUv; varying vec3 vC; uniform float t; void main(){ vec2 p=abs(vUv-.5)*2.; float r=.34; vec2 q=max(p-(1.-r-.08),0.); float d=length(q)-r; float a=smoothstep(.02,-.05,d); float e=smoothstep(-.2,-.06,d);
    float dash=smoothstep(.35,.5,abs(fract((atan(vUv.y-.5,vUv.x-.5)/6.2832)*12.+t*.35)-.5)*2.); gl_FragColor=vec4(mix(vC,vec3(1.),e*dash*.85), a*(.34+e*(.25+.4*dash)));
    #include <colorspace_fragment>
  }`,
});
