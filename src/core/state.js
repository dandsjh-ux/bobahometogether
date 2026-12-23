// The whole saved world is one plain JSON object. Each feature keeps its own part under state[feature.id].
export const VERSION = 1;
export function newState() {
  return {
    v: VERSION, seed: Math.floor(Math.random() * 1e9), created: Date.now(), last: Date.now(), played: 0,
    who: 'bo', started: false,
    time: { day: 1, min: 360, forced: {} },
    buttons: 120, ribbons: 0,
    inv: {},                       // item key → count. Key is 'id', 'id:1' (Lovely) or 'id:2' (Prize)
    seen: {},                      // item ids ever owned
    bears: { bo: { x: 24, z: 27, loc: 'out', look: null, outfit: {} }, ba: { x: 25.4, z: 27.6, loc: 'out', look: null, outfit: {} } },
    settings: { music: 0.6, sfx: 0.8, babble: 0.7, quality: 'auto', bigText: false, calm: false, noTiming: false, leftHanded: false, slowDays: false, tips: true },
    tips: {}, flags: {}, stats: {}, stamps: {},
  };
}
/** Upgrades old saves. Add a step here when VERSION goes up; never remove one. */
export function migrate(s) { s.v = s.v || 1; return s; }
