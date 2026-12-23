// Small pictures of our own (drawn like the shared icons) and live portraits of animals for windows.
import * as THREE from 'three';
import { el } from '../../core/util.js';
import { lookOf, kindOf } from './data.js';
const K = '#5A3B2E', S = (b) => `<svg class="ic" viewBox="0 0 64 64" fill="none" stroke="${K}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
export const PIC = {
  brush: S('<path d="M12 20C12 13 18 10 32 10C46 10 52 13 52 20L51 30C46 33 18 33 13 30Z" fill="#C98A52"/><path d="M17 17C24 14 34 14 42 15" stroke="#E9BA83" stroke-width="4"/><path d="M15 32L14 50M21 33L20 53M27 33L27 54M33 33V54M39 33L40 53M45 32L47 51M50 31L52 48" stroke="#F3D9A4" stroke-width="5"/><path d="M15 32L14 50M21 33L20 53M27 33L27 54M33 33V54M39 33L40 53M45 32L47 51M50 31L52 48" stroke-width="1.6"/>'),
  shears: S('<path d="M22 40L46 10C50 14 48 20 44 24L30 44Z" fill="#DDE6EC"/><path d="M42 40L18 10C14 14 16 20 20 24L34 44Z" fill="#F4F8FA"/><circle cx="20" cy="48" r="8" fill="#FFF7E8"/><circle cx="44" cy="48" r="8" fill="#FFF7E8"/><circle cx="20" cy="48" r="8" stroke="#D9486E" stroke-width="5"/><circle cx="44" cy="48" r="8" stroke="#D9486E" stroke-width="5"/><circle cx="32" cy="32" r="2.4" fill="#5A3B2E"/>'),
  pail: S('<path d="M12 24L18 54C20 58 44 58 46 54L52 24Z" fill="#CFDAE2"/><ellipse cx="32" cy="24" rx="20" ry="7" fill="#FFFEF8"/><path d="M12 23C14 4 50 4 52 23"/><path d="M22 36L25 50" stroke="#F6FAFC" stroke-width="4"/>'),
  comb: S('<path d="M10 16H54V28H10Z" fill="#7CBFE0"/><path d="M14 28V48M21 28V48M28 28V48M35 28V48M42 28V48M49 28V48" stroke="#7CBFE0" stroke-width="5"/><path d="M12 28V48H16V28M19 28V48H23V28M26 28V48H30V28M33 28V48H37V28M40 28V48H44V28M47 28V48H51V28" stroke-width="2"/>'),
  done: S('<path d="M12 34L26 48L53 17" stroke="#5FA55A" stroke-width="9"/>'),
  scoop: S('<path d="M8 28H40C40 46 34 54 24 54C14 54 8 46 8 28Z" fill="#7CBFE0"/><path d="M40 32L57 20" stroke-width="8"/><path d="M40 32L57 20" stroke="#C98A52" stroke-width="4"/><path d="M8 28C12 16 34 14 40 28Z" fill="#F0C96A"/><circle cx="20" cy="22" r="1.6" fill="#5A3B2E"/><circle cx="28" cy="23" r="1.6" fill="#5A3B2E"/>'),
  treat: S('<path d="M32 22C22 14 9 20 10 34C11 47 22 57 32 52C42 57 53 47 54 34C55 20 42 14 32 22Z" fill="#EE5D5A"/><path d="M32 22C32 14 35 9 40 7"/><path d="M34 14C40 6 48 8 50 9C48 16 41 19 34 14Z" fill="#7DBE5E"/><path d="M18 30C18 26 21 24 24 24" stroke="#FFD9CE" stroke-width="4"/>'),
  say: S('<path d="M10 14H54C58 14 58 18 58 20V38C58 43 55 44 52 44H32L20 55V44H12C8 44 6 41 6 38V20C6 16 7 14 10 14Z" fill="#FFFDF6"/><path d="M32 38C22 31 23 22 28 22C31 22 32 25 32 26C32 25 33 22 36 22C41 22 42 31 32 38Z" fill="#D9486E" stroke-width="2.4"/>'),
  crab: S('<path d="M14 30C8 26 8 16 14 13C15 18 18 19 22 18C22 24 20 28 14 30ZM50 30C56 26 56 16 50 13C49 18 46 19 42 18C42 24 44 28 50 30Z" fill="#EF6C4F"/><path d="M12 44L6 50M16 48L12 56M52 44L58 50M48 48L52 56M24 32V26M40 32V26"/><path d="M10 40C10 31 20 29 32 29C44 29 54 31 54 40C54 50 44 53 32 53C20 53 10 50 10 40Z" fill="#F58160"/><circle cx="24" cy="24" r="4" fill="#FFFDF6"/><circle cx="40" cy="24" r="4" fill="#FFFDF6"/><circle cx="24" cy="24" r="1.4" fill="#5A3B2E"/><circle cx="40" cy="24" r="1.4" fill="#5A3B2E"/><path d="M27 43C30 46 34 46 37 43"/>'),
  hermit: S('<path d="M14 44C8 28 20 10 36 12C52 14 58 30 52 44Z" fill="#E9B98A"/><path d="M22 42C18 32 25 22 35 23C44 24 46 34 40 38C35 41 30 37 32 33" /><path d="M12 44H54C52 52 44 54 34 54C22 54 14 52 12 44Z" fill="#F58160"/><path d="M18 54L15 59M28 55L27 60M44 53L48 58M14 46L6 40"/><circle cx="16" cy="40" r="3.4" fill="#FFFDF6"/><circle cx="16" cy="40" r="1.2" fill="#5A3B2E"/>'),
  anemone: S('<path d="M22 34L14 14M27 32L23 9M32 31V7M37 32L41 9M42 34L50 14M18 38L7 24M46 38L57 24" stroke="#5A3B2E" stroke-width="10"/><path d="M22 34L14 14M27 32L23 9M32 31V7M37 32L41 9M42 34L50 14M18 38L7 24M46 38L57 24" stroke="#F79AC0" stroke-width="5"/><path d="M14 38C14 30 50 30 50 38L46 55C40 58 24 58 18 55Z" fill="#E2679A"/><path d="M24 42L26 53M33 42V54M41 42L39 53" stroke="#F79AC0" stroke-width="2.6"/>'),
  shrimp: S('<path d="M46 14C28 6 10 18 12 36C13 48 24 54 34 50C28 46 24 42 26 34C28 25 38 24 46 26C52 26 53 17 46 14Z" fill="#F9A98C"/><path d="M16 24L26 28M12 34L24 35M16 45L26 41" stroke-width="2.2"/><circle cx="43" cy="19" r="2" fill="#5A3B2E"/><path d="M50 18C56 12 58 8 58 4M51 21C57 19 60 16 61 13M30 50L38 58L42 50"/>'),
  urchin: S('<path d="M32 6V58M6 32H58M14 14L50 50M50 14L14 50M21 8L43 56M43 8L21 56M8 21L56 43M56 21L8 43" stroke="#7A58A8" stroke-width="4"/><circle cx="32" cy="32" r="15" fill="#A583D6"/><circle cx="27" cy="30" r="1.8" fill="#5A3B2E"/><circle cx="37" cy="30" r="1.8" fill="#5A3B2E"/><path d="M29 36C31 38 33 38 35 36"/>'),
  blenny: S('<path d="M8 34C12 20 32 18 46 30L57 22C56 32 56 38 58 46L46 38C34 50 12 48 8 34Z" fill="#7CC4C8"/><path d="M22 22C26 14 36 16 40 25" fill="#5AA9B8"/><circle cx="18" cy="31" r="3.6" fill="#FFFDF6"/><circle cx="18" cy="31" r="1.4" fill="#5A3B2E"/><path d="M13 39C16 41 18 41 20 40M30 30V40M37 31V39" stroke-width="2.4"/>'),
};
let stage = null;
function setUp(G) {
  if (stage) return stage; const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.1, 30); const sun = new THREE.DirectionalLight(0xfff1d8, 2.3); sun.position.set(2.2, 4, 3.4); const hemi = new THREE.HemisphereLight(0xeef6ff, 0xd8cbb0, 1.75); scene.add(sun, hemi); return (stage = { scene, cam, kinds: new Map(), pics: new Map() });
}
/** A picture of one animal in its coat, painted by the game's own renderer. Returns a canvas. bg: colour behind it. */
export function portrait(G, kind, coat, px = 200, { bg = '#dff0d8', turn = 0.55, extra } = {}) {
  const key = [kind, coat, px, bg, turn].join(), st = setUp(G); if (!extra && st.pics.has(key)) return copy(st.pics.get(key));
  const r = G.renderer, dpr = r.getPixelRatio(), look = lookOf(kind, coat), W = Math.min(px, Math.floor(innerWidth)), n = Math.floor(W * dpr); const cv = el('canvas'); cv.width = cv.height = n; cv.className = 'an-pic';
  try {
    let c = st.kinds.get(kind + '|' + coat); if (!c) { c = G.makeCreature(kind, look, { portrait: true, farm: true }); c.build?.(); st.kinds.set(kind + '|' + coat, c); if (st.kinds.size > 9) { const k0 = st.kinds.keys().next().value; st.kinds.get(k0).dispose?.(); st.kinds.delete(k0); } }
    st.scene.background = new THREE.Color(bg); st.scene.add(c.root); c.root.position.set(0, 0, 0); c.root.rotation.y = turn; c.root.visible = true; c.play?.('idle', { loop: true }); c.setMove?.(0); for (let i = 0; i < 3; i++) c.update?.(0.05, { camDist: 2 }); extra?.(c, st.scene); c.root.updateMatrixWorld(true);
    const s = kindOf(kind).size, tall = c.height || s.h, big = Math.max(tall, (c.radius || s.r * 0.55) * 3), d = big * 0.62 / Math.tan((26 * Math.PI) / 360) + (c.radius || s.r * 0.55); st.cam.position.set(0, tall * 0.5 + d * 0.16, d); st.cam.lookAt(0, tall * 0.49, 0); st.cam.updateMatrixWorld();
    r.setScissorTest(true); r.setViewport(0, 0, W, W); r.setScissor(0, 0, W, W); r.render(st.scene, st.cam); cv.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - n, n, n, 0, 0, n, n);
    r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); st.scene.remove(c.root);
  } catch (e) { console.error('[portrait]', e); r.setScissorTest(false); r.setViewport(0, 0, innerWidth, innerHeight); }
  G.render(); st.pics.set(key, cv); if (st.pics.size > 60) st.pics.delete(st.pics.keys().next().value); return copy(cv);
}
function copy(c) { const n = el('canvas'); n.width = c.width; n.height = c.height; n.className = 'an-pic'; n.getContext('2d').drawImage(c, 0, 0); return n; }
/** Let go of the models used for pictures. The pictures themselves stay. */
export function clearPortraits() { if (!stage) return; for (const c of stage.kinds.values()) { c.root.removeFromParent(); c.dispose?.(); } stage.kinds.clear(); }
