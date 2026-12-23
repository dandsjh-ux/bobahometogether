// A big round button with a ring closing in on it: press when the ring meets the button. The garden pump and heave-ho both use it.
// Also here: bringing a bear to a place, on foot when it is near and through a soft fade when it is not.
import { el, addCSS } from '../core/util.js';
import { ico } from '../ui/ui.js';
const CSS = `#beat{right:calc(74px + var(--safeR));bottom:calc(58px + var(--safeB));width:148px;height:148px;z-index:31;pointer-events:none}#beat button{position:absolute;inset:0;border-radius:50%;background:var(--cream);box-shadow:0 7px 0 #d8bf96,0 14px 28px rgba(60,35,25,.28);padding:22px 22px 40px;pointer-events:auto;touch-action:none}#beat button .ico{position:static;display:block;width:84px;height:84px;margin:-12px auto 0}#beat.idle .ring{opacity:0!important}#beat.idle button{filter:saturate(.55);opacity:.8}#beat button:active{transform:translateY(4px) scale(.97)}#beat button span{position:absolute;left:0;right:0;bottom:15px;text-align:center;font:800 23px/1 'Baloo 2';color:var(--berry)}#beat .ring{position:absolute;inset:-5px;border-radius:50%;border:7px solid var(--sun);will-change:transform;box-shadow:0 0 0 2px rgba(90,59,46,.25),inset 0 0 0 2px rgba(90,59,46,.25)}#beat.ok button{background:#e4f6cf}#beat.no button{background:#ffe3d4}#beat.near .ring{border-color:var(--leaf)}
body.left #beat{right:auto;left:calc(74px + var(--safeL))}body.beating #act,body.beating #ring,body.beating #tabs{opacity:0;visibility:hidden;pointer-events:none!important}
body.hosing #ring,body.hosing #tabs{opacity:0;visibility:hidden;pointer-events:none!important}
#jobbar{left:0;right:0;margin:0 auto;width:fit-content;bottom:calc(26px + var(--safeB));z-index:31;padding:10px 16px;display:flex;gap:14px;align-items:center;pointer-events:auto;font:700 20px/1.15 'Baloo 2';max-width:46vw}#jobbar .btn{min-height:56px;white-space:nowrap;flex:none}#jobbar .g{width:150px;height:26px;border-radius:14px;background:var(--cream3);overflow:hidden;border:3px solid #fffdf6;box-shadow:0 0 0 2px var(--cream3)}#jobbar .g i{display:block;height:100%;width:100%;border-radius:12px;background:linear-gradient(90deg,#8fd0f2,#4f9fd8);transform-origin:0 50%}#jobbar .g.bow i{background:linear-gradient(90deg,#f28b82,#f7c24a,#7cc455,#6fb1e8,#a98be0)}#jobbar .dots{display:flex;gap:8px}#jobbar .dots i{width:26px;height:26px;border-radius:50%;background:var(--cream3);transition:.25s}#jobbar .dots i.on{background:var(--leaf);transform:scale(1.12)}#jobbar small{display:block;font:700 18px/1.2 'Nunito';color:var(--cocoa2)}@media (max-width:1100px){#jobbar{gap:10px;padding:9px 12px;font-size:18px}#jobbar .g{width:104px}}`;
let styled = false; export const style = () => { if (!styled) { styled = true; addCSS(CSS); } };
export class Beat {
  /** o: {icon, text, period (s), win (s either side), each(ok, seconds off), miss(), mash()} */
  constructor(G, o) {
    style(); this.G = G; this.o = o; this.t = 0; this.hit = 0; this.seen = 0; this.lastPress = -9; this.ring = el('i.ring'); this.lbl = el('span', { text: o.text });
    this.n = el('div', { id: 'beat' }, el('button', { 'aria-label': o.text, onpointerdown: (e) => { e.stopPropagation(); e.preventDefault(); G.audio.unlock(); this.press(); } }, ico(o.icon), this.lbl), this.ring); this.ring.style.pointerEvents = 'none'; G.ui.root.append(this.n); document.body.classList.add('beating');
    this.off = G.input.capture({ key: (e) => { if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); this.press(); return true; } return false; } });
  }
  get idle() { return this._idle; } set idle(v) { this._idle = v; this.n.classList.toggle('idle', !!v); }
  /** Start the next ring now, just once (heave-ho); without this the rings keep coming. */
  once() { this.lastPress = -9; this.t = 0; this.hit = 0; this.seen = 0; this.single = true; this.idle = false; this.n.classList.remove('ok', 'no'); }
  tick(dt) {
    if (this.idle) return; this.t += dt; const P = this.o.period, W = this.o.win, f = this.t / P, k = this.single && f >= 1 ? 0 : 1 - (f - Math.floor(f)); this.ring.style.transform = `scale(${(1 + k * 0.7).toFixed(3)})`; this.ring.style.opacity = (0.35 + 0.65 * (1 - k)).toFixed(2); this.n.classList.toggle('near', k * P < W || (1 - k) * P < W * 0.6);
    const past = Math.floor((this.t - W) / P); if (past > this.seen) { this.seen = past; if (past !== this.hit) { this.o.miss?.(); this._flash(false); } }
  }
  press() {
    if (this.idle) return; const P = this.o.period, i = Math.round(this.t / P), e = this.t - i * P, easy = this.G.state.settings.noTiming, soon = this.t - this.lastPress < 0.4;
    if (easy && !soon) { this.lastPress = this.t; this.hit = Math.max(i, this.hit + (this.single ? 1 : 0)); this._flash(true); return this.o.each(true, 0); }
    if (i === this.hit) { this.lastPress = this.t; return this.o.mash?.(); } if (this.single && i < 1) return; this.lastPress = this.t; this.hit = i; const ok = Math.abs(e) <= this.o.win; this._flash(ok); this.o.each(ok, e);
  }
  _flash(ok) { const c = this.n.classList; c.remove('ok', 'no'); void this.n.offsetWidth; c.add(ok ? 'ok' : 'no'); clearTimeout(this._f); this._f = setTimeout(() => c.remove('ok', 'no'), 260); }
  remove() { this.off(); this.n.remove(); if (!document.getElementById('beat')) document.body.classList.remove('beating'); }
}
/** A strip at the bottom of the screen for a job two bears share. */
export function jobbar(G, ...kids) { style(); document.getElementById('jobbar')?.remove(); const n = el('div.felt', { id: 'jobbar', onpointerdown: (e) => e.stopPropagation() }, ...kids); G.ui.root.append(n); return n; }
/** Bring a bear to a place outdoors. Our own bear comes through a fade when it is far away or indoors. */
export async function gather(G, a, x, z, face) {
  if (a.remote) return; const own = a === G.player, d = () => Math.hypot(a.pos.x - x, a.pos.z - z);
  if (a.loc === 'out' && d() < 24) { a.stop(); await Promise.race([a.walkTo(x, z, { near: 0.12, speed: 5.4 }), G.sched.wait(6.5)]); a.stop(); if (d() < 0.7) { a.heading = face; return; } }
  if (own && (a.loc !== 'out' || d() > 6)) await G.ui.fade(() => { if (a.loc !== 'out') return G.world.enter('out', x, z, face, { fade: false, withPartner: false }); a.place(x, z, face, 'out'); G.cam.snap(); }); a.place(x, z, face, 'out');
}
