import { svg, P } from './icons/pen.js';
import { GROW, BLOOM, seedOf, flowerSeed, sapling, potted } from './icons/grow.js';
import { GOODS } from './icons/goods.js';
import { ITEMS, CROPS, TREES, FLOWER_COLOURS } from '../data/items.js';
import { DISH, dishIcon, familyDish, guessDish, KIND } from './icons/dishes.js';
import { FACES } from './icons/faces.js';
import { THINGS } from './icons/things.js';
const memo = new Map(), nm = (id) => id.replace(/_/g, ' ');
/** The svg text for anything with a name. Unknown names get a small felt patch with a letter, never an error. */
export function icon(id) { id = String(id || 'paw'); let r = memo.get(id); if (!r) { try { r = draw(id.split(':')[0] === 'k' || id.startsWith('g:') ? id : id.split(':')[0]); } catch { r = ''; } if (!r || r.length < 210) r = svg(P('M12 8L52 8Q58 8 57 14L58 50Q58 57 51 56L13 57Q6 57 7 50L7 14Q7 8 12 8Z', '#CBB7E0') + `<text x="32" y="44" text-anchor="middle" font-size="32" font-weight="800" font-family="Baloo 2" stroke="none" fill="#5A3B2E">${nm(id).charAt(0).toUpperCase()}</text>`); memo.set(id, r); } return r; }
export const hasIcon = (id) => !icon(id).includes('<text');
function draw(id) { let m;
 id = { mushroom: 'chanterelle', jam: 'k:jam', shell: 'scallop', day: 'clock', season: 'season0', basin: 'bath', icebox: 'fridge', seed: 'seedbag', em_wish: 'em_sparkle', em_star: 'em_sparkle', rod: 'minnow', mg_bun: 'k:scones', mg_parcel: 'gift', mg_seeds: 'seedbag', mg_fiddle: 'instrument', mg_quiet: 'quill', mg_timber: 'wood', mg_tea: 'teacup', mg_lily: 'nori', mg_snow: 'wx_snow' }[id] || id;
 if (THINGS[id]) return svg(THINGS[id]);
 if (FACES[id]) return svg(FACES[id]);
 if (id.startsWith('k:')) return svg(dishIcon({kind:id.slice(2)}));
 if (DISH[id]) return svg(dishIcon({kind:DISH[id][0],colours:DISH[id][1],topping:DISH[id][2]}));
 if (ITEMS[id]?.art?.kind) return svg(dishIcon(ITEMS[id].art));
 if (id.includes('~')) return svg(familyDish(id));
 if (id.startsWith('g:')) return svg(guessDish(id.slice(2)));
 if (GOODS[id]) return svg(GOODS[id]);
 if (GROW[id]) return svg(GROW[id]);
 if (m = id.match(/^(\w+)_seed$/)) { if (CROPS[m[1]]) return svg(seedOf(m[1], CROPS[m[1]].season)); }
 if (m = id.match(/^(\w+)_sapling$/)) return svg(sapling(m[1], TREES[m[1]].glass));
 if (m = id.match(/^(\w+)_plant$/)) return svg(potted(m[1]));
 if (m = id.match(/^([a-z]+)_([a-z]+)(_seed)?$/)) { const c = FLOWER_COLOURS.find(q=>q[0]===m[2])[2]; return svg(m[3] ? flowerSeed(m[1], c) : BLOOM[m[1]](c)); }
 return svg(''); }
