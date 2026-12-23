// Picture quality. Three levels from the design, and it steps down by itself when frames run slow.
export const LEVELS = {
  high: { fps: 60, dpr: 1.5, fur: 20, furNpc: 12, furFarm: 8, npcs: 6, shadow: 2048, grass: 1 },
  standard: { fps: 30, dpr: 1.25, fur: 14, furNpc: 8, furFarm: 5, npcs: 4, shadow: 1024, grass: 0.6 },
  light: { fps: 30, dpr: 1, fur: 8, furNpc: 5, furFarm: 0, npcs: 3, shadow: 512, grass: 0.35 },
};
export class Quality {
  constructor(G) { this.G = G; this.drop = 0; this.slow = 0; this.good = 0; }
  get name() { const s = this.G.state.settings.quality; if (s !== 'auto') return s; const touch = navigator.maxTouchPoints > 0 && matchMedia('(pointer:coarse)').matches; return touch ? ((navigator.hardwareConcurrency || 4) >= 8 ? 'high' : 'standard') : 'high'; }
  /** Current limits: {fps,dpr,fur,furNpc,furFarm,npcs,shadow,grass} after automatic steps down. */
  get now() { const l = { ...LEVELS[this.name] }, d = this.drop; if (d >= 1) { l.fur = Math.round(l.fur * 0.65); l.furNpc = Math.round(l.furNpc * 0.65); } if (d >= 2) l.dpr = Math.max(0.8, l.dpr * 0.8); if (d >= 3) { l.shadow = 512; l.grass *= 0.6; } if (d >= 4) l.dpr = Math.max(0.65, l.dpr * 0.8); return l; }
  apply() { this.G.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.now.dpr)); this.G.bus.emit('quality', this.now); }
  /** Called every real frame with the work time in ms and the frame gap in s. */
  watch(gap) { if (this.G.test || document.hidden) return; const lim = 1 / this.now.fps; if (gap > Math.max(lim * 1.45, 0.04)) { this.slow += gap; this.good = 0; } else { this.slow = Math.max(0, this.slow - gap * 0.7); this.good += gap; } if (this.slow > 2 && this.drop < 4) { this.drop++; this.slow = 0; this.G.resize(); } if (this.good > 90 && this.drop > 0) { this.drop--; this.good = -240; this.G.resize(); } }
}
