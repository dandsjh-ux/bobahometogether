// Shading for everything alive: shell fur, painted skin, faces and cloth. Light and shadow are worked out per vertex, so many fur layers stay cheap.
import * as THREE from 'three';
import { U } from '../kit.js';
import { rng } from '../../core/util.js';

// ---------------------------------------------------------------- light, shared by all materials here
export const LIGHT_VERT = /* glsl */`
#include <common>
#include <fog_pars_vertex>
uniform vec3 ambientLightColor; uniform bool receiveShadow;
#if NUM_DIR_LIGHTS > 0
  struct DirectionalLight { vec3 direction; vec3 color; }; uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
#endif
#if NUM_SUN_LIGHTS > 0
  struct SunLight { vec3 direction; vec3 color; }; uniform SunLight sunLights[NUM_SUN_LIGHTS];
#endif
#if NUM_POINT_LIGHTS > 0
  struct PointLight { vec3 position; vec3 color; float distance; float decay; }; uniform PointLight pointLights[NUM_POINT_LIGHTS];
#endif
#if NUM_SPOT_LIGHTS > 0
  struct SpotLight { vec3 position; vec3 direction; vec3 color; float distance; float decay; float coneCos; float penumbraCos; }; uniform SpotLight spotLights[NUM_SPOT_LIGHTS];
#endif
#if NUM_HEMI_LIGHTS > 0
  struct HemisphereLight { vec3 direction; vec3 skyColor; vec3 groundColor; }; uniform HemisphereLight hemisphereLights[NUM_HEMI_LIGHTS];
#endif
#ifdef USE_SHADOWMAP
  #if defined( SHADOWMAP_TYPE_PCF )
    #define SHMAP sampler2DShadow
    float shTap(sampler2DShadow m, vec3 c) { return texture(m, c); }
  #else
    #define SHMAP sampler2D
    float shTap(sampler2D m, vec3 c) { return step(c.z, textureLod(m, c.xy, 0.).r); }
  #endif
  float shade4(SHMAP m, vec2 size, float bias, vec4 c) {
    c.xyz /= c.w; c.z += bias - .0006; if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
    vec2 e = 1.1 / size; return .25 * (shTap(m, vec3(c.xy + vec2(e.x, e.y * .4), c.z)) + shTap(m, vec3(c.xy + vec2(-e.x, -e.y * .4), c.z)) + shTap(m, vec3(c.xy + vec2(-e.x * .4, e.y), c.z)) + shTap(m, vec3(c.xy + vec2(e.x * .4, -e.y), c.z)));
  }
  #if NUM_DIR_LIGHT_SHADOWS > 0
    uniform mat4 directionalShadowMatrix[NUM_DIR_LIGHT_SHADOWS]; uniform SHMAP directionalShadowMap[NUM_DIR_LIGHT_SHADOWS];
    struct DirectionalLightShadow { float shadowIntensity; float shadowBias; float shadowNormalBias; float shadowRadius; vec2 shadowMapSize; }; uniform DirectionalLightShadow directionalLightShadows[NUM_DIR_LIGHT_SHADOWS];
  #endif
  #if NUM_SUN_LIGHT_SHADOWS > 0
    uniform mat4 sunShadowMatrix[NUM_SUN_LIGHT_SHADOWS * 2]; uniform vec4 sunShadowCascade[NUM_SUN_LIGHT_SHADOWS * 2]; uniform SHMAP sunShadowMap[NUM_SUN_LIGHT_SHADOWS];
    struct SunLightShadow { float shadowIntensity; float shadowBias; float shadowNormalBias; float shadowRadius; vec2 shadowMapSize; }; uniform SunLightShadow sunLightShadows[NUM_SUN_LIGHT_SHADOWS];
  #endif
#endif
float wrapDot(vec3 n, vec3 l, float w) { float d = (dot(n, l) + w) / (1. + w); return max(d, 0.); }
/** Light arriving at a point. n in view space. back gets the light coming from behind, for a glow through the fur edge. */
vec3 arrive(vec3 wpos, vec3 mv, vec3 n, float w, out vec3 back) {
  vec3 e = ambientLightColor; back = vec3(0.); vec3 vdir = normalize(-mv);
  #if NUM_HEMI_LIGHTS > 0
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_HEMI_LIGHTS; i++) { e += mix(hemisphereLights[i].groundColor, hemisphereLights[i].skyColor, .5 * dot(n, hemisphereLights[i].direction) + .5); }
    #pragma unroll_loop_end
  #endif
  #if NUM_DIR_LIGHTS > 0
    float sh; vec3 wn = normalize((vec4(n, 0.) * viewMatrix).xyz);
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
      sh = 1.;
      #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS)
        if (receiveShadow) sh = mix(1., shade4(directionalShadowMap[i], directionalLightShadows[i].shadowMapSize, directionalLightShadows[i].shadowBias, directionalShadowMatrix[i] * vec4(wpos + wn * (directionalLightShadows[i].shadowNormalBias + .03), 1.)), directionalLightShadows[i].shadowIntensity);
      #endif
      e += directionalLights[i].color * wrapDot(n, directionalLights[i].direction, w) * sh; back += directionalLights[i].color * pow(max(dot(-directionalLights[i].direction, vdir), 0.), 3.) * mix(.35, 1., sh);
    }
    #pragma unroll_loop_end
  #endif
  #if NUM_SUN_LIGHTS > 0
    float ss; vec3 wn2 = normalize((vec4(n, 0.) * viewMatrix).xyz);
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_SUN_LIGHTS; i++) {
      ss = 1.;
      #if defined(USE_SHADOWMAP) && (UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS)
        if (receiveShadow) { int cc = -mv.z < sunShadowCascade[i * 2].y ? 0 : 1; if (-mv.z < sunShadowCascade[i * 2 + 1].y) ss = mix(1., shade4(sunShadowMap[i], sunLightShadows[i].shadowMapSize, sunLightShadows[i].shadowBias, sunShadowMatrix[i * 2 + cc] * vec4(wpos + wn2 * (sunLightShadows[i].shadowNormalBias + .03), 1.)), sunLightShadows[i].shadowIntensity); }
      #endif
      e += sunLights[i].color * wrapDot(n, sunLights[i].direction, w) * ss; back += sunLights[i].color * pow(max(dot(-sunLights[i].direction, vdir), 0.), 3.) * mix(.35, 1., ss);
    }
    #pragma unroll_loop_end
  #endif
  #if NUM_POINT_LIGHTS > 0
    vec3 pl; float pd;
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) { pl = pointLights[i].position - mv; pd = length(pl); e += pointLights[i].color * wrapDot(n, pl / pd, w) * (1. / max(pow(pd, pointLights[i].decay), .01)) * (pointLights[i].distance > 0. ? pow2(saturate(1. - pow4(pd / pointLights[i].distance))) : 1.); }
    #pragma unroll_loop_end
  #endif
  #if NUM_SPOT_LIGHTS > 0
    vec3 sl; float sd2;
    #pragma unroll_loop_start
    for (int i = 0; i < NUM_SPOT_LIGHTS; i++) { sl = spotLights[i].position - mv; sd2 = length(sl); e += spotLights[i].color * wrapDot(n, sl / sd2, w) * smoothstep(spotLights[i].coneCos, spotLights[i].penumbraCos, dot(sl / sd2, spotLights[i].direction)) * (1. / max(pow(sd2, spotLights[i].decay), .01)) * (spotLights[i].distance > 0. ? pow2(saturate(1. - pow4(sd2 / spotLights[i].distance))) : 1.); }
    #pragma unroll_loop_end
  #endif
  return e;
}
#ifdef USE_SKINNING
  uniform highp sampler2D boneTexture;
  mat4 boneM(float i) { int size = textureSize(boneTexture, 0).x, j = int(i) * 4, x = j % size, y = j / size; return mat4(texelFetch(boneTexture, ivec2(x, y), 0), texelFetch(boneTexture, ivec2(x + 1, y), 0), texelFetch(boneTexture, ivec2(x + 2, y), 0), texelFetch(boneTexture, ivec2(x + 3, y), 0)); }
  mat4 skinM() { vec4 w = skinWeight * step(.002, skinWeight); w /= max(w.x + w.y + w.z + w.w, 1e-4); mat4 m = boneM(skinIndex.x) * w.x; if (w.y > 0.) m += boneM(skinIndex.y) * w.y; if (w.z > 0.) m += boneM(skinIndex.z) * w.z; if (w.w > 0.) m += boneM(skinIndex.w) * w.w; return m; } // weights must add up to 1: bones hold map positions, so any shortfall drags fur towards (0, 0)
#endif
`;
const FRAG_HEAD = /* glsl */`
#include <common>
#include <fog_pars_fragment>
`;
const FRAG_END = /* glsl */`
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
`;
const uni = (o) => { const u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...o }; u.uTime = U.uTime; return u; };

// ---------------------------------------------------------------- the strand picture
let strand = null;
/** r: how far out a strand reaches (cone per strand times cone per tuft) · g: strand's own shade · b: tuft cone · a: tuft's own shade. */
export function strandTexture() {
  if (strand) return strand; const N = 256, D = new Uint8Array(N * N * 4), r = rng(4711), cells = (n) => Array.from({ length: n * n }, () => [r(), r(), r(), r()]), fn = 42, tn = 7, F = cells(fn), T = cells(tn);
  const near = (C, n, x, y, jx) => { const u = x * n, v = y * n, i = Math.floor(u), j = Math.floor(v); let b = 9, s = 9, id = null; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = C[((i + p + n) % n) + ((j + q + n) % n) * n], dx = i + p + 0.5 + (c[0] - 0.5) * jx - u, dy = j + q + 0.5 + (c[1] - 0.5) * jx - v, d = Math.sqrt(dx * dx + dy * dy); if (d < b) { s = b; b = d; id = c; } else if (d < s) s = d; } return [b, s, id]; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const X = x / N, Y = y / N, wob = Math.sin((X * 3 + Y) * 6.2832) * 0.012, wob2 = Math.cos((Y * 2 - X) * 6.2832) * 0.012;
    const [fd, , f] = near(F, fn, X, Y, 0.85), [td, ts, t] = near(T, tn, (X + wob + 1) % 1, (Y + wob2 + 1) % 1, 0.9), edge = Math.min(1, (ts - td) * 1.6);
    const tuft = Math.min(1, 0.36 + 0.64 * Math.max(0, 1 - td * 0.95) * (0.45 + 0.55 * edge)) * (0.8 + 0.2 * t[2]); const cone = Math.max(0, 1 - Math.pow(fd / 0.66, 1.5)), h = tuft * (0.5 + 0.5 * f[2]) * Math.pow(cone, 0.55);
    const o = (y * N + x) * 4; D[o] = Math.min(255, h * 300); D[o + 1] = f[3] * 255; D[o + 2] = Math.min(255, Math.max(0, 1 - td * 1.05) * (0.35 + 0.65 * edge) * 285); D[o + 3] = t[3] * 255;
  }
  strand = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); strand.wrapS = strand.wrapT = THREE.RepeatWrapping; strand.magFilter = THREE.LinearFilter; strand.minFilter = THREE.LinearMipmapLinearFilter; strand.generateMipmaps = true; strand.needsUpdate = true; return strand;
}
export const STRAND_TEXELS = 256 / 0.24; // per metre at scale 1

// ---------------------------------------------------------------- fur and skin
const FUR_VERT = LIGHT_VERT + /* glsl */`
attribute vec4 aFur; attribute vec4 aAux; attribute float aCover;
uniform float uLayers, uLen, uPuff, uWetB, uFlat, uWrap; uniform vec3 uDroop, uLag, uSpin, uWindV, uRoot; uniform vec4 uPress[2]; uniform float uTime;
varying vec3 vB, vBN, vLit, vBack; varying vec4 vM, vA; varying vec3 vK; // vK: layer 0..1, fur length, rim
void main() {
  mat4 M = skinM(); vec3 wp = (M * vec4(position, 1.)).xyz, wn = normalize(mat3(M) * normal);
  float li = uLayers - float(gl_InstanceID), t = uLayers > 0. ? li / uLayers : 0., len = aFur.x * uLen;
  float pr = 0.; for (int i = 0; i < 2; i++) pr = max(pr, uPress[i].w * (1. - smoothstep(.06, .24, distance(wp, uPress[i].xyz))));
  len *= (1. - .9 * aCover) * (1. - .75 * pr) * (1. - .28 * uWetB) * uPuff;
  vec3 q = wp - uRoot, off = vec3(0.);
  if (uLayers > 0.) {
    float t2 = t * t; vec3 sway = uDroop * (1. + uWetB * 1.2) - uLag - cross(uSpin, q) + uWindV * (.55 + .45 * sin(uTime * 2.6 + q.x * 5. + q.y * 3.4 + q.z * 4.)); sway += wn * -.55 * pr;
    vec3 dir = normalize(wn + sway * t * (1. - aAux.w * .85) * smoothstep(0., .05, len)); off = dir * len * t;
  } else off = wn * len * uFlat;
  wp += off; vec4 mv = viewMatrix * vec4(wp, 1.); gl_Position = projectionMatrix * mv;
  vec3 vn = normalize((viewMatrix * vec4(wn, 0.)).xyz), v = normalize(-mv.xyz); float fr = 1. - abs(dot(vn, v));
  vLit = arrive(wp, mv.xyz, vn, uWrap, vBack); vB = position; vBN = normal; vM = aFur; vA = aAux; vK = vec3(t, len, fr * fr * fr);
  vec4 mvPosition = mv;
  #include <fog_vertex>
}`;
const FUR_FRAG = FRAG_HEAD + /* glsl */`
uniform sampler2D uStrand; uniform vec3 uCol[5], uBlushCol; uniform float uScale, uLod, uWetB, uSnowB, uLayers, uCurl, uSpine, uFreckle, uMarble, uFuzz, uBlushOn, uSkin; uniform vec4 uBlush; uniform vec3 uGlow;
varying vec3 vB, vBN, vLit, vBack; varying vec4 vM, vA; varying vec3 vK;
float cut(float m, float r) { return smoothstep(.34, .66, m + (r - .5) * uFuzz); }
void main() {
  vec3 an = abs(vBN); an += .12 * sin(vB.yzx * 70.); vec2 uv = an.x > an.y && an.x > an.z ? vB.zy : an.y > an.z ? vB.xz + .37 : vB.xy + .71;
  vec4 s = textureLod(uStrand, uv * uScale, uLod); float t = vK.x, h = s.r;
  h = mix(h, .16 + .84 * sqrt(s.b), uCurl); h = mix(h, s.b * 1.08, max(uWetB * .7, uSpine * vA.w));
  if (uLayers > 0. && t > 0.) { if (h < t * .93 + .03 || vK.y < .0012) discard; }
  float r1 = s.g, far = smoothstep(.0, .035, vK.y);
  vec3 c = uCol[0]; float k;
  if (uMarble > 0.) { float w = sin(vB.x * 13. + 3.2 * sin(vB.y * 9. + vB.z * 7.)) + sin(vB.y * 15. + 2.6 * sin(vB.z * 11. - vB.x * 8.)); c = mix(c, uCol[2], cut(.5 + (w - .75) * .9, r1) * uMarble); c = mix(c, uCol[1], cut(.5 + (-w - 1.) * .9, r1) * uMarble * .8); }
  c = mix(c, uCol[1], cut(vM.y, r1)); c = mix(c, uCol[2], cut(vM.z, r1)); c = mix(c, uCol[3], cut(vM.w, r1));
  if (uFreckle > 0.) { vec2 g = uv * 21.; vec2 id = floor(g); float hh = fract(sin(dot(id, vec2(12.99, 78.23))) * 43758.5); vec2 cc = fract(g) - .5 - .22 * vec2(sin(hh * 40.), cos(hh * 71.)); c = mix(c, uCol[2], step(.62, hh) * smoothstep(.27, .17, length(cc)) * uFreckle * (1. - cut(vM.y, .5))); }
  float bl = uBlushOn * exp(-dot((vec3(abs(vB.x), vB.yz) - uBlush.xyz) * vec3(1., 1.25, 1.), (vec3(abs(vB.x), vB.yz) - uBlush.xyz) * vec3(1., 1.25, 1.)) / (uBlush.w * uBlush.w)); c = mix(c, uBlushCol, bl * .62 * step(0., vB.z));
  float sk = max(cut(vA.x, .5), uSkin); vec3 skin = mix(c, uCol[4], cut(vA.x, .5));
  // roots dark and warm, tips light
  float pale = smoothstep(.45, .9, min(c.g, c.r)); vec3 root = c * mix(vec3(1.), c * .55 + vec3(.2, .13, .11), (.85 - .5 * pale) * far), tip = c + (1. - c) * .16 * far; float tt = uLayers > 0. ? t : clamp(.35 + h * .75, 0., 1.);
  vec3 f = mix(root, tip, smoothstep(0., .95, tt)); f *= mix(1., .86 + .2 * s.g + .1 * s.a, .4 + .6 * far); f *= mix(1., mix(mix(.62, .84, pale), 1.06, smoothstep(.0, .75, tt)), far);
  c = mix(f, skin, sk); float ao = mix(.42, 1., vA.z); c *= ao;
  float wet = uWetB * (1. - sk * .5); c *= 1. - .34 * wet;
  float sn = uSnowB * smoothstep(.25, .8, vK.x) * smoothstep(.1, .55, s.a * .5 + .5 * h) ; c = mix(c, vec3(.93, .96, 1.), sn * .85);
  vec3 L = vLit * RECIPROCAL_PI; float rim = vK.z * (1. - sk * .6);
  vec3 o = c * L + (c * .6 + .22) * rim * (L * .34 + vBack * .3) * (.25 + .75 * tt) * mix(.55, 1., ao) + uGlow * c;
  o += L * .16 * wet * smoothstep(.55, .95, s.b) * tt; o += sk * L * .05 * smoothstep(.2, .9, vK.z);
  gl_FragColor = vec4(o, 1.);
  ${FRAG_END}
}`;
export function furMaterial(o = {}) {
  const m = new THREE.ShaderMaterial({ name: 'fur', vertexShader: FUR_VERT, fragmentShader: FUR_FRAG, lights: true, fog: true, uniforms: uni({
    uStrand: { value: strandTexture() }, uCol: { value: ['#c98f4e', '#f3dfbd', '#7a5135', '#4a3328', '#f0a8a0'].map((c) => new THREE.Color(c)) }, uBlushCol: { value: new THREE.Color('#ff8f86') },
    uLayers: { value: 0 }, uLen: { value: 0.1 }, uPuff: { value: 1 }, uFlat: { value: 0.5 }, uWrap: { value: 0.35 }, uWetB: { value: 0 }, uSnowB: { value: 0 }, uScale: { value: 1 / 0.24 }, uLod: { value: 0 },
    uCurl: { value: 0 }, uSpine: { value: 0 }, uFreckle: { value: 0 }, uMarble: { value: 0 }, uFuzz: { value: 0.35 }, uBlush: { value: new THREE.Vector4(0.2, 0.8, 0.2, 0.05) }, uBlushOn: { value: 0 }, uSkin: { value: 0 }, uGlow: { value: new THREE.Color(0, 0, 0) },
    uDroop: { value: new THREE.Vector3(0, -0.35, 0) }, uLag: { value: new THREE.Vector3() }, uSpin: { value: new THREE.Vector3() }, uWindV: { value: new THREE.Vector3() }, uRoot: { value: new THREE.Vector3() }, uPress: { value: [new THREE.Vector4(0, 0, 0, 0), new THREE.Vector4(0, 0, 0, 0)] },
  }) });
  return m;
}

// ---------------------------------------------------------------- eyes, nose, mouth, brows: one small mesh on the head
const FACE_VERT = LIGHT_VERT + /* glsl */`
attribute vec2 aUV; attribute float aPart; varying vec2 vU; varying float vP; varying vec3 vLit, vN, vV; varying vec3 vB;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 n = normalize(normalMatrix * normal); vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; vec3 b; vLit = arrive(w.xyz, mv.xyz, n, .5, b) + b * .1; vU = aUV; vP = aPart; vN = n; vV = -mv.xyz; vB = position; vec4 mvPosition = mv;
  #include <fog_vertex>
}`;
const FACE_FRAG = FRAG_HEAD + /* glsl */`
uniform vec4 uShape;   // eye width, height, squareness, lash
uniform vec4 uLid;     // resting upper lid 0..1, slant, resting lower lid 0..1, highlight style
uniform vec4 uNow;     // left eye closed, right eye closed, joy, pupil size
uniform vec4 uLookE;   // look x, look y, shine boost, tears
uniform vec4 uMouth;   // smile, single arc, open, width
uniform vec4 uMouth2;  // teeth, tongue, line strength, line thickness
uniform vec4 uBrow;    // raise, angle, on, thickness
uniform vec3 uEyeCol, uLidCol, uLineCol, uNoseCol, uBrowCol, uWhite; uniform vec2 uHeart; uniform sampler2D uStrand; uniform float uTime;
varying vec2 vU; varying float vP; varying vec3 vLit, vN, vV; varying vec3 vB;
float px(float d) { return clamp(.5 - d / max(fwidth(d), 1e-4), 0., 1.); }
float heart(vec2 p) { p.x = abs(p.x); p.y += .25; return p.y + p.x > 1. ? length(p - vec2(.25, .75)) - .3536 : sqrt(min(dot(p - vec2(0., 1.), p - vec2(0., 1.)), dot(p - .5 * max(p.x + p.y, 0.), p - .5 * max(p.x + p.y, 0.)))) * sign(p.x - p.y); }
float star(vec2 p) { float a = atan(p.x, p.y), r = length(p); a = mod(a + .314159 * 2., 1.256637) - .628318; return r * cos(a) - (.55 + .0) + r * abs(sin(a)) * .72; }
vec4 over(vec4 a, vec3 c, float k) { return vec4(mix(a.rgb, c, k), max(a.a, k)); }
vec4 eye(vec2 p, float side, float closed) {
  float px1 = side; vec2 q = p; vec2 e = abs(q) / uShape.xy; float n = uShape.z; float d = pow(pow(e.x, n) + pow(e.y, n), 1. / n) - 1.; d *= min(uShape.x, uShape.y);
  float X = q.x / uShape.x, joy = uNow.z, sl = uLid.y * X * side;
  float shut = -.30 + .42 * X * X, happy = .34 - .95 * X * X; float mid = mix(shut, happy, joy) * uShape.y;
  float top = mix(mix(1.25, -.2, uLid.x) + sl - .3 * X * X, 0., 0.) * uShape.y, bot = (mix(-1.35, .3, uLid.z) - .35 * X * X * step(.01, uLid.z)) * uShape.y;
  top = mix(top, mid, closed); bot = mix(bot, mid, closed);
  float inside = px(d); vec4 o = vec4(0.);
  // soft dark socket line
  o = over(o, uLineCol, px(d - .085) * .9);
  // the ball
  vec2 lk = uLookE.xy * .2; float r = length((q - lk) / uShape.xy); vec3 dark = uEyeCol * .035 + vec3(.012, .006, .005);
  vec3 iris = mix(uEyeCol * .5, uEyeCol * 1.25, smoothstep(.55, -.75, (q.y - lk.y) / uShape.y)); vec3 c = mix(iris, dark, smoothstep(.80, .97, r)); float pr = .62 * uNow.w; c = mix(dark, c, smoothstep(pr - .06, pr + .06, r));
  c = mix(c, uEyeCol * .9 + .05, .55 * smoothstep(.42, .0, length((q - lk - vec2(0., -.52 * uShape.y)) / uShape.xy * vec2(.72, 1.15))));
  vec3 lit = max(vLit * RECIPROCAL_PI, vec3(.16)); c *= .35 + .65 * lit;
  float hv = uLid.w; vec2 h1 = q - vec2(-.30, .36) * uShape.xy - lk * .35; float hl = px(length(h1 * vec2(1., .88)) - .25); if (hv > .5 && hv < 1.5) hl = px(star(h1 / .42) * .42); float hl2 = px(length(q - vec2(.34, -.36) * uShape.xy - lk * .35) - .115), hl3 = px(length(q - vec2(.12, .60) * uShape.xy - lk * .3) - .075) * step(1.5, hv);
  vec3 W = vec3(1.02) * (.42 + .58 * min(lit, vec3(1.05))); c = mix(c, W, max(max(hl, hl2 * .8), hl3 * .9) * (.85 + .15 * uLookE.z)); 
  if (uLookE.w > 0.) c = mix(c, W * vec3(.8, .93, 1.), px(abs(q.y + .72 * uShape.y - .06 * sin(q.x * 9. + uTime * 3.)) - .13) * .75 * uLookE.w);
  if (uHeart.x > .02) { float hh = heart((q - vec2(0., -.05)) / (.95 * uHeart.x)) * .95; c = mix(c, vec3(.95, .16, .28) * (.4 + .6 * lit), px(hh)); c = mix(c, W, px(length(q - vec2(-.3, .3)) - .13)); }
  o = over(o, c, inside);
  // lids in the colour of the fur, meeting in one dark line
  float st = texture2D(uStrand, vB.xy * 9.).r; vec3 lid = uLidCol * (.80 + .3 * st) * vLit * RECIPROCAL_PI; float up = px(top - q.y), lo = px(q.y - bot); float grow = px(d - .03);
  o = over(o, lid, max(up, lo) * grow);
  float w1 = .075 + .05 * closed, line = min(abs(q.y - top) + step(uShape.y * 1.02, top) * 9., 9.); float inl = px(d - .05 - .1 * closed); o = over(o, uLineCol, px(line - w1) * inl * smoothstep(1.3, .9, abs(X)));
  if (uShape.w > 0.) { float a = 0.; for (int i = 0; i < 3; i++) { float fi = float(i); vec2 b0 = vec2(side * (.62 + fi * .17) * uShape.x, (.74 - fi * .27) * uShape.y); b0.y = min(b0.y, mix(b0.y, mid, closed)); vec2 b1 = b0 + vec2(side * (.20 + fi * .06), .25 - fi * .10 - closed * .3); vec2 pa = p - b0, ba = b1 - b0; float hh = clamp(dot(pa, ba) / dot(ba, ba), 0., 1.); a = max(a, px(length(pa - ba * hh) - .06 * (1.15 - hh))); } o = over(o, uLineCol, a * uShape.w); }
  return o;
}
vec4 mouth(vec2 p) {
  float w = uMouth.w, q = abs(p.x) / w, s = uMouth.x, op = uMouth.z; vec4 o = vec4(0.); float y0 = .22;
  float two = -.36 * sin(3.14159 * clamp(q, 0., 1.)) , one = -.42 * (1. - q * q); float cv = y0 + (mix(two, one, uMouth.y) * s + max(s, 0.) * .10 * q * q) * w * 1.35;
  float dq = max(q - 1., 0.) * w; float dl = length(vec2(dq, p.y - cv)); float slope = 1. / sqrt(1. + pow(dFdx(cv) / max(abs(dFdx(p.x)), 1e-5), 2.)); dl = q < 1. ? abs(p.y - cv) * slope : length(vec2(dq, p.y - (y0 + max(s, 0.) * .10 * w * 1.35)));
  if (op > .01) {
    float ow = w * mix(.62, .80, uMouth.y), oq = abs(p.x) / ow; float bot = cv - op * 1.05 * w * sqrt(max(0., 1. - oq * oq)); float d = max(p.y - cv, bot - p.y); d = max(d, abs(p.x) - ow); float in1 = px(d);
    vec3 c = vec3(.17, .025, .035); float tg = length((p - vec2(0., cv - op * 1.05 * w + .02)) / vec2(ow * .72, op * .62 * w + .02)) - 1.; c = mix(c, vec3(.86, .28, .30), px(tg * .3)); c *= (.4 + .6 * vLit * RECIPROCAL_PI); o = over(o, uLineCol, px(d - uMouth2.w) * .95); o = over(o, c, in1);
  }
  o = over(o, uLineCol, px(dl - uMouth2.w) * uMouth2.z); float ph = max(abs(p.x) - uMouth2.w * .9, max(y0 - .02 - p.y, p.y - 1.)); o = over(o, uLineCol, px(ph) * uMouth2.z * (1. - uMouth.y * .0));
  if (uMouth2.x > 0.) { vec2 t = p - vec2(0., cv - .19); float d = max(abs(abs(t.x) - .105) - .095, abs(t.y) - .20); vec3 L = vLit * RECIPROCAL_PI; o = over(o, uLineCol, px(d - .03) * uMouth2.x); o = over(o, vec3(1., .97, .88) * L, px(d) * uMouth2.x); }
  return o;
}
void main() {
  vec4 o; if (vP < .5) o = eye(vU, 1., uNow.x); else if (vP < 1.5) o = eye(vU, -1., uNow.y); else if (vP < 2.5) o = mouth(vU);
  else if (vP < 4.5) { float s = vP < 3.5 ? 1. : -1.; vec2 p = vU; p.y -= uBrow.x * .5; float a = uBrow.y * s; p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p; p.y += .35 * p.x * p.x; float d = length(vec2(max(abs(p.x) - .42, 0.), p.y)) - uBrow.w * (1. - .35 * abs(p.x)); o = vec4(uBrowCol * vLit * RECIPROCAL_PI, px(d) * uBrow.z); }
  else { vec3 n = normalize(vN), v = normalize(vV); vec3 L = vLit * RECIPROCAL_PI; vec3 r = reflect(-v, n); float g = smoothstep(.80, .93, dot(r, normalize(vec3(-.35, .75, .6)))); float f = pow(1. - max(dot(n, v), 0.), 3.); o = vec4(uNoseCol * L * (.75 + .25 * n.y) + g * .5 * min(L, vec3(1.)) + f * .12 * L, 1.); if (vP > 5.5) o.rgb = uNoseCol * .3 * L; }
  if (o.a < .004) discard; gl_FragColor = o;
  ${FRAG_END}
}`;
export function faceMaterial() {
  const V = (...a) => ({ value: new THREE.Vector4(...a) }), C = (c) => ({ value: new THREE.Color(c) });
  return new THREE.ShaderMaterial({ name: 'face', vertexShader: FACE_VERT, fragmentShader: FACE_FRAG, lights: true, fog: true, transparent: true, depthWrite: false, uniforms: uni({ uShape: V(0.86, 1, 2.1, 0), uLid: V(0, 0, 0, 0), uNow: V(0, 0, 0, 1), uLookE: V(0, 0, 0, 0), uMouth: V(0.8, 0, 0, 0.6), uMouth2: V(0, 1, 1, 0.045), uBrow: V(0, 0, 0, 0.16), uEyeCol: C('#7a4a26'), uLidCol: C('#c98f4e'), uLineCol: C('#2a1610'), uNoseCol: C('#33201a'), uBrowCol: C('#6b4530'), uWhite: C('#ffffff'), uHeart: { value: new THREE.Vector2() }, uStrand: { value: strandTexture() } }) });
}

// ---------------------------------------------------------------- cloth, tools, shells, horns: vertex-painted, skinned, with woven patterns
const CLOTH_VERT = LIGHT_VERT + /* glsl */`
attribute vec4 aCol, aCol2; attribute vec3 aUV; varying vec4 vC, vC2; varying vec3 vU, vLit, vN, vV;
void main() {
  mat4 M = skinM(); vec4 w = M * vec4(position, 1.); vec3 wn = normalize(mat3(M) * normal), n = normalize((viewMatrix * vec4(wn, 0.)).xyz);
  vec4 mv = viewMatrix * w; gl_Position = projectionMatrix * mv; vec3 b; vLit = arrive(w.xyz, mv.xyz, n, .2, b) + b * .06; vC = vec4(aCol.rgb * aCol.rgb, aCol.a); vC2 = vec4(aCol2.rgb * aCol2.rgb, aCol2.a); vU = aUV; vN = n; vV = -mv.xyz; vec4 mvPosition = mv;
  #include <fog_vertex>
}`;
const CLOTH_FRAG = FRAG_HEAD + /* glsl */`
uniform float uWetB, uSnowB; varying vec4 vC, vC2; varying vec3 vU, vLit, vN, vV;
float aa(float v) { float w = fwidth(v); return smoothstep(.5 - w, .5 + w, v); }
void main() {
  vec3 c = vC.rgb, c2 = vC2.rgb, n = normalize(vN); float pat = floor(vC2.a * 255. + .5), gl = vC.a; vec2 u = vU.xy; float fw = fwidth(u.x) + fwidth(u.y), det = smoothstep(.012, .003, fw);
  if (pat == 1.) { vec2 g = u * vec2(62., 74.); g.y += abs(fract(g.x) - .5) * 1.1; float r = abs(fract(g.y) - .5) * 2., s = abs(fract(g.x) - .5) * 2.; c *= mix(.93, (.74 + .3 * r) * (.84 + .2 * s), det); }
  else if (pat == 2.) { float s = aa(abs(fract(u.y * 13.) - .5) * 2.); c = mix(c, c2, s); vec2 g = u * vec2(62., 74.); g.y += abs(fract(g.x) - .5) * 1.1; c *= mix(.94, .80 + .24 * abs(fract(g.y) - .5) * 2., det); }
  else if (pat == 3.) { vec2 g = u * 15.; g.x += .5 * mod(floor(g.y), 2.); c = mix(c, c2, aa(1. - length(fract(g) - .5) * 1.75)); }
  else if (pat == 4.) { float a = aa(abs(fract(u.x * 11.) - .5) * 2.), b = aa(abs(fract(u.y * 11.) - .5) * 2.); c = mix(c, c2, (a + b) * .5); }
  else if (pat == 5.) { vec2 g = vec2(u.x + u.y, u.x - u.y) * 9.; vec2 e = abs(fract(g) - .5) * 2.; float m = max(e.x, e.y); c *= mix(1.06, .74, smoothstep(.72, 1., m)); }
  else if (pat == 6.) { c *= .92 + .10 * mix(.5, step(.5, fract((u.x + u.y) * 150.)), det); }
  else if (pat == 7.) { vec2 g = u * vec2(40., 40.); float k = mod(floor(g.x) + floor(g.y), 2.); vec2 e = abs(fract(g) - .5) * 2.; c *= mix(.95, mix(.80, 1.06, k) * (1.05 - .25 * pow(k > .5 ? e.y : e.x, 3.)), smoothstep(.03, .008, fw)); }
  else if (pat == 8.) { float a = aa(abs(fract(u.x * 7.) - .5) * 2.), b = aa(abs(fract(u.y * 7.) - .5) * 2.); c = mix(c, c2, .5 * (a + b)); float l = max(step(.92, abs(fract(u.x * 7. + .5) - .5) * 2.), step(.92, abs(fract(u.y * 7. + .5) - .5) * 2.)); c = mix(c, vec3(.9, .75, .4), l * .55); }
  else if (pat == 9.) { vec2 g = u * 12.; vec2 id = floor(g); float h = fract(sin(dot(id, vec2(12.9, 78.2))) * 4375.8); vec2 p = fract(g) - .5 - .18 * vec2(sin(h * 30.), cos(h * 50.)); float a = atan(p.y, p.x), r = length(p); c = mix(c, c2, step(.3, h) * aa(1. - r * (2.1 + .5 * cos(a * 5. + h * 6.)) * 1.05)); c = mix(c, vec3(.95, .72, .2), step(.3, h) * aa(1. - r * 7.)); }
  // running stitch near a hem
  if (vU.z > .001) { float e = vU.z, d = smoothstep(.004, .0025, abs(e - .013)) * step(.42, fract((u.x + u.y) * 26.)); c = mix(c, min(c2 * .4 + c * .4 + .28, vec3(1.)), d * step(.5, pat < 20. ? 1. : 0.) * smoothstep(.02, .006, fw)); c *= mix(.78, 1., smoothstep(0., .008, e)); }
  float bk = gl_FrontFacing ? 1. : .62; if (!gl_FrontFacing) n = -n; vec3 L = vLit * RECIPROCAL_PI * bk, v = normalize(vV), r = reflect(-v, n); float f = pow(1. - max(dot(n, v), 0.), 3.);
  c = mix(c * (1. - .25 * uWetB), vec3(.94, .96, 1.), uSnowB * .7 * smoothstep(.55, .9, (vec4(n, 0.) * viewMatrix).y));
  vec3 o = c * L + (c * .5 + .1) * f * .28 * L * (1. - gl * .5); o += gl * L * (smoothstep(.80, .97, dot(r, normalize(vec3(-.35, .8, .5)))) * .55 + f * .25);
  gl_FragColor = vec4(o, 1.);
  ${FRAG_END}
}`;
export function clothMaterial() { return new THREE.ShaderMaterial({ name: 'cloth', vertexShader: CLOTH_VERT, fragmentShader: CLOTH_FRAG, lights: true, fog: true, side: THREE.DoubleSide, uniforms: uni({ uWetB: { value: 0 }, uSnowB: { value: 0 } }) }); }
export const PAT = { plain: 0, knit: 1, stripe: 2, dots: 3, check: 4, quilt: 5, denim: 6, straw: 7, tartan: 8, floral: 9 };
