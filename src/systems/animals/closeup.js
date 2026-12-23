// A cosy close-up: the camera dips down, the HUD steps aside, and fingers belong to the scene. Used by the care view,
// nest boxes, hives and rock pools.
import { el } from '../../core/util.js';
import { icon, ico } from '../../ui/ui.js';
let open = null;
export class Closeup {
  static get open() { return open; }
  /** o: {shot, dur, cls, onDown(p), onMove(p,down), onUp(p), onTap(p), onAction(), onClose(), update(dt)} */
  constructor(G, o) { this.G = G; this.o = o; this.tok = 'closeup'; this.closed = new Promise((r) => (this._res = r)); }
  async start() {
    const G = this.G, o = this.o; if (open) return false; open = this; G.player.stop(); G.time.hold(this.tok); G.ui.mini(true); G.input.frozen = true; G.input.noStick = true; G.ui.hint(null);
    this.layer = el('div.cu', { class: o.cls || '' }); this.fxBox = el('div.cu-fx'); this.bar = el('div.cu-bar'); this.say = el('div.cu-hint.felt', { style: { display: 'none' } }); this.low = el('div.cu-low', {}, this.say, this.bar); this.layer.append(this.fxBox, this.low); G.ui.root.append(this.layer);
    const d = (this.d = { on: false, x0: 0, y0: 0, len: 0, t: 0 });
    this.rel = G.input.capture({
      down: (p) => { if (d.on) return true; Object.assign(d, { on: true, x0: p.x, y0: p.y, len: 0, t: 0, moved: false }); o.onDown?.(p); return true; },
      move: (p) => { d.len += Math.hypot(p.dx, p.dy); if (Math.hypot(p.x - d.x0, p.y - d.y0) > 12) d.moved = true; o.onMove?.(p, d); },
      up: (p, cancelled) => { const tap = d.on && !d.moved && !cancelled && d.t < 0.6; d.on = false; o.onUp?.(p, d); if (tap) o.onTap?.(p); },
      tap: () => true, action: () => { if (o.onAction) o.onAction(); else this.close(); return true; }, key: (e) => { if (e.code === 'Escape') { this.close(); return true; } return !['KeyE', 'Space', 'Enter'].includes(e.code); },
    });
    if (o.shot) await G.cam.shot(o.shot, o.dur ?? 0.9); return !this.done;
  }
  /** Floating picture at a screen point: heart, sparkle, note, or an item. */
  fx(x, y, id = 'em_heart', { size = 34, rise = 70, dur = 0.9, side = 26 } = {}) {
    if (this.done || this.fxBox.children.length > 26) return; const n = el('span.cu-f', { html: icon(id), style: { left: x + 'px', top: y + 'px', width: size + 'px', height: size + 'px', '--r': -rise + 'px', '--s': (Math.random() - 0.5) * 2 * side + 'px', animationDuration: dur + 's' } }); this.fxBox.append(n); this.G.sched.after(dur, () => n.remove());
  }
  hint(text) { this.say.style.display = text ? '' : 'none'; if (text && this.say.textContent !== text) { this.say.textContent = text; this.say.style.animation = 'none'; void this.say.offsetWidth; this.say.style.animation = ''; } }
  /** Big round buttons with words. list: [{id, icon, svg, label, sub, on, off, go, done}] */
  buttons(list) {
    this.bar.replaceChildren(...list.filter(Boolean).map((b) => el('button.cu-b' + (b.on ? '.on' : '') + (b.off ? '.off' : '') + (b.done ? '.done' : ''), { 'aria-label': b.label, onclick: () => { this.G.input.poke(); if (this.done) return; this.G.audio.sfx('tap'); b.go?.(); } }, b.svg ? el('span.ico', { html: b.svg }) : ico(b.icon), el('span.w', { text: b.label }), b.sub !== undefined ? el('span.n', { text: b.sub }) : null))); this.bar.querySelectorAll('button').forEach((n, i) => (n.dataset.id = list.filter(Boolean)[i].id));
  }
  tick(dt) { if (this.d) this.d.t += dt; this.o.update?.(dt); }
  close() {
    if (this.done) return; this.done = true; const G = this.G; this.rel?.(); this.layer?.remove(); G.ui.mini(false); G.input.frozen = false; G.input.noStick = false; G.time.release(this.tok); if (this.o.shot) G.cam.release(); if (open === this) open = null; this.o.onClose?.(); this._res();
  }
}
/** Distance in px from a screen point to a world point, and the size of a metre there. */
export function near(G, p, x, y, z) { const a = G.input.screen(x, y, z), c = G.camera, d = Math.hypot(c.position.x - x, c.position.y - y, c.position.z - z), m = innerHeight / (2 * Math.tan((c.fov * Math.PI) / 360) * d); return { d: Math.hypot(a.x - p.x, a.y - p.y), x: a.x, y: a.y, m, front: a.front }; }

/** A soft handle that is pulled gently downwards: milking and the honey tap. Lives in the close-up's layer. */
export class Pull {
  /** o: {at() → {x,y}, need, colour, onPull(n), onDone(), onFast()} */
  constructor(cu, o) {
    this.cu = cu; this.o = o; this.n = 0; this.len = 0; this.k = 0; this.v = 0; this.ready = true;
    this.svg = el('div.cu-pull', { html: `<svg viewBox="0 0 120 260"><path class="cord" fill="none" stroke="${o.colour}" stroke-width="15" stroke-linecap="round"/><g class="knob"><circle r="31" fill="${o.colour}" stroke="#5A3B2E" stroke-width="4"/><path d="M0 13C-15 3 -15 -11 -6 -12C-2 -12 0 -9 0 -7C0 -9 2 -12 6 -12C15 -11 15 3 0 13Z" fill="#fffdf6"/></g><path class="arr" d="M0 40v26m-11-11l11 12l11-12" fill="none" stroke="#fffdf6" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>` }); this.cord = this.svg.querySelector('.cord'); this.knob = this.svg.querySelector('.knob'); this.arr = this.svg.querySelector('.arr'); cu.layer.insertBefore(this.svg, cu.low); this.draw();
  }
  pos() { return this.o.at(); }
  down(p) { const a = this.pos(); this.hold = Math.hypot(p.x - a.x, p.y - (a.y + 34 + this.len)) < 90; this.y0 = p.y - this.len; this.pt = 0; return this.hold; }
  move(p) {
    if (!this.hold) return; const want = Math.max(0, Math.min(104, p.y - this.y0)); if (this.len < 14) this.pt = 0; this.len = want;
    if (this.ready && this.len > 74) { this.ready = false; if (this.pt < 0.1 && !this.cu.G.state.settings.noTiming) { this.o.onFast?.(); return; } this.n++; this.o.onPull?.(this.n); if (this.n >= this.o.need) { this.hold = false; this.o.onDone?.(); } }
    if (!this.ready && this.len < 30) this.ready = true;
  }
  up() { this.hold = false; }
  tick(dt) { this.pt = (this.pt || 0) + dt; if (!this.hold) { this.v += (-this.len * 160 - this.v * 13) * dt; this.len += this.v * dt; if (Math.abs(this.len) < 0.4 && Math.abs(this.v) < 2) { this.len = 0; this.v = 0; } if (this.len < 30) this.ready = true; } else this.v = 0; this.t = (this.t || 0) + dt; this.draw(); }
  draw() { const a = this.pos(), L = 34 + this.len; this.svg.style.transform = `translate(${a.x - 60}px,${a.y - 20}px)`; const w = Math.sin((this.t || 0) * 2) * (this.hold ? 0 : 4); this.cord.setAttribute('d', `M60 20Q${60 + w * 2} ${20 + L * 0.5} ${60 + w} ${20 + L}`); this.cord.setAttribute('stroke-width', Math.max(7, 15 - this.len * 0.06)); this.knob.setAttribute('transform', `translate(${60 + w} ${20 + L}) scale(${1 + this.len * 0.001})`); this.arr.setAttribute('transform', `translate(${60 + w} ${22 + L + Math.sin((this.t || 0) * 5) * 4})`); this.arr.style.opacity = this.hold || this.n > 1 ? 0 : 0.95; }
  remove() { this.svg.remove(); }
}
