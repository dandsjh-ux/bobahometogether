// Facts about every farm animal and pet: prices, feed, rhythm, coats, temperaments, treats, names.
import { HOME } from '../../world/layout.js';
import { item } from '../../data/items.js';

/** gives: item id · every: nights between products · max: products that wait for you · size: rough body {h tall, r half length} in metres */
export const KINDS = {
  hen: { name: 'Hen', plural: 'hens', home: 'coop', price: 120, feed: 1, gives: 'egg', every: 1, max: 3, sound: 'hen', size: { h: 0.55, r: 0.3 }, speed: 1.1, rhythm: 'An egg every day',
    say: ['Buk buk?', 'Bawk!', 'Cluck cluck.', 'Bu-gawk!'], treats: ['sweetcorn', 'sunflower', 'strawberry', 'raspberry', 'wheat'],
    names: ['Pippa', 'Dot', 'Clucky', 'Marigold', 'Henrietta', 'Saffron', 'Biscuit', 'Peep', 'Nutmeg', 'Olive'],
    coats: [{ id: 'chestnut', name: 'Chestnut', main: '#b5603a', belly: '#d58c5a', tip: '#7d3f28' }, { id: 'snow', name: 'Snow', main: '#fbf4e6', belly: '#ffffff', tip: '#e6dcc8' }, { id: 'honey', name: 'Honey', main: '#e0a850', belly: '#f3d08c', tip: '#b87a34' }, { id: 'plum', name: 'Plum black', main: '#4a4050', belly: '#6c5f72', tip: '#2f2936' }, { id: 'speckle', name: 'Speckled', main: '#b9aea2', belly: '#e9e1d6', tip: '#6f645c', pattern: 'freckles' }] },
  duck: { name: 'Duck', plural: 'ducks', home: 'coop', price: 160, feed: 1, gives: 'duckegg', every: 2, max: 2, sound: 'duck', size: { h: 0.55, r: 0.32 }, speed: 1, rhythm: 'An egg every 2 days',
    say: ['Quack.', 'Quack quack!', 'Mwak?', 'Quaaack.'], treats: ['peas', 'cucumber', 'raspberry', 'springonion', 'sweetcorn'],
    names: ['Puddle', 'Waddle', 'Bill', 'Lily', 'Splash', 'Drizzle', 'Pebble', 'Mabel', 'Sprinkle', 'Tug'],
    coats: [{ id: 'white', name: 'Milk white', main: '#fdf8ec', belly: '#ffffff', tip: '#e9e0cc' }, { id: 'butter', name: 'Buttercup', main: '#f8d768', belly: '#fdeeb0', tip: '#dfb044' }, { id: 'mallard', name: 'Mallard', main: '#b59d7e', belly: '#e6d8c0', tip: '#3f7d5a', head: '#3f7d5a', pattern: 'socks' }, { id: 'cocoa', name: 'Cocoa', main: '#8a6248', belly: '#c69f7c', tip: '#5e412f' }] },
  rabbit: { name: 'Rabbit', plural: 'rabbits', home: 'hutch', price: 140, feed: 1, gives: 'fluff', every: 3, max: 2, sound: 'rabbit', size: { h: 0.5, r: 0.3 }, speed: 1.6, rhythm: 'Soft fluff every 3 days',
    say: ['Snff snff.', 'Thump!', 'Snuffle?', 'Nibble nibble.'], treats: ['carrot', 'radish', 'strawberry', 'mint', 'leek'],
    names: ['Clover', 'Button', 'Thistle', 'Hazel', 'Moss', 'Pumpkin', 'Tuppence', 'Bramble', 'Cotton', 'Fern'],
    coats: [{ id: 'cream', name: 'Cream', main: '#f3e2c4', belly: '#fff8ea', tip: '#d8b98c' }, { id: 'cinnamon', name: 'Cinnamon', main: '#c88a56', belly: '#f3dcbc', tip: '#96603a' }, { id: 'smoke', name: 'Smoke', main: '#a7a4ab', belly: '#ecebef', tip: '#77747e' }, { id: 'cocoa', name: 'Cocoa', main: '#7d5a45', belly: '#c7a68a', tip: '#543a2b' }, { id: 'patches', name: 'Patches', main: '#fff9ee', belly: '#ffffff', tip: '#8a6a58', pattern: 'spectacles' }] },
  goat: { name: 'Goat', plural: 'goats', home: 'barn', price: 500, feed: 2, gives: 'goatmilk', every: 1, max: 1, sound: 'goat', size: { h: 0.85, r: 0.5 }, speed: 1.5, rhythm: 'Goat milk every day',
    say: ['Meh-eh-eh!', 'Mehhh?', 'Meh. Meh!', 'Meh-eh.'], treats: ['apple', 'rosehip', 'snowcabbage', 'blackberry', 'bread'],
    names: ['Billie', 'Nibbles', 'Pickle', 'Juno', 'Pepper', 'Skip', 'Mustard', 'Basil', 'Hopscotch', 'Wren'],
    coats: [{ id: 'milk', name: 'Milk', main: '#fbf5ea', belly: '#ffffff', tip: '#dccfba' }, { id: 'toffee', name: 'Toffee', main: '#c48b55', belly: '#f2dcbb', tip: '#8d5d37' }, { id: 'slate', name: 'Slate', main: '#7f828c', belly: '#dddde2', tip: '#565963' }, { id: 'pied', name: 'Pied', main: '#fff8ec', belly: '#ffffff', tip: '#5b4438', pattern: 'marbled' }] },
  sheep: { name: 'Sheep', plural: 'sheep', home: 'barn', price: 600, feed: 2, gives: 'wool', every: 4, max: 1, sound: 'sheep', size: { h: 0.9, r: 0.55 }, speed: 1.1, rhythm: 'Wool every 4 days',
    say: ['Baa.', 'Baa-aa?', 'Baaaa!', 'Mm-baa.'], treats: ['apple', 'mint', 'wheat', 'pear', 'peas'],
    names: ['Woolly', 'Nimbus', 'Dolly', 'Marsh', 'Pudding', 'Barley', 'Mallow', 'Cumulus', 'Tufty', 'Bobbin'],
    coats: [{ id: 'cloud', name: 'Cloud', main: '#fdf7ea', belly: '#ffffff', tip: '#4d4048', face: '#4d4048' }, { id: 'oat', name: 'Oat', main: '#ecd6ae', belly: '#fbefd6', tip: '#c79f6a', face: '#f6e6c6' }, { id: 'cocoa', name: 'Cocoa', main: '#8d6a55', belly: '#b9967c', tip: '#543c30', face: '#5a4034' }, { id: 'storm', name: 'Storm', main: '#a9abb7', belly: '#d6d7df', tip: '#53545f', face: '#5a5b66' }] },
  cow: { name: 'Cow', plural: 'cows', home: 'barn', price: 900, feed: 3, gives: 'milk', every: 1, max: 1, sound: 'cow', size: { h: 1.25, r: 0.75 }, speed: 0.95, rhythm: 'Milk every day',
    say: ['Moo.', 'Mooooo.', 'Moo?', 'Mmmmoo!'], treats: ['sweetcorn', 'pumpkin', 'apple', 'potato', 'lavender'],
    names: ['Buttercup', 'Daisy', 'Dumpling', 'Mabel', 'Truffle', 'Bluebell', 'Custard', 'Rosie', 'Domino', 'Moona'],
    coats: [{ id: 'patches', name: 'Ink patches', main: '#fffaf0', belly: '#ffe9df', tip: '#453a40', pattern: 'marbled' }, { id: 'caramel', name: 'Caramel', main: '#cf935a', belly: '#f6dfbd', tip: '#9a6439' }, { id: 'cocoa', name: 'Cocoa', main: '#7b5542', belly: '#c49d80', tip: '#553828' }, { id: 'rose', name: 'Rose', main: '#e0a592', belly: '#fbe6dc', tip: '#b06f5e', pattern: 'freckles' }] },
  pony: { name: 'Pony', plural: 'ponies', home: 'stable', price: 1500, feed: 3, gives: null, every: 0, max: 0, sound: 'pony', size: { h: 1.45, r: 0.85 }, speed: 1.7, rhythm: 'Rides, and pulls the cart',
    say: ['Pffrrr.', 'Neigh!', 'Hrmph.', 'Whinny?'], treats: ['apple', 'carrot', 'pear', 'sugar', 'peas'],
    names: ['Clover', 'Star', 'Acorn', 'Toast', 'Comet', 'Hopper', 'Treacle', 'Willow', 'Captain', 'Bonnet'],
    coats: [{ id: 'chestnut', name: 'Chestnut', main: '#b26a3f', belly: '#d79a6a', tip: '#6e3d26', mane: '#f1dcb4' }, { id: 'dapple', name: 'Dapple grey', main: '#b9bcc6', belly: '#e8e9ee', tip: '#7c808c', mane: '#f7f5f2', pattern: 'freckles' }, { id: 'cream', name: 'Cream', main: '#f0dcb2', belly: '#fff6e2', tip: '#cda76c', mane: '#fffaf0' }, { id: 'cocoa', name: 'Cocoa', main: '#73503e', belly: '#a67e66', tip: '#432c21', mane: '#33231c' }] },
};
export const PETS = {
  kitten: { name: 'Kitten', plural: 'kittens', sound: 'cat', size: { h: 0.42, r: 0.26 }, speed: 3.4, say: ['Mew?', 'Mrrp!', 'Miaow.', 'Prrrp.'], treats: ['minnow', 'sardine', 'milk', 'trout', 'cheese'],
    names: ['Pudding', 'Tuppence', 'Smudge', 'Miso', 'Whisk', 'Marmalade', 'Sooty', 'Pancake', 'Olive', 'Pip'],
    coats: [{ id: 'ginger', name: 'Ginger', main: '#e8a052', belly: '#fff0d6', tip: '#c2703a', pattern: 'marbled' }, { id: 'smoke', name: 'Smoke', main: '#9b9ba6', belly: '#e9e9ef', tip: '#6e6e7a' }, { id: 'midnight', name: 'Midnight', main: '#403845', belly: '#fdf7ee', tip: '#2b2530', pattern: 'socks' }, { id: 'cream', name: 'Cream', main: '#f6e4c4', belly: '#fffaf0', tip: '#d9b27f' }, { id: 'calico', name: 'Calico', main: '#fff8ec', belly: '#ffffff', tip: '#d98848', pattern: 'spectacles' }] },
  puppy: { name: 'Puppy', plural: 'puppies', sound: 'dog', size: { h: 0.45, r: 0.3 }, speed: 3.4, say: ['Wuff!', 'Yip?', 'Boof.', 'Arf arf!'], treats: ['bread', 'cheese', 'carrot', 'apple', 'blueberry'],
    names: ['Biscuit', 'Acorn', 'Waffles', 'Scout', 'Barney', 'Crumpet', 'Teddy', 'Bean', 'Sprout', 'Poppy'],
    coats: [{ id: 'golden', name: 'Golden', main: '#e6b468', belly: '#fff0cf', tip: '#c08a45' }, { id: 'cocoa', name: 'Cocoa', main: '#805a45', belly: '#cfae93', tip: '#573b2c' }, { id: 'snow', name: 'Snow', main: '#fffaf0', belly: '#ffffff', tip: '#e2d3ba' }, { id: 'patch', name: 'Patch', main: '#fff7e8', belly: '#ffffff', tip: '#7a5644', pattern: 'spectacles' }, { id: 'fox', name: 'Foxy', main: '#d97f43', belly: '#fff3e2', tip: '#9c5530', pattern: 'dipped' }] },
};
export const kindOf = (id) => KINDS[id] || PETS[id];
/** What the creature maker is told about a coat. Extra keys are harmless where a kind does not use them. */
export const lookOf = (kind, coatId) => { const K = kindOf(kind), c = K.coats.find((q) => q.id === coatId) || K.coats[0]; return { ...c, coat: c.id, ears: c.tip, mane: c.mane || c.tip, face: c.face, pattern: c.pattern || 'plain' }; };
export const coatOf = (kind, coatId) => { const K = kindOf(kind); return K.coats.find((q) => q.id === coatId) || K.coats[0]; };

/** Five temperaments. Weights steer what an animal likes doing. */
export const TEMPERS = {
  cuddly: { name: 'Cuddly', line: 'Loves to lean on you whenever you stand still.', meet: 'leans against your leg straight away', w: { wander: 1, eat: 1, nap: 1, follow: 3, play: 0.6 } },
  playful: { name: 'Playful', line: 'Would never walk when it could bounce instead.', meet: 'bounces twice round your feet', w: { wander: 1.4, eat: 0.8, nap: 0.4, follow: 1, play: 3 } },
  sleepy: { name: 'Sleepy', line: 'Can have a snooze while standing up.', meet: 'gives a yawn, then a smile, then another yawn', w: { wander: 0.6, eat: 1, nap: 3.4, follow: 0.5, play: 0.2 } },
  nosy: { name: 'Nosy', line: 'Likes to check every pocket, and then check again.', meet: 'has already found your pocket', w: { wander: 1.7, eat: 1.5, nap: 0.6, follow: 1.8, play: 0.8 } },
  shy: { name: 'Shy', line: 'Is happiest with slow paws and quiet voices.', meet: 'peeps out from behind Alder', w: { wander: 1.2, eat: 1.3, nap: 1, follow: 0.4, play: 0.5 } },
};
export const TEMPER_IDS = Object.keys(TEMPERS);

/** Homes. yard: where they roam {x,z,w,d} centre and size. door: where they go in. All positions come from the shared map. */
const at = (b, side, out) => ({ x: b.x + side, z: b.z + b.d / 2 + out });
export const HOMES = {
  coop: { name: 'coop', the: 'the coop', build: 'coop', plot: 'coop', kinds: ['hen', 'duck'], cap: (G) => (G.builder?.has('coop2') ? 8 : 4), more: 'coop2', cost: 900, door: at(HOME.coop, 0, 0.55), yard: { x: 6, z: 43.9, w: 10.5, d: 5 }, trough: { x: 9.4, z: 43.7, a: -0.15 }, bell: { x: 8.6, z: 40.6 }, nest: { x: 3.1, z: 40.75, a: 0 } },
  hutch: { name: 'hutch', the: 'the hutch', build: 'hutch', plot: 'coop', kinds: ['rabbit'], cap: () => 4, cost: 500, door: at(HOME.hutch, 0, 0.5), yard: { x: 12.3, z: 40.4, w: 5, d: 3 }, trough: { x: 14.3, z: 38.6, a: -0.3 }, bell: { x: 9.6, z: 38.8 } },
  barn: { name: 'barn', the: 'the barn', build: 'barn', plot: 'barn', kinds: ['goat', 'sheep', 'cow'], cap: (G) => (G.builder?.has('barn2') ? 8 : 4), more: 'barn2', cost: 2500, door: at(HOME.barn, 0, 0.7), yard: { x: 55.9, z: 27.1, w: 12.6, d: 5.4 }, trough: { x: 51.2, z: 24.6, a: 0 }, bell: { x: 58.7, z: 24 } },
  stable: { name: 'stable', the: 'the stable', build: 'stable', plot: 'stable', kinds: ['pony'], cap: () => 2, cost: 3500, door: at(HOME.stable, 0, 0.7), yard: { x: 56, z: 12, w: 12.5, d: 5.6 }, trough: { x: 52.6, z: 8.6, a: 0.1 }, bell: { x: 61.4, z: 8.3 } },
};
/** Up to four hives in a gentle row on the bee meadow. */
export const HIVES = [-2.7, -0.9, 0.9, 2.7].map((o, i) => ({ x: HOME.hives.x + o, z: HOME.hives.z - (i % 2 ? 0.35 : 0) }));
export const HIVE = { price: 400, every: 3, max: 2 };
/** The small riding ring: a loop of three little jumps. a: the way the pole lies. */
export const JUMPS = [{ x: 52.3, z: 13.4, a: 0.15 }, { x: 56, z: 10.8, a: Math.PI / 2 }, { x: 60, z: 13.4, a: -0.15 }];

export const SADDLES = [{ id: 'berry', name: 'Berry blanket', col: '#D9486E', trim: '#FFF7E8', price: 80 }, { id: 'moss', name: 'Moss blanket', col: '#6d8f4e', trim: '#f4e2b0', price: 80 }, { id: 'sky', name: 'Sky blanket', col: '#6fb3dc', trim: '#fffdf6', price: 80 }, { id: 'star', name: 'Starry blanket', col: '#4b5d8c', trim: '#ffd65c', price: 160 }, { id: 'patch', name: 'Patchwork blanket', col: '#f0a24f', trim: '#8f78b8', price: 160 }];
export const TACK = [
  { id: 'softbrush', name: 'Soft brush', price: 120, note: 'Every time you brush them, they feel a little bit happier.' },
  { id: 'cart', name: 'Two-seat cart', price: 450, need: 'pony', note: 'A pony can pull you both to Thimblebrook and back again.' },
];
const OK = { bird: ['grain', 'nut', 'berry', 'leafy', 'veg', 'fruit'], grazer: ['veg', 'fruit', 'grain', 'leafy', 'herb', 'flower'], kitten: ['fish', 'dairy', 'milk'], puppy: ['bread', 'dairy', 'fruit', 'root', 'protein'] };
/** Will this animal eat that? Nothing hot, no chocolate, no mushrooms. */
export function eats(kind, key) {
  const it = item(key), t = it.tags, K = kindOf(kind); if (it.id === 'feed') return false; if (K.treats.includes(it.id)) return true;
  if (['spicy', 'cocoa', 'mushroom', 'seed', 'flowerseed', 'material'].some((q) => t.includes(q)) || ['seed', 'material', 'dish', 'gift'].includes(it.cat)) return false;
  return (OK[kind] || (kind === 'hen' || kind === 'duck' ? OK.bird : OK.grazer)).some((q) => t.includes(q));
}
/** 0 sulking · 1 so-so · 2 content · 3 happy · 4 over the moon */
export const moodOf = (a) => (a.sulk ? 0 : a.happy < 40 ? 1 : a.happy < 65 ? 2 : a.happy < 88 ? 3 : 4);
export const MOODS = ['Sulking', 'A bit quiet', 'Content', 'Happy', 'Over the moon'];
