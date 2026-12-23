// Touch, mouse and keyboard. Left thumb: stick. Right side: drag to look, pinch to zoom. Tap: walk or use.
import * as THREE from 'three';
import { clamp } from './util.js';
export class Input {
  constructor(G) {
    this.G = G; this.keys = new Set(); this.pts = new Map(); this.move = { x: 0, z: 0, mag: 0 }; this.captures = []; this.stickId = null; this.last = performance.now(); this.ray = new THREE.Raycaster();
    const c = G.renderer.domElement;
    c.addEventListener('pointerdown', (e) => this.down(e)); addEventListener('pointermove', (e) => this.onMove(e)); addEventListener('pointerup', (e) => this.up(e)); addEventListener('pointercancel', (e) => this.up(e, true));
    c.addEventListener('wheel', (e) => { G.cam.zoom(e.deltaY * 0.006); this.poke(); }, { passive: true }); addEventListener('contextmenu', (e) => e.preventDefault());
    for (const t of ['gesturestart', 'touchmove']) document.addEventListener(t, (e) => { if (e.cancelable && !e.target.closest?.('.body,input')) e.preventDefault(); }, { passive: false });
    addEventListener('keydown', (e) => { if (e.target.matches?.('input,textarea')) return; if (e.repeat) return; this.poke(); this.keys.add(e.code); this.key(e); }); addEventListener('keyup', (e) => this.keys.delete(e.code)); addEventListener('blur', () => { this.keys.clear(); });
  }
  poke() { this.last = performance.now(); }
  /** Take over touches on the 3D view. h: {down(p)→true to own this finger, move(p), up(p, cancelled), key(e)→true}. Returns a release function. p: {x,y (px), g:{x,z} ground point, dx,dy, type} */
  capture(h) { this.captures.unshift(h); return () => { const i = this.captures.indexOf(h); if (i >= 0) this.captures.splice(i, 1); }; }
  /** Screen pixel → ground point {x,z,y} in the current location. */
  ground(px, py) {
    this.ray.setFromCamera({ x: (px / innerWidth) * 2 - 1, y: -(py / innerHeight) * 2 + 1 }, this.G.camera); const { origin: o, direction: d } = this.ray.ray; if (d.y > -0.02) return null;
    let y = this.G.world.baseY(), x = 0, z = 0; for (let i = 0; i < 4; i++) { const t = (y - o.y) / d.y; x = o.x + d.x * t; z = o.z + d.z * t; y = this.G.world.height(x, z); } return { x, y, z };
  }
  /** Screen position of a world point. */
  screen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(this.G.camera); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, front: v.z < 1 }; }
  _p(e) { return { x: e.clientX, y: e.clientY, g: this.ground(e.clientX, e.clientY), type: e.pointerType, id: e.pointerId, button: e.button }; }
  inStickZone(x, y) { const left = this.G.state.settings.leftHanded; const u = x / innerWidth; return (left ? u > 0.68 : u < 0.32) && y > innerHeight * 0.42; }
  down(e) {
    this.poke(); this.G.audio.unlock(); e.preventDefault(); const p = this._p(e), G = this.G;
    const o = { x0: p.x, y0: p.y, x: p.x, y: p.y, t: performance.now(), type: p.type, button: e.button, moved: false, own: null };
    if (G.locked) { G.ui.advance(); return; }
    const stickOK = p.type !== 'mouse' && this.stickId === null && !this.noStick;
    if (stickOK && this.inStickZone(p.x, p.y) && !this.captures.some((h) => h.overStick?.(p))) { // a job right beside the bear beats the walking stick
      this._startStick(e.pointerId, p); o.own = 'stick'; this.pts.set(e.pointerId, o); return; }
    for (const h of this.captures) if (h.down?.(p)) { o.own = h; this.pts.set(e.pointerId, o); return; }
    this.pts.set(e.pointerId, o);
    const free = [...this.pts.values()].filter((q) => !q.own); if (free.length === 2) { this.pinch = Math.hypot(free[0].x - free[1].x, free[0].y - free[1].y); free.forEach((q) => (q.moved = true)); }
  }
  _startStick(id, p) { this.stickId = id; this.sx = p.x; this.sy = p.y; const s = this.G.ui.stick; s.style.left = p.x + 'px'; s.style.top = p.y + 'px'; s.classList.add('on'); s.firstChild.style.transform = ''; }
  onMove(e) {
    const o = this.pts.get(e.pointerId); if (!o) { for (const h of this.captures) if (h.hover) { h.hover(this._p(e)); break; } return; }
    this.poke(); const dx = e.clientX - o.x, dy = e.clientY - o.y; o.x = e.clientX; o.y = e.clientY; if (Math.hypot(o.x - o.x0, o.y - o.y0) > 12) o.moved = true;
    if (o.own === 'stick') { const R = 58; let x = o.x - this.sx, y = o.y - this.sy; const d = Math.hypot(x, y); if (d > R) { x *= R / d; y *= R / d; } this.G.ui.stick.firstChild.style.transform = `translate(${x}px,${y}px)`; this.st = { x: x / R, z: y / R, mag: Math.min(1, d / R) }; return; }
    if (o.own) { o.own.move?.({ ...this._p(e), dx, dy }); return; }
    const free = [...this.pts.values()].filter((q) => !q.own);
    if (free.length === 2) { const d = Math.hypot(free[0].x - free[1].x, free[0].y - free[1].y); this.G.cam.zoom((this.pinch - d) * 0.03); this.pinch = d; return; }
    if (o.moved && !this.G.locked) this.G.cam.drag(dx, dy);
  }
  up(e, cancelled = false) {
    const o = this.pts.get(e.pointerId); if (!o) return; this.pts.delete(e.pointerId);
    if (o.own === 'stick') { this.stickId = null; this.st = null; this.G.ui.stick.classList.remove('on'); if (!o.moved && performance.now() - o.t < 300 && !cancelled) this.tap(this._p(e)); return; }
    if (o.own) { o.own.up?.(this._p(e), cancelled); return; }
    if (!o.moved && !cancelled && o.button !== 2 && performance.now() - o.t < 450) this.tap(this._p(e));
  }
  tap(p) {
    const G = this.G; if (G.locked) return;
    for (const h of this.captures) if (h.tap?.(p)) return;
    // a thing or neighbour under the finger?
    let best = null, bd = 54; for (const s of G.world.spotsHere()) { const q = G.world.spotPos(s), c = this.screen(q.x, q.y + (s.h ?? 0.7), q.z); if (!c.front) continue; const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bd) { bd = d; best = s; } }
    if (best) return G.useSpot(best);
    if (p.g) { G.player.walkTo(p.g.x, p.g.z); G.world.tapMark(p.g); G.bus.emit('walktap', p.g); }
  }
  /** The big round button, E or space. */
  action() { const G = this.G; this.poke(); G.audio.unlock(); if (G.ui.advance()) return; if (G.locked) return; for (const h of this.captures) if (h.action?.()) return; const s = G.world.current; if (s) return G.useSpot(s); G.bus.emit('action'); }
  key(e) {
    const G = this.G; G.audio.unlock();
    for (const h of this.captures) if (h.key?.(e)) return;
    if (e.code === 'KeyE' || e.code === 'Space' || e.code === 'Enter') { if (document.activeElement?.tagName === 'BUTTON' && e.code !== 'KeyE' && G.ui.wins.length) return; e.preventDefault(); this.action(); return; }
    if (e.code === 'Escape') { if (G.ui.wins.length) G.ui.wins[G.ui.wins.length - 1].close(); else G.bus.emit('menu'); return; }
    if (!G.locked) G.bus.emit('key', e);
  }
  tick() {
    const G = this.G, k = this.keys; let x = 0, z = 0, mag = 0;
    if (!G.locked && !this.frozen) {
      if (this.st) { x = this.st.x; z = this.st.z; mag = this.st.mag; }
      else { x = (k.has('KeyD') || k.has('ArrowRight')) - (k.has('KeyA') || k.has('ArrowLeft')); z = (k.has('KeyS') || k.has('ArrowDown')) - (k.has('KeyW') || k.has('ArrowUp')); if (x || z) { const d = Math.hypot(x, z); x /= d; z /= d; mag = k.has('ShiftLeft') ? 0.5 : 1; } }
    } else if (this.st) { this.st = null; }
    if (mag < 0.14) mag = 0; const yaw = G.cam.yaw, c = Math.cos(yaw), s = Math.sin(yaw); // yaw 0 looks north (towards -z)
    this.move = { x: x * c + z * s, z: -x * s + z * c, mag: clamp(mag) };
  }
}
