import { Game } from './core/game.js';
import { lobby } from './net/lobby.js'; import { oldText } from './ui/oldtext.js';
const q = new URLSearchParams(location.search), boot = document.getElementById('boot');
async function go() {
  oldText();
  await Promise.race([document.fonts?.load('700 20px "Baloo 2"').then(() => document.fonts.load('700 20px "Nunito"')), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  let link = null; if (!q.has('fresh')) { // ?fresh: one player, nothing kept. Only for tests.
    if (!/^http/.test(location.protocol) && !q.has('server')) { boot.textContent = 'This game is for two, so it needs its little server. Please start the game on the tablet that keeps your home, and open the address that it shows you.'; return; }
    link = await lobby(q);
  }
  const G = (window.__G = new Game(q, link)); await G.boot(); boot?.remove(); window.__ready = true;
  let last = performance.now();
  const frame = (now) => {
    requestAnimationFrame(frame); if (G.manual) return; const gap = (now - last) / 1000, idle = now - G.input.last > 60000 && !G.ui.busy && !G.duo.live, fps = idle ? 15 : G.quality.now.fps; if (gap < 1 / fps - 0.004) return; last = now;
    G.tick(Math.min(gap, 0.05)); G.render(); if (!idle) G.quality.watch(gap);
  };
  requestAnimationFrame(frame);
  /** For tests: stop the real clock and step the game by hand. await __step(seconds) */
  window.__step = async (s = 1, dt = 1 / 30) => { G.manual = true; for (let t = 0; t < s - 1e-6; t += dt) { G.tick(dt); for (let i = 0; i < 4; i++) await null; } G.render(); };
}
go().catch((e) => { console.error(e); if (boot) { boot.style.display = ''; boot.textContent = 'Oh dear, something went wrong while waking up the bears. Please reload the page and try again.'; } });
