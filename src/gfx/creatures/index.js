// Every living thing. makeCreature(G, kind, look, opts) → {root, play, setMove, update, face, talk, lookAt, hold, press, setLook, setOutfit, …}
import * as THREE from 'three';
import { U } from '../kit.js';
import { Creature, SPECIES, stats, crowd } from './core.js';
import { BEARS } from './species.js';
import { FOLK } from './folk.js';
import { BEASTS } from './beasts.js';
import { DEFAULT_LOOK } from './look.js';
import { ANIMS } from './upright.js';
import { EXPR } from './face.js';
import { portraitOf } from './portrait.js';
import { FIRST_OUTFIT, START_WARDROBE, OUTFITS } from '../../data/outfits.js';
import { openMirror } from '../../ui/mirror.js';
Object.assign(SPECIES, BEARS, FOLK, BEASTS);
export { DEFAULT_LOOK };
/** Things other modules reach through G. Set up with the very first creature, before any feature starts. */
function stock(s) {
  if (s && !s.wardrobe) { s.wardrobe = { ...START_WARDROBE }; for (const id of ['bo', 'ba']) if (s.bears?.[id] && !Object.keys(s.bears[id].outfit || {}).length) s.bears[id].outfit = structuredClone(FIRST_OUTFIT[id]); }
}
function offer(G) {
  stock(G.state); if (G.portrait) return;
  G.outfits = OUTFITS; G.portrait = (who, size = 160, given, face) => portraitOf(G, who, size, given, face); G.outfitPicture = (id, colour = 0, size = 120) => { const o = OUTFITS.find((q) => q.id === id); return o ? portraitOf(G, 'ba', size, { look: G.state?.bears?.ba?.look, outfit: { [o.slot]: { id, colour } }, full: true }) : ''; }; G.openMirror = (o) => { stock(G.state); return openMirror(G, o); }; G.sched?.after(0, () => { for (const id of ['bo', 'ba']) { const a = G.bears?.[id], l = { ...DEFAULT_LOOK[id], ...G.state.bears[id].look }; if (a) { a.voice = l.voicePitch; a.voiceSpeed = l.voiceSpeed; } } });
}
/** Picture of any creature as a data URL: portrait(G, kind, look, outfit, size). */
export const portrait = (G, kind, look, outfit, size = 160) => portraitOf(G, kind, size, { look, outfit });
export function makeCreature(G, kind, look, opts = {}) {
  offer(G); if (opts.hero && G.state?.bears?.[kind]) opts = { ...opts, outfit: G.state.bears[kind].outfit }; const Kind = SPECIES[kind]?.beast || Creature, c = new Kind(G, kind, look, opts);
  if (G.test) window.__C = { THREE, make: (k, l, o) => makeCreature(G, k, l, o), stats, ANIMS, EXPR, SPECIES, crowd, U }; return c;
}
