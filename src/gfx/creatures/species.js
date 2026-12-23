// The two bears and the twelve neighbours: joints, body shapes, markings and manner. Metres, feet at y 0, facing +z, left is +x.
import { clamp, lerp } from '../../core/util.js';
import { fullLook } from './look.js';
/** soft mask from a signed distance: 1 inside, 0 outside, crossing 0.5 on the line */
export const sd = (d, w = 0.05) => clamp(0.5 - d / w);
export const ell = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.sqrt(x * x + y * y + z * z); return (k - 1) * Math.min(r[0], r[1], r[2]); };
/** the same for both sides at once */
export const ellM = (p, c, r) => ell([Math.abs(p[0]), p[1], p[2]], c, r);
export const mirrorJ = (J) => { for (const k of Object.keys(J)) if (/L\d?$/.test(k)) J[k.replace(/L(\d?)$/, 'R$1')] = [-J[k][0], J[k][1], J[k][2]]; return J; };
const LEN = { plush: 0.62, fluffy: 1, shaggy: 1.5 }, FLAT = [0, 0, 0, 0];

function bear(id, look) {
  const L = fullLook(id, look), bo = id === 'bo', rd = (L.round - 0.5) * 2, R = 1 + 0.16 * rd, tl = 0.45 + 1.1 * L.tail, ht = 1 + (L.height - 0.5) * 0.24;
  // ---- joints
  const J = bo ? { hips: [0, 0.27, -0.01], spine: [0, 0.40, 0], chest: [0, 0.54, 0], neck: [0, 0.645, 0], head: [0, 0.70, 0.01], snout: [0, 0.775, 0.2], armL: [0.165, 0.585, 0], foreL: [0.265, 0.50, 0.02], handL: [0.345, 0.405, 0.045], legL: [0.12, 0.235, 0], shinL: [0.135, 0.14, 0.02], footL: [0.14, 0.06, 0.02], tail: [0, 0.27, -0.22], tail2: [0, 0.28, -0.28], tail3: [0, 0.29, -0.33], belly: [0, 0.34, 0.12] }
    : { hips: [0, 0.25, 0], spine: [0, 0.36, 0], chest: [0, 0.47, 0], neck: [0, 0.565, 0], head: [0, 0.62, 0.01], snout: [0, 0.70, 0.2], armL: [0.165, 0.51, 0.01], foreL: [0.258, 0.43, 0.03], handL: [0.33, 0.345, 0.05], legL: [0.115, 0.21, 0], shinL: [0.125, 0.13, 0.02], footL: [0.13, 0.055, 0.02], tail: [0, 0.27, -0.235], tail2: [0, 0.285, -0.285], tail3: [0, 0.30, -0.32], belly: [0, 0.33, 0.12] };
  const RA = lerp(1, R, 0.75); for (const n of ['arm', 'fore', 'hand']) J[n + 'L'][0] *= RA;
  const hy = bo ? 0.845 : 0.765, hz = 0.025, hr = bo ? [0.245, 0.205, 0.215] : [0.255, 0.222, 0.225];
  const earBig = L.ears === 'large' ? 1.38 : 1, ex = bo ? 0.175 : 0.17, ey = hy + (bo ? 0.165 : 0.175);
  J.earL = [ex, ey - 0.02, 0]; J.earL2 = [ex + 0.03, ey + 0.04 * earBig, 0]; J.cheekL = [0.17, hy - 0.075, 0.08]; mirrorJ(J);
  // ---- body
  const furB = LEN[L.furBody] ?? 1, furC = LEN[L.furCheek] ?? 1, fb = 0.046 * furB, fc = 0.052 * furC, shapes = [], RC = lerp(1, R, 0.5);
  const mz = { wide: { r: [0.122, 0.083, 0.085], z: 0.205, y: -0.075 }, small: { r: [0.082, 0.062, 0.066], z: 0.207, y: -0.066 }, long: { r: [0.090, 0.072, 0.125], z: 0.215, y: -0.075 }, puffy: { r: [0.070, 0.066, 0.070], z: 0.215, y: -0.080, two: 0.052 }, flat: { r: [0.105, 0.075, 0.050], z: 0.200, y: -0.070 } }[L.muzzle] || { r: [0.1, 0.075, 0.075], z: 0.205, y: -0.07 };
  const eR = 0.082 * earBig, tuft = L.ears === 'tufted';
  // ears first, so the hollow only cuts them
  shapes.push({ p: [ex + 0.018, ey + 0.045 * earBig, 0], r: [eR, eR * (tuft ? 1.06 : 1), 0.045], rot: [0, 0, -0.30], bone: 'earL2', len: 0.030, k: 0.02, m: 1 });
  if (tuft) shapes.push({ a: [ex + 0.03, ey + 0.08, 0], b: [ex + 0.062, ey + 0.152, -0.004], r: [0.040, 0.012], bone: 'earL2', len: 0.052, k: 0.035, m: 1 });
  shapes.push({ p: [ex + 0.022, ey + 0.047 * earBig, 0.058], r: [eR * 0.66, eR * 0.68, 0.040], rot: [0, 0, -0.30], sub: true, k: 0.025, m: 1 });
  shapes.push({ p: [0, hy, hz], r: hr, bone: 'head', len: fb * 0.78, k: 0.045 });
  shapes.push({ p: [bo ? 0.150 : 0.148, hy - 0.080, 0.075], r: bo ? [0.118, 0.100, 0.115] : [0.120, 0.105, 0.115], bone: 'cheekL', len: fc, k: 0.09, m: 1 });
  shapes.push({ p: [0, hy + 0.10, 0.11], r: [0.13, 0.085, 0.09], bone: 'head', len: fb * 0.8, k: 0.10 });
  if (mz.two) shapes.push({ p: [mz.two, hy + mz.y, hz + mz.z], r: mz.r, bone: 'snout', len: 0.009, k: 0.035, m: 1 }); else shapes.push({ p: [0, hy + mz.y, hz + mz.z], r: mz.r, bone: 'snout', len: 0.009, k: 0.045 });
  if (bo) shapes.push({ p: [0, 0.33, -0.005], r: [0.255 * R, 0.225, 0.235 * R], bone: 'hips', len: fb, k: 0.05 }, { p: [0, 0.36, 0.055], r: [0.205 * R, 0.185, 0.205 * R], bone: 'belly', len: fb * 0.85, k: 0.10 }, { p: [0, 0.535, 0], r: [0.185 * RC, 0.17, 0.165 * RC], bone: 'chest', len: fb, k: 0.12 });
  else shapes.push({ p: [0, 0.335, 0], r: [0.275 * R, 0.255, 0.258 * R], bone: 'spine', len: fb, k: 0.05 }, { p: [0, 0.27, 0], r: [0.24 * R, 0.17, 0.225 * R], bone: 'hips', len: fb, k: 0.10 }, { p: [0, 0.36, 0.06], r: [0.20 * R, 0.19, 0.205 * R], bone: 'belly', len: fb * 0.9, k: 0.10 }, { p: [0, 0.49, 0], r: [0.20 * RC, 0.15, 0.18 * RC], bone: 'chest', len: fb, k: 0.12 });
  shapes.push({ a: J.armL, b: J.foreL, r: [0.078, 0.070], bone: ['armL', 'foreL'], len: fb * 0.9, k: 0.055, m: 1 }, { a: J.foreL, b: J.handL, r: [0.070, 0.066], bone: ['foreL', 'handL'], len: fb * 0.75, k: 0.03, m: 1 }, { p: [J.handL[0] + 0.012, J.handL[1] - 0.012, J.handL[2] + 0.004], r: [0.074, 0.070, 0.078], bone: 'handL', len: 0.022, k: 0.03, m: 1 });
  shapes.push({ a: J.legL, b: J.shinL, r: [0.108, 0.092], bone: ['legL', 'shinL'], len: fb * 0.8, k: 0.06, m: 1 }, { p: [J.footL[0], 0.062, 0.028], r: [0.088, 0.062, 0.095], bone: 'footL', len: 0.024, k: 0.05, m: 1 }, { p: [J.footL[0] + 0.004, 0.058, 0.095], r: [0.078, 0.058, 0.070], bone: 'footL', len: 0.018, k: 0.045, m: 1 });
  shapes.push({ p: [0, J.tail2[1], J.tail2[2] + 0.01], r: 0.060 * tl, bone: 'tail2', len: 0.062 * furB, k: 0.04 });
  const eye = bo ? { x: 0.112, y: hy + 0.002, r: 0.040 } : { x: 0.110, y: hy - 0.004, r: 0.046 }, noseY = hy + mz.y + mz.r[1] * 0.62;
  // ---- markings
  const pat = L.pattern, sock = pat === 'socks', dip = pat === 'dipped' || sock, specs = pat === 'spectacles', bel = pat === 'belly' || sock || specs || pat === 'dipped', cuff = lerp(J.foreL[0], J.handL[0], 0.45);
  const paint = (p, n, v) => {
    const ax = Math.abs(p[0]), q = [ax, p[1], p[2]], side = p[0] > 0 ? 'L' : 'R', arm = v.w('arm' + side) + v.w('fore' + side) + v.w('hand' + side);
    let b = p[2] > 0.13 && p[1] > hy - 0.2 ? sd(ell(q, [0, hy + mz.y + 0.004, hz + mz.z - 0.02], [(mz.r[0] + (mz.two || 0)) * 1.10, mz.r[1] * 1.12, mz.r[2] * 1.3]) - 0.006, 0.012) : 0; // muzzle
    if (bel && arm < 0.3) b = Math.max(b, sd(ell(p, bo ? [0, 0.375, 0.24] : [0, 0.345, 0.25], bo ? [0.155 * R, 0.165, 0.13] : [0.165 * R, 0.165, 0.13]), 0.06));
    if (specs && p[2] > 0.08) b = Math.max(b, sd(Math.abs(Math.hypot(ax - eye.x, (p[1] - eye.y) * 0.95) - 0.066) - 0.020, 0.03));
    let t = 0;
    if (sock) { if (arm > 0.4) t = sd(cuff - ax, 0.05); else if (p[1] < 0.2) t = sd(p[1] - 0.098, 0.05); }
    if (dip && p[1] > hy + 0.14) t = Math.max(t, sd((ey + 0.055 * earBig) - p[1] - (ax - ex) * 0.4, 0.05));
    const inner = p[1] > hy + 0.10 && n[2] > 0.2 ? sd(ell(q, [ex + 0.022, ey + 0.047 * earBig, 0.02], [eR * 0.60, eR * 0.62, 0.05]), 0.03) : 0;
    if (inner > 0) { v.skin = inner * 0.62; t *= 1 - inner; b *= 1 - inner; v.len *= 1 - 0.45 * inner; }
    v.belly = b; v.tip = t;
    if (p[1] < 0.03 && n[1] < -0.55) { v.skin = 1; v.len *= 0.15; } // soles
    if (v.w('hand' + side) > 0.5 && n[2] < -0.45) { const d = Math.hypot(ax - J.handL[0] - 0.012, p[1] - J.handL[1] + 0.02) - 0.034; v.skin = Math.max(v.skin, sd(d, 0.03)); v.len *= 1 - 0.8 * sd(d, 0.05); }
    // short round the eyes and the bridge of the nose, longer at the sides of the cheeks and on top
    if (p[2] > 0.08 && p[1] > hy - 0.2) { const e = Math.hypot(ax - eye.x, p[1] - eye.y); v.len *= clamp((e - eye.r * 0.55) / (eye.r * 1.5), 0.10, 1); if (p[2] > 0.17) v.len *= clamp((Math.hypot(ax * 1.1, (p[1] - noseY - 0.03) * 0.9) - 0.02) / 0.10, 0.20, 1); }
    if (v.w('cheek' + side) > 0.3) v.len *= lerp(0.72, 1.25, clamp((ax - 0.13) / 0.12));
    if (p[1] > hy + 0.12 && ax < 0.09) v.len *= 1.35;
  };
  return {
    up: true, hero: true, S: ht, cell: 0.029, J, shapes, paint, look: L, headY: hy, bottom: bo ? 0.17 : 0.15, tall: ey + 0.13 * earBig, wide: 0.36, crown: ey + 0.14 - J.head[1], shapeKey: [L.round, L.ears, L.muzzle, L.tail].join(),
    solids: bo ? [{ p: [0, 0.36, 0.02], r: [0.30 * R, 0.27, 0.29 * R] }, { p: [0, 0.54, 0], r: [0.23, 0.2, 0.225] }, { p: [0, hy - 0.01, 0.03], r: [0.275, 0.225, 0.26] }] : [{ p: [0, 0.35, 0.02], r: [0.31 * R, 0.29, 0.295 * R] }, { p: [0, hy, 0.03], r: [0.275, 0.235, 0.26] }],
    cols: [L.main, L.belly, L.tip, '#4a3328', '#eba79b'], fur: { scale: bo ? 1.1 : 1.3, droop: bo ? 0.62 : 0.34, fuzz: 0.4, freckle: pat === 'freckles' ? 1 : 0, marble: pat === 'marbled' ? 1 : 0 },
    eyes: { ...eye }, nose: { y: noseY, r: { button: 0.026, oval: 0.030, heart: 0.030, triangle: 0.030, tiny: 0.020, big: 0.040 }[L.nose] || 0.028, type: L.nose }, mouth: { y: noseY - 0.052, r: 0.062, w: bo ? 0.80 : 0.72 },
    brow: { y: 0.062, on: bo ? 0.75 : 0.35 }, blush: { x: bo ? 0.178 : 0.174, y: hy - 0.062, r: 0.038 }, gait: bo ? { kind: 'waddle', roll: 1.15, bounce: 0.8, stride: 0.9, lift: 1, rate: 0.86 } : { kind: 'hop', roll: 0.8, bounce: 1, stride: 0.95, lift: 1.1, rate: 1.1 },
    breath: bo ? 1.7 : 2.3, lively: bo ? 0.8 : 1.15, smile: bo ? 1.0 : 1.1, habits: bo ? ['yawn', 'scratch', 'yawn', 'stretch'] : ['sniff', 'count', 'sniff', 'think'],
    ears: { floppy: [[0.35, 0.45, 0.9, 0.9], [0.35, 0.45, 0.9, 0.9]], large: [[0, 0.05, 0, 0.05], [0, 0.05, 0, 0.05]], oneup: [FLAT, [0.4, 0.5, 1.05, 1.0]] }[L.ears] || [FLAT, FLAT],
  };
}
export const BEARS = { bo: (l) => bear("bo", l), ba: (l) => bear("ba", l) };
