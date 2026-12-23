// Head-and-shoulders pictures of anyone, drawn off screen and kept. Leaves the renderer exactly as it was.
import * as THREE from 'three';
import { PEOPLE } from '../../data/people.js';
import { Creature, SPECIES } from './core.js';
const cache = new Map(); let studio = null;
export function portraitOf(G, who, size = 160, given, face) {
  const kind = PEOPLE[who]?.animal || who, bear = G.state?.bears?.[who]; if (!SPECIES[kind]) return ''; const look = given ? given.look : bear?.look, outfit = given ? given.outfit : bear?.outfit, full = !!given?.full, key = [kind, size, full, face || '', JSON.stringify(look || 0), JSON.stringify(outfit || 0)].join('|'); if (cache.has(key)) return cache.get(key);
  if (!studio) { const s = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff0d8, 2.5), h = new THREE.HemisphereLight(0xeaf4ff, 0xd8c0a0, 1.9); sun.position.set(-2, 3.2, 4); s.add(sun, h); studio = { s, cam: new THREE.PerspectiveCamera(24, 1, 0.1, 50) }; }
  const R = G.renderer, C = new (SPECIES[kind].beast || Creature)(G, kind, look, { now: true, outfit, seed: 3 }), px = Math.min(1024, size * 2 * 2), rt = new THREE.WebGLRenderTarget(px, px, { samples: 4, colorSpace: THREE.SRGBColorSpace }), old = R.getRenderTarget(), auto = R.shadowMap.autoUpdate, clear = new THREE.Color(), alpha = R.getClearAlpha(); R.getClearColor(clear); let url = '';
  try {
    C.quiet = true; C.blinkT = 99; C.root.rotation.y = 0.28; studio.s.add(C.root); const sp = C.sp, P = full ? { y: sp.tall * 0.56, w: sp.tall * 1.38 } : sp.portrait || {}, s = C.scale, hy = (P.y ?? (sp.J.head[1] + 0.13)) * s, w = (P.w ?? 0.78) * s, fz = sp.up ? 0 : sp.J.head[2] * s, cx = fz * Math.sin(0.28), d = w / (2 * Math.tan(12 * Math.PI / 180)) + fz; studio.cam.position.set(cx, hy + w * 0.10, d); studio.cam.lookAt(cx, hy, 0); studio.cam.updateMatrixWorld(); C.lookAt(null);
    if (face) C.face(face); for (let i = 0; i < (face ? 14 : 3); i++) C.update(1 / 30, { camDist: d, layers: sp.noFur ? 0 : 22, viewH: px, fov: 24, outdoors: false }); C.root.updateMatrixWorld(true); R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.clear(); R.render(studio.s, studio.cam);
    const buf = new Uint8Array(px * px * 4); R.readRenderTargetPixels(rt, 0, 0, px, px, buf); const a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = px; b.width = b.height = size * 2 > px ? px : size * 2; const x = a.getContext('2d'), im = x.createImageData(px, px); for (let y = 0; y < px; y++) for (let i = 0; i < px; i++) { const p = ((px - 1 - y) * px + i) * 4, q = (y * px + i) * 4, k = buf[p + 3] / 255 || 1; im.data[q] = buf[p] / k; im.data[q + 1] = buf[p + 1] / k; im.data[q + 2] = buf[p + 2] / k; im.data[q + 3] = buf[p + 3]; }
    x.putImageData(im, 0, 0); const y = b.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(a, 0, 0, b.width, b.height); url = b.toDataURL('image/png');
  } catch (e) { console.error('[portrait]', e); } finally { R.setRenderTarget(old); R.setClearColor(clear, alpha); R.shadowMap.autoUpdate = auto; C.root.removeFromParent(); C.dispose(); rt.dispose(); }
  if (cache.size > 80) cache.delete(cache.keys().next().value); if (url) cache.set(key, url); return url;
}
