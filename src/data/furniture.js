// Every piece of furniture, wallpaper, floor, curtain and window, plus what each room arrives with.
// Data only: the shapes are in house/models.js. A piece's front looks to +z when its turn is 0. Sizes in metres.
import { PEOPLE } from './people.js';
import { defineItems } from './items.js';

/** Colour sets: [name, frame or body, main cloth or paint, accent]. */
export const COLS = {
  cot: [['Honey and sage', '#d8a464', '#8db27c', '#fff2da'], ['Honey and berry', '#d8a464', '#d9667f', '#fff2da'], ['Cream and sky', '#f4e6cd', '#86b7d4', '#fffaf0'], ['Walnut and mustard', '#8f6142', '#e0ab43', '#fbe8c6'], ['Sage and cream', '#93ad82', '#f3dfb8', '#fff8ea'], ['Rosewood and plum', '#a8674c', '#93709f', '#f7e7ee']],
  mos: [['Moss and bark', '#84624a', '#7f9f50', '#efe2c4'], ['Toadstool', '#8f6d50', '#cf5546', '#fff3df'], ['Fern', '#6f7a50', '#a8c26a', '#f4edcf'], ['Autumn leaf', '#84583f', '#d98a3d', '#f7e3bd'], ['Stone and lichen', '#98968a', '#9fb58a', '#ecebdd']],
  ber: [['Strawberry', '#fbeadd', '#e0566f', '#fff6ee'], ['Blueberry', '#efe6f3', '#6a7fc4', '#fbf7ff'], ['Raspberry', '#eebbc3', '#c23f68', '#fff0f0'], ['Blackcurrant', '#dccbe0', '#7b5192', '#fbf1fb'], ['Gooseberry', '#f2f0d8', '#9dbb58', '#fffbe9']],
  sea: [['Driftwood and blue', '#cfbb98', '#4f93b8', '#fbf6e8'], ['Harbour red', '#f1ece0', '#cf5a4c', '#fdfaf2'], ['Lagoon', '#d9c8a4', '#4fb0a5', '#f6fbf2'], ['Deep sea', '#a8947a', '#3a6c9c', '#e9f1f2'], ['Sandy shell', '#dcc6a0', '#eeb39a', '#fff6ec']],
  moo: [['Midnight and gold', '#55609c', '#3a467f', '#f6d57a'], ['Silver moon', '#a9b2cf', '#5d6aa6', '#f3f3fb'], ['Dusk', '#7a659e', '#e49ab0', '#ffe3b0'], ['Cloud', '#dfe6f3', '#9fb4dc', '#fff6d8'], ['Deep plum', '#654d80', '#8a66aa', '#f3cf86']],
  wrk: [['Pine', '#dcb27a', '#7d9aa8', '#f3e7cf'], ['Oak and red', '#b07c4c', '#c5523f', '#f3e7cf'], ['Walnut and green', '#855c40', '#5f8a63', '#f0e3c6'], ['Grey wash', '#b7ab9a', '#d99a3d', '#f7efe0']],
  kit: [['Cream', '#f6ead0', '#8db27c', '#c98d4e'], ['Sky', '#a9cfe0', '#f7ead2', '#c98d4e'], ['Berry', '#d9667f', '#fbeadd', '#c98d4e'], ['Mint', '#a8d3b8', '#fff3dc', '#b77c4a'], ['Butter', '#f3cf73', '#fff3dc', '#a8673f'], ['Midnight', '#56658f', '#f2e4c8', '#c98d4e']],
  kid: [['Bright', '#f2b33d', '#e2594f', '#5aa7c7'], ['Pastel', '#f7c6d0', '#a9d8c6', '#ffe08f'], ['Jungle', '#8fbf5f', '#f0913e', '#f7e39a'], ['Space', '#5e69ab', '#f4c64f', '#d9e2f5']],
  gar: [['Painted white', '#faf3e4', '#6fa35a', '#e98aa3'], ['Sage', '#93b183', '#5c8f4c', '#f3c34f'], ['Natural', '#c08e58', '#6fa35a', '#e2604f'], ['Sky', '#9cc6dc', '#5c9a55', '#f7c9d4'], ['Berry', '#c85a72', '#6fa35a', '#fbe6c8']],
  sto: [['Grey stone', '#b9b2a6', '#8f8a80', '#8fa866'], ['Warm stone', '#d8bf9b', '#b39a78', '#8fa866'], ['Mossy stone', '#a3a990', '#7d8766', '#8fb457'], ['Terracotta', '#cf7f58', '#a85f42', '#7fa35a']],
  fes: [['Holly', '#84583f', '#3f7d4a', '#d94a4a'], ['Snow', '#cdb592', '#8fb9c9', '#f7f5f0'], ['Candy', '#f2e3cf', '#e2617b', '#fff6ee'], ['Gold', '#8f6142', '#2f6b57', '#f0bf4c']],
  one: [['As it is', '#d8a464', '#8db27c', '#fff2da']],
};

/** Catalogue pages. `need` = the best cosiness your home has ever reached. */
export const PAGES = [
  { id: 'cottage', name: 'Cottage', need: 0, note: 'Warm honey wood, pretty buttons and soft patchwork' },
  { id: 'kitchen', name: 'Kitchen', need: 0, note: 'Everything for pans, pies and pots of jam' },
  { id: 'garden', name: 'Garden', need: 0, note: 'Winding paths, glowing lanterns and places to nap' },
  { id: 'workshop', name: 'Workshop', need: 40, note: 'Sturdy benches, good books and useful bits' },
  { id: 'berry', name: 'Berry', need: 60, note: 'As sweet as the cherry on a trifle' },
  { id: 'mossy', name: 'Mossy', need: 90, note: 'Logs, toadstools and soft mossy green' },
  { id: 'sea', name: 'Sea', need: 125, note: 'Driftwood, cheery stripes and seaside shells' },
  { id: 'play', name: 'Kids’ play', need: 165, note: 'Toys, tents and happy little tunes' },
  { id: 'moon', name: 'Moonlight', need: 210, note: 'Twinkly stars, clouds and midnight blue' },
  { id: 'festive', name: 'Festive', need: 260, note: 'Festival cheer, all the year round' },
  { id: 'rare', name: 'Treasures', need: 0, note: 'Ribbon prizes, treasures and portraits of friends' },
];

export const FURN = {};
/** id, name, page, layer, price in buttons, [width, depth, height], extras. */
function F(id, name, page, layer, price, [w, d, h], o = {}) {
  FURN[id] = { id, name, page, layer, price, w, d, h, m: id, s: { cottage: 'cot', mossy: 'mos', berry: 'ber', sea: 'sea', moon: 'moo' }[page], cols: { cottage: 'cot', kitchen: 'kit', garden: 'gar', workshop: 'wrk', berry: 'ber', mossy: 'mos', sea: 'sea', play: 'kid', moon: 'moo', festive: 'fes', rare: 'one' }[page], cosy: 3, out: page === 'garden' ? 'only' : false, tags: [], ...o };
  if (typeof FURN[id].tags === 'string') FURN[id].tags = FURN[id].tags.split(' ');
}
/** Something to stand small things on: [height, width, depth, x, z]. */
const top = (...s) => s;
const SOFA = [{ x: -0.36, y: 0.36, z: 0.06, pose: 'sit' }, { x: 0.36, y: 0.36, z: 0.06, pose: 'sit' }], ONE = (y, z = 0.03, pose = 'sit') => [{ x: 0, y, z, pose }];
const BED2 = [{ x: -0.4, y: 0.56, z: 0.05, pose: 'sleep' }, { x: 0.4, y: 0.56, z: 0.05, pose: 'sleep' }], BED1 = [{ x: 0, y: 0.56, z: 0.05, pose: 'sleep' }];

// ------------------------------------------------------------ five matching sets
const SETS = [
  // page, prefix, price factor, names
  ['cottage', 'cot', 1, { bed: 'Patchwork bed', bed1: 'Little patchwork bed', sofa: 'Button sofa', arm: 'Button armchair', chair: 'Kitchen chair', table: 'Round table', side: 'Lamp table', dresser: 'Cottage dresser', shelf: 'Cottage bookshelf', robe: 'Cottage wardrobe', flamp: 'Standing lamp', tlamp: 'Bedside lamp', sconce: 'Wall lamp', rug: 'Braided rug', pic: 'Cottage painting', clock: 'Button clock', plant: 'Geranium pot' }],
  ['mossy', 'mos', 1.25, { bed: 'Log bed', sofa: 'Moss sofa', arm: 'Moss armchair', chair: 'Twig chair', table: 'Tree stump table', side: 'Toadstool table', dresser: 'Hollow log dresser', shelf: 'Branch bookshelf', robe: 'Woodland wardrobe', flamp: 'Toadstool lamp', tlamp: 'Acorn lamp', sconce: 'Firefly jar', rug: 'Leaf rug', pic: 'Fern picture', clock: 'Bark clock', plant: 'Fern in a pot' }],
  ['berry', 'ber', 1.2, { bed: 'Sweetheart bed', sofa: 'Berry sofa', arm: 'Berry armchair', chair: 'Heart chair', table: 'Scalloped table', side: 'Jam pot table', dresser: 'Berry dresser', shelf: 'Berry bookshelf', robe: 'Berry wardrobe', flamp: 'Strawberry lamp', tlamp: 'Blossom lamp', sconce: 'Petal wall lamp', rug: 'Heart rug', pic: 'Strawberry picture', clock: 'Cake clock', plant: 'Strawberry pot' }],
  ['sea', 'sea', 1.3, { bed: 'Seashell bed', sofa: 'Harbour sofa', arm: 'Harbour armchair', chair: 'Deckside chair', table: 'Rope spool table', side: 'Barrel table', dresser: 'Driftwood dresser', shelf: 'Rowing boat shelf', robe: 'Beach hut wardrobe', flamp: 'Lighthouse lamp', tlamp: 'Shell lamp', sconce: 'Ship’s lantern', rug: 'Wave rug', pic: 'Little boat picture', clock: 'Ship’s wheel clock', plant: 'Seagrass pot' }],
  ['moon', 'moo', 1.45, { bed: 'Crescent moon bed', sofa: 'Cloud sofa', arm: 'Cloud armchair', chair: 'Star chair', table: 'Full moon table', side: 'Star table', dresser: 'Midnight dresser', shelf: 'Constellation shelf', robe: 'Midnight wardrobe', flamp: 'Moon lamp', tlamp: 'Star lamp', sconce: 'Hanging star', rug: 'Night sky rug', pic: 'Moonrise picture', clock: 'Moon clock', plant: 'Moonflower pot' }],
];
for (const [page, p, k, N] of SETS) {
  const pr = (n) => Math.round((n * k) / 5) * 5, id = (q) => `${p}_${q}`;
  F(id('bed'), N.bed, page, 'floor', pr(260), [1.75, 2, 1.15], { m: 'bed', use: 'bed', seat: BED2, cosy: 9, tags: 'bed comfy' });
  if (N.bed1) F(id('bed1'), N.bed1, page, 'floor', pr(170), [1, 2, 1.1], { m: 'bed', use: 'bed', seat: BED1, cosy: 7, tags: 'bed comfy' });
  F(id('sofa'), N.sofa, page, 'floor', pr(220), [1.75, 0.85, 0.9], { m: 'sofa', use: 'sofa', seat: SOFA, cosy: 8, tags: 'sofa comfy' });
  F(id('arm'), N.arm, page, 'floor', pr(130), [1, 0.85, 0.9], { m: 'sofa', use: 'sofa', seat: ONE(0.36, 0.06), cosy: 6, tags: 'sofa armchair comfy' });
  F(id('chair'), N.chair, page, 'floor', pr(45), [0.5, 0.5, 0.85], { m: 'chair', use: 'sofa', seat: ONE(0.36), cosy: 2, out: true, tags: 'chair' });
  F(id('table'), N.table, page, 'floor', pr(90), [1.1, 1.1, 0.6], { m: 'table', surf: top([0.6, 0.8, 0.8, 0, 0]), cosy: 4, out: true, tags: 'table' });
  F(id('side'), N.side, page, 'floor', pr(50), [0.5, 0.5, 0.5], { m: 'side', surf: top([0.5, 0.36, 0.36, 0, 0]), cosy: 2, out: true, tags: 'table' });
  F(id('dresser'), N.dresser, page, 'floor', pr(140), [1.1, 0.5, 0.75], { m: 'dresser', use: 'chest', surf: top([0.75, 1, 0.38, 0, 0]), cosy: 4, tags: 'storage' });
  F(id('shelf'), N.shelf, page, 'floor', pr(160), [1, 0.4, 1.6], { m: 'shelf', use: 'bookshelf', surf: top([1.6, 0.86, 0.3, 0, 0], [0.86, 0.36, 0.26, 0.24, 0.03]), cosy: 5, tags: 'books' });
  F(id('robe'), N.robe, page, 'floor', pr(230), [1.1, 0.6, 1.75], { m: 'robe', use: 'wardrobe', cosy: 4, tags: 'storage wardrobe' });
  F(id('flamp'), N.flamp, page, 'floor', pr(75), [0.5, 0.5, 1.5], { m: 'flamp', light: { y: 1.25, r: 3.6, k: 1 }, use: 'lamp', cosy: 4, tags: 'lamp' });
  F(id('tlamp'), N.tlamp, page, 'top', pr(45), [0.3, 0.3, 0.5], { m: 'tlamp', light: { y: 0.4, r: 2.8, k: 0.8 }, use: 'lamp', cosy: 3, tags: 'lamp' });
  F(id('sconce'), N.sconce, page, 'wall', pr(55), [0.35, 0.25, 0.5], { m: 'sconce', light: { y: 0.3, r: 3, k: 0.8 }, y: 1.4, cosy: 3, tags: 'lamp' });
  F(id('rug'), N.rug, page, 'rug', pr(70), p === 'cot' || p === 'ber' ? [2.25, p === 'cot' ? 2.25 : 2, 0.03] : [2.5, 1.75, 0.03], { m: 'rug', cosy: 6, out: true, tags: 'rug comfy' });
  F(id('pic'), N.pic, page, 'wall', pr(35), [0.75, 0.08, 0.6], { m: 'pic', y: 1.35, cosy: 3, tags: 'picture' });
  F(id('clock'), N.clock, page, 'wall', pr(50), [0.5, 0.1, 0.5], { m: 'clock', y: 1.6, cosy: 2, tags: 'clock' });
  F(id('plant'), N.plant, page, 'top', pr(30), [0.4, 0.4, 0.55], { m: 'plant', cosy: 3, out: true, tags: 'plant' });
}
// ------------------------------------------------------------ cottage extras: bath, hearth, storage
F('mirror_old', 'Old standing mirror', 'cottage', 'floor', 90, [0.7, 0.45, 1.6], { use: 'mirror', cosy: 3, tags: 'mirror' });
F('chest', 'Blanket chest', 'cottage', 'floor', 80, [1, 0.55, 0.5], { use: 'chest', surf: top([0.5, 0.86, 0.4, 0, 0]), cosy: 3, tags: 'storage' });
F('hearth', 'Stone hearth', 'cottage', 'floor', 320, [1.75, 0.7, 1.35], { use: 'hearth', light: { y: 0.45, r: 4, k: 1.1, day: 0.5 }, surf: top([1.05, 1.6, 0.36, 0, -0.08]), cosy: 10, tags: 'fire lamp comfy' });
F('bath', 'Claw foot bath', 'cottage', 'floor', 280, [1.75, 0.95, 0.75], { use: 'bath', seat: [{ x: -0.3, y: 0.22, z: 0, pose: 'sit', turn: Math.PI / 2 }, { x: 0.4, y: 0.22, z: 0, pose: 'sit', turn: -Math.PI / 2 }], cols: 'kit', cosy: 8, tags: 'bath comfy' });
F('basin', 'Wash basin', 'cottage', 'floor', 110, [0.7, 0.5, 1.3], { cols: 'kit', cosy: 3, use: 'basin', tags: 'bath' });
F('towels', 'Towel rail', 'cottage', 'floor', 55, [0.75, 0.35, 0.85], { cosy: 3, tags: 'bath' });
F('laundry', 'Laundry basket', 'cottage', 'floor', 35, [0.5, 0.5, 0.6], { cosy: 2, tags: 'bath' });
F('bathmat', 'Fluffy bath mat', 'cottage', 'rug', 35, [1.1, 0.75, 0.04], { cosy: 3, tags: 'rug bath' });
F('duck_toy', 'Bath duck', 'cottage', 'top', 15, [0.25, 0.25, 0.25], { cols: 'kid', cosy: 2, tags: 'toy bath' });
F('pouffe', 'Button pouffe', 'cottage', 'floor', 45, [0.6, 0.6, 0.4], { use: 'sofa', seat: ONE(0.38, 0), cosy: 3, tags: 'comfy' });
F('winseat', 'Window seat', 'cottage', 'floor', 150, [1.75, 0.65, 0.5], { use: 'sofa', seat: SOFA, cosy: 7, tags: 'sofa comfy' });
F('longclock', 'Grandfather clock', 'cottage', 'floor', 210, [0.55, 0.45, 1.85], { cosy: 4, tags: 'clock' });
F('radio', 'Wooden radio', 'cottage', 'top', 95, [0.45, 0.3, 0.35], { use: 'radio', cosy: 5, tags: 'music' });
F('vase', 'Clay vase', 'cottage', 'top', 25, [0.25, 0.25, 0.35], { use: 'vase', cosy: 3, out: true, tags: 'flowers' });
F('vase_tall', 'Tall vase', 'cottage', 'floor', 45, [0.4, 0.4, 0.7], { use: 'vase', cosy: 3, out: true, tags: 'flowers' });
F('vase_jug', 'Milk jug vase', 'cottage', 'top', 30, [0.25, 0.25, 0.3], { use: 'vase', cols: 'kit', cosy: 3, out: true, tags: 'flowers' });
F('doormat', 'Paw print mat', 'cottage', 'rug', 20, [1, 0.6, 0.03], { cosy: 2, out: true, tags: 'rug' });
F('screen', 'Folding screen', 'cottage', 'floor', 120, [1.5, 0.4, 1.5], { cosy: 3, tags: '' });
F('coats', 'Coat stand', 'cottage', 'floor', 50, [0.55, 0.55, 1.6], { cosy: 2, tags: 'storage' });
F('knitting', 'Knitting basket', 'cottage', 'top', 40, [0.45, 0.45, 0.4], { cosy: 4, tags: 'comfy' });
F('bigplant', 'Big leafy plant', 'cottage', 'floor', 85, [0.75, 0.75, 1.5], { cosy: 5, out: true, tags: 'plant' });
F('hangplant', 'Hanging ivy', 'cottage', 'wall', 40, [0.5, 0.35, 0.6], { y: 1.5, cosy: 3, tags: 'plant' });
F('wallshelf', 'Little wall shelf', 'cottage', 'wall', 45, [0.9, 0.3, 0.3], { y: 1.2, surf: top([0.06, 0.82, 0.24, 0, 0.15]), cosy: 2, tags: 'storage' });
F('home_book', 'The Home Book', 'cottage', 'top', 0, [0.5, 0.4, 0.12], { use: 'homebook', got: 'This book has always been here, waiting for you.', cosy: 4, tags: 'books' });
// ------------------------------------------------------------ kitchen
F('stove', 'Little stove', 'kitchen', 'floor', 180, [0.85, 0.7, 1], { use: 'stove', light: { y: 0.35, r: 1.8, k: 0.5 }, cosy: 5, tags: 'kitchen fire' });
F('counter', 'Kitchen counter', 'kitchen', 'floor', 85, [1.25, 0.6, 0.65], { use: 'cupboard', surf: top([0.65, 1.14, 0.48, 0, 0]), cosy: 3, tags: 'kitchen' });
F('sink', 'Kitchen sink', 'kitchen', 'floor', 120, [1.1, 0.6, 0.95], { use: 'basin', surf: top([0.65, 0.3, 0.44, 0.36, 0]), cosy: 3, tags: 'kitchen' });
F('island', 'Kitchen island', 'kitchen', 'floor', 170, [1.5, 0.85, 0.7], { surf: top([0.7, 1.4, 0.74, 0, 0]), cosy: 5, tags: 'kitchen table' });
F('icebox', 'Icebox', 'kitchen', 'floor', 160, [0.7, 0.65, 1.35], { use: 'fridge', cosy: 4, tags: 'kitchen' });
F('bowl', 'Mixing bowl', 'kitchen', 'top', 35, [0.4, 0.4, 0.25], { use: 'bowl', cosy: 2, tags: 'kitchen' });
F('teapot', 'Big teapot', 'kitchen', 'top', 40, [0.4, 0.3, 0.32], { use: 'teapot', cosy: 4, tags: 'kitchen' });
F('oven', 'Baking oven', 'kitchen', 'floor', 260, [1, 0.75, 1.25], { use: 'oven', light: { y: 0.45, r: 2, k: 0.6 }, surf: top([0.9, 0.84, 0.4, 0, 0.1]), cosy: 6, tags: 'kitchen fire' });
F('jampot', 'Jam pot', 'kitchen', 'top', 150, [0.4, 0.4, 0.42], { use: 'jampot', cosy: 4, tags: 'kitchen' });
F('cheesecrock', 'Cheese crock', 'kitchen', 'top', 180, [0.4, 0.4, 0.42], { use: 'cheesecrock', cosy: 4, tags: 'kitchen' });
F('mill', 'Flour mill', 'kitchen', 'floor', 220, [0.75, 0.75, 1], { use: 'mill', cosy: 4, tags: 'kitchen' });
F('spicerack', 'Spice rack', 'kitchen', 'wall', 45, [0.75, 0.18, 0.5], { y: 1.2, cosy: 3, tags: 'kitchen' });
F('platerack', 'Plate rack', 'kitchen', 'wall', 60, [1, 0.25, 0.6], { y: 1.2, cosy: 3, tags: 'kitchen' });
F('panrack', 'Copper pans', 'kitchen', 'wall', 70, [1, 0.2, 0.6], { y: 1.2, cosy: 4, tags: 'kitchen' });
F('breadbin', 'Bread bin', 'kitchen', 'top', 30, [0.45, 0.3, 0.3], { cosy: 2, tags: 'kitchen' });
F('fruitbowl', 'Fruit bowl', 'kitchen', 'top', 30, [0.4, 0.4, 0.25], { cosy: 3, tags: 'kitchen' });
F('cakestand', 'Cake stand', 'kitchen', 'top', 45, [0.4, 0.4, 0.4], { cosy: 4, tags: 'kitchen' });
F('teaset', 'Tea for two', 'kitchen', 'top', 35, [0.45, 0.4, 0.18], { cosy: 4, tags: 'kitchen' });
F('jamjars', 'Row of jam jars', 'kitchen', 'top', 30, [0.6, 0.25, 0.25], { cosy: 3, tags: 'kitchen jam' });
F('scales', 'Kitchen scales', 'kitchen', 'top', 40, [0.35, 0.3, 0.4], { cosy: 2, tags: 'kitchen' });
F('highstool', 'High stool', 'kitchen', 'floor', 40, [0.45, 0.45, 0.6], { use: 'sofa', seat: ONE(0.55, 0), cosy: 2, tags: 'chair' });
F('churn', 'Milk churn', 'kitchen', 'floor', 50, [0.45, 0.45, 0.75], { use: 'churn', cosy: 2, out: true, tags: 'kitchen' });
F('larder', 'Jam shelves', 'kitchen', 'floor', 170, [1.25, 0.45, 1.6], { use: 'cupboard', cosy: 5, tags: 'kitchen jam storage' });
F('cheeserack', 'Cheese rack', 'kitchen', 'floor', 130, [0.9, 0.45, 1.2], { use: 'cupboard', cosy: 4, tags: 'kitchen storage' });
F('barrel', 'Oak barrel', 'kitchen', 'floor', 55, [0.65, 0.65, 0.75], { use: 'chest', cols: 'wrk', surf: top([0.75, 0.44, 0.44, 0, 0]), cosy: 2, out: true, tags: 'storage' });
// ------------------------------------------------------------ workshop, library and study
F('craftbench', 'Craft bench', 'workshop', 'floor', 220, [1.75, 0.8, 1.15], { use: 'craft', surf: top([0.64, 0.7, 0.4, -0.42, 0.12]), cosy: 5, tags: 'craft' });
F('toolwall', 'Tool board', 'workshop', 'wall', 60, [1.25, 0.12, 0.75], { y: 1.2, cosy: 3, tags: 'craft' });
F('sewing', 'Sewing table', 'workshop', 'floor', 180, [1.1, 0.6, 0.95], { use: 'craft', cosy: 5, tags: 'craft' });
F('loom', 'Weaving loom', 'workshop', 'floor', 210, [1.1, 0.7, 1.35], { cosy: 5, tags: 'craft' });
F('spinwheel', 'Spinning wheel', 'workshop', 'floor', 160, [0.9, 0.5, 1.05], { cosy: 4, tags: 'craft' });
F('easel', 'Painting easel', 'workshop', 'floor', 75, [0.75, 0.6, 1.4], { cosy: 4, out: true, tags: 'craft' });
F('paints', 'Paint pots', 'workshop', 'top', 25, [0.4, 0.3, 0.2], { cosy: 2, tags: 'craft' });
F('toolbox', 'Toolbox', 'workshop', 'top', 30, [0.5, 0.28, 0.3], { cosy: 2, tags: 'craft' });
F('crates', 'Stacked crates', 'workshop', 'floor', 45, [0.9, 0.55, 0.95], { use: 'chest', cosy: 2, out: true, tags: 'storage' });
F('lantern_oil', 'Oil lantern', 'workshop', 'top', 40, [0.28, 0.28, 0.45], { light: { y: 0.22, r: 3, k: 0.9 }, use: 'lamp', cosy: 3, out: true, tags: 'lamp' });
F('bookcase', 'Tall bookcase', 'workshop', 'floor', 240, [1.25, 0.45, 2], { use: 'bookshelf', cosy: 7, tags: 'books' });
F('ladderlib', 'Library ladder', 'workshop', 'floor', 70, [0.6, 0.55, 1.75], { cosy: 2, tags: 'books' });
F('desk', 'Writing desk', 'workshop', 'floor', 130, [1.25, 0.65, 0.62], { surf: top([0.62, 1.1, 0.48, 0, 0]), cosy: 4, tags: 'table books' });
F('globe', 'Spinning globe', 'workshop', 'floor', 110, [0.55, 0.55, 0.95], { cosy: 4, tags: 'books' });
F('bookpile', 'Pile of books', 'workshop', 'top', 25, [0.4, 0.35, 0.35], { cosy: 3, tags: 'books' });
F('readlamp', 'Reading lamp', 'workshop', 'top', 45, [0.35, 0.3, 0.5], { light: { y: 0.4, r: 2.6, k: 0.8 }, use: 'lamp', cosy: 3, tags: 'lamp' });
F('starchart', 'Star chart', 'workshop', 'wall', 80, [1.1, 0.08, 0.8], { y: 1.2, cosy: 4, tags: 'picture stars' });
F('telescope', 'Brass telescope', 'workshop', 'floor', 450, [0.9, 0.9, 1.35], { use: 'telescope', cosy: 6, out: true, tags: 'stars' });
F('pinboard', 'Pinboard', 'workshop', 'wall', 35, [0.9, 0.08, 0.65], { y: 1.25, cosy: 3, tags: 'picture' });
F('rope_rug', 'Rope rug', 'workshop', 'rug', 60, [1.75, 1.75, 0.03], { cosy: 5, tags: 'rug comfy' });
// ------------------------------------------------------------ play and music
F('arcade', 'Arcade cabinet', 'play', 'floor', 420, [0.8, 0.75, 1.6], { use: 'arcade', light: { y: 1, r: 2, k: 0.5 }, cosy: 6, tags: 'toy' });
F('bunk', 'Bunk bed', 'play', 'floor', 340, [1.1, 2, 1.75], { use: 'bed', seat: [{ x: 0, y: 0.42, z: 0.05, pose: 'sleep' }, { x: 0, y: 1.32, z: 0.05, pose: 'sleep' }], cosy: 9, tags: 'bed comfy' });
F('toybox', 'Toy box', 'play', 'floor', 70, [0.9, 0.55, 0.6], { cosy: 4, tags: 'toy storage' });
F('rockpony', 'Rocking pony', 'play', 'floor', 120, [0.45, 1, 0.9], { use: 'sofa', seat: ONE(0.52, -0.05), cosy: 5, tags: 'toy' });
F('blocks', 'Building blocks', 'play', 'top', 25, [0.45, 0.4, 0.4], { cosy: 3, tags: 'toy' });
F('tent', 'Play tent', 'play', 'floor', 180, [1.5, 1.5, 1.7], { use: 'sofa', seat: ONE(0.08, 0.1), cosy: 7, out: true, tags: 'toy comfy' });
F('clothbunny', 'Cloth bunny', 'play', 'top', 45, [0.4, 0.35, 0.55], { cosy: 5, tags: 'toy comfy' });
F('train', 'Wooden train', 'play', 'top', 55, [0.75, 0.25, 0.25], { cosy: 4, tags: 'toy' });
F('puppets', 'Puppet theatre', 'play', 'floor', 190, [1.25, 0.6, 1.5], { cosy: 5, tags: 'toy' });
F('kite', 'Wall kite', 'play', 'wall', 45, [0.75, 0.08, 1], { y: 1, cosy: 3, tags: 'toy picture' });
F('hoprug', 'Hopscotch rug', 'play', 'rug', 80, [1, 2.5, 0.03], { cosy: 5, out: true, tags: 'rug toy' });
F('balls', 'Basket of balls', 'play', 'floor', 40, [0.55, 0.55, 0.5], { cosy: 3, tags: 'toy' });
F('piano', 'Upright piano', 'play', 'floor', 480, [1.5, 0.75, 1.2], { use: 'instrument', cols: 'cot', surf: top([1.2, 1.36, 0.3, 0, -0.18]), cosy: 8, tags: 'music' });
F('fiddle', 'Fiddle on a stand', 'play', 'floor', 220, [0.5, 0.45, 1.05], { use: 'instrument', cols: 'cot', cosy: 5, tags: 'music' });
F('drum', 'Festival drum', 'play', 'floor', 160, [0.75, 0.75, 0.65], { use: 'instrument', cosy: 5, tags: 'music' });
F('xylophone', 'Rainbow xylophone', 'play', 'floor', 140, [1.1, 0.6, 0.6], { use: 'instrument', cosy: 5, tags: 'music' });
F('musicstand', 'Music stand', 'play', 'floor', 35, [0.5, 0.45, 1.1], { cols: 'cot', cosy: 2, tags: 'music' });
F('gramophone', 'Gramophone', 'play', 'top', 160, [0.5, 0.5, 0.75], { use: 'radio', cols: 'cot', cosy: 6, tags: 'music' });
// ------------------------------------------------------------ garden
const G = (id, name, price, size, o = {}) => F(id, name, 'garden', 'garden', price, size, o);
G('path_stone', 'Stone path', 6, [1, 1, 0.04], { layer: 'rug', cols: 'sto', path: true, cosy: 0.3, tags: 'path' });
G('path_brick', 'Brick path', 8, [1, 1, 0.04], { layer: 'rug', cols: 'sto', path: true, cosy: 0.3, tags: 'path' });
G('path_wood', 'Plank path', 6, [1, 1, 0.05], { layer: 'rug', path: true, cosy: 0.3, tags: 'path' });
G('steps', 'Stepping stones', 8, [1, 1, 0.05], { layer: 'rug', cols: 'sto', path: true, cosy: 0.4, tags: 'path' });
G('fence', 'Picket fence', 10, [1, 0.2, 0.75], { cosy: 0.3, line: true, tags: 'fence' });
G('fence_rail', 'Rail fence', 8, [1, 0.2, 0.7], { cosy: 0.3, line: true, tags: 'fence' });
G('hedge', 'Clipped hedge', 14, [1, 0.45, 0.75], { cosy: 0.5, line: true, tags: 'fence plant' });
G('gatearch', 'Garden arch', 95, [1.75, 0.5, 2.1], { walk: true, cosy: 5, tags: 'arch' });
G('rosearch', 'Rose arch', 130, [1.75, 0.6, 2.2], { walk: true, cosy: 7, tags: 'arch flowers plant' });
G('trellis', 'Climbing trellis', 50, [1.25, 0.35, 1.6], { cosy: 4, tags: 'plant' });
G('lantern_g', 'Garden lantern', 45, [0.4, 0.4, 1.25], { light: { y: 1.05, r: 3.4, k: 0.9 }, cosy: 4, tags: 'lamp lantern' });
G('lantern_s', 'Stone lantern', 70, [0.55, 0.55, 0.95], { cols: 'sto', light: { y: 0.6, r: 3, k: 0.8 }, cosy: 4, tags: 'lamp lantern' });
G('festoon', 'String of lights', 85, [2.5, 0.3, 1.9], { light: { y: 1.5, r: 3.4, k: 0.9 }, walk: true, cosy: 6, tags: 'lamp lantern' });
G('hammock', 'Garden hammock', 160, [2.5, 1, 1.2], { use: 'sofa', seat: [{ x: 0, y: 0.42, z: 0, pose: 'lie', turn: Math.PI / 2 }], cosy: 8, tags: 'comfy' });
G('swing', 'Swing seat', 240, [2, 1.1, 1.9], { use: 'sofa', seat: [{ x: -0.36, y: 0.42, z: 0, pose: 'sit' }, { x: 0.36, y: 0.42, z: 0, pose: 'sit' }], cosy: 9, tags: 'comfy' });
G('gbench', 'Garden bench', 75, [1.6, 0.65, 0.85], { use: 'sofa', seat: SOFA, cosy: 4, tags: 'bench' });
G('logbench', 'Log bench', 45, [1.6, 0.5, 0.42], { cols: 'mos', use: 'sofa', seat: [{ x: -0.36, y: 0.38, z: 0, pose: 'sit' }, { x: 0.36, y: 0.38, z: 0, pose: 'sit' }], cosy: 3, tags: 'bench' });
G('deckchair', 'Deck chair', 55, [0.75, 1, 0.9], { cols: 'sea', use: 'sofa', seat: ONE(0.3, 0), cosy: 4, tags: 'bench comfy' });
G('gtable', 'Garden table', 80, [1.1, 1.1, 0.6], { surf: top([0.6, 0.8, 0.8, 0, 0]), cosy: 3, tags: 'table' });
G('parasol', 'Sun parasol', 95, [0.6, 0.6, 2.1], { cosy: 4, tags: '' });
G('goven', 'Clay oven', 280, [1.35, 1.1, 1.35], { cols: 'sto', use: 'oven', light: { y: 0.6, r: 2.4, k: 0.8 }, cosy: 7, tags: 'fire' });
G('firepit', 'Fire pit', 110, [1.1, 1.1, 0.45], { cols: 'sto', use: 'hearth', light: { y: 0.4, r: 4, k: 1.1 }, cosy: 7, tags: 'fire lamp' });
G('bird_bath', 'Bird bath', 90, [0.75, 0.75, 0.85], { cols: 'sto', cosy: 5, tags: 'birdbath' });
G('nest_box', 'Nest box', 60, [0.4, 0.4, 1.6], { cosy: 4, tags: 'nestbox' });
G('fountain', 'Little fountain', 320, [1.5, 1.5, 1.2], { cols: 'sto', cosy: 8, tags: 'water' });
G('gnome_bear', 'Bear gnome', 40, [0.4, 0.4, 0.6], { cosy: 3, tags: 'gnome' });
G('gnome_frog', 'Frog gnome', 40, [0.4, 0.4, 0.5], { cosy: 3, tags: 'gnome' });
G('gnome_snail', 'Snail gnome', 40, [0.5, 0.4, 0.45], { cosy: 3, tags: 'gnome' });
G('planter', 'Flower planter', 45, [1, 0.45, 0.6], { use: 'planter', cosy: 4, tags: 'flowers plant' });
G('barrow', 'Flower barrow', 80, [0.75, 1.25, 0.75], { cosy: 5, tags: 'flowers plant' });
G('urn', 'Garden urn', 65, [0.6, 0.6, 0.95], { cols: 'sto', cosy: 4, tags: 'plant' });
G('topiary', 'Bear topiary', 120, [0.75, 0.75, 1.35], { cosy: 5, tags: 'plant' });
G('windmill', 'Garden windmill', 70, [0.5, 0.5, 1.2], { cosy: 3, tags: '' });
G('chimes', 'Wind chimes', 55, [0.6, 0.4, 1.6], { cosy: 4, use: 'chimes', tags: 'music' });
G('skep', 'Straw beehive', 65, [0.6, 0.6, 0.85], { cosy: 3, tags: '' });
G('picnic', 'Picnic rug', 60, [2, 1.75, 0.03], { layer: 'rug', cols: 'cot', cosy: 5, tags: 'rug comfy' });
G('signpost', 'Little signpost', 30, [0.6, 0.3, 1.2], { cosy: 2, tags: '' });
// ------------------------------------------------------------ festive
F('winter_tree', 'Winter tree', 'festive', 'floor', 180, [1.1, 1.1, 1.9], { light: { y: 1, r: 3.2, k: 0.8 }, cosy: 9, out: true, tags: 'lamp plant' });
F('gifts', 'Pile of presents', 'festive', 'floor', 70, [0.9, 0.7, 0.65], { cosy: 5, out: true, tags: '' });
F('wreath', 'Winter wreath', 'festive', 'wall', 45, [0.6, 0.12, 0.6], { y: 1.3, cosy: 4, tags: 'plant' });
F('garland', 'Long garland', 'festive', 'wall', 50, [1.5, 0.12, 0.45], { y: 1.75, light: { y: 0.2, r: 2, k: 0.4 }, cosy: 4, tags: 'plant lamp' });
F('stocking', 'Knitted stockings', 'festive', 'wall', 35, [0.75, 0.15, 0.5], { y: 1.1, cosy: 4, tags: 'comfy' });
F('bunting', 'Felt bunting', 'festive', 'wall', 35, [1.75, 0.08, 0.4], { y: 1.8, cols: 'kid', cosy: 4, tags: '' });
F('candles', 'Candle arch', 'festive', 'top', 55, [0.75, 0.2, 0.5], { light: { y: 0.4, r: 2.8, k: 0.8 }, cosy: 5, tags: 'lamp' });
F('snowglobe', 'Snow globe', 'festive', 'top', 60, [0.3, 0.3, 0.38], { cosy: 4, tags: '' });
F('pumpkin_l', 'Pumpkin lantern', 'festive', 'floor', 50, [0.6, 0.6, 0.5], { light: { y: 0.25, r: 2.6, k: 0.8 }, cosy: 4, out: true, tags: 'lamp lantern' });
F('paperlanterns', 'Paper lanterns', 'festive', 'wall', 60, [1.25, 0.3, 0.6], { y: 1.55, cols: 'kid', light: { y: 0.3, r: 3, k: 0.8 }, cosy: 5, tags: 'lamp lantern' });
F('blossom', 'Blossom branch', 'festive', 'floor', 65, [0.6, 0.6, 1.4], { cols: 'ber', cosy: 5, tags: 'flowers plant' });
F('harvest', 'Harvest basket', 'festive', 'top', 45, [0.5, 0.4, 0.35], { cosy: 4, tags: 'kitchen' });
// ------------------------------------------------------------ treasures: ribbons, prizes, portraits
const R = (id, name, layer, ribbons, size, o = {}) => F(id, name, 'rare', layer, 0, size, { ribbons, ...o });
R('teacup_chair', 'Teacup chair', 'floor', 8, [1, 0.95, 0.8], { cols: 'kit', use: 'sofa', seat: ONE(0.34, 0.05), cosy: 8, tags: 'sofa comfy' });
R('balloon_lamp', 'Balloon lamp', 'floor', 7, [0.75, 0.75, 1.75], { cols: 'kid', light: { y: 1.3, r: 3.6, k: 1 }, use: 'lamp', cosy: 7, tags: 'lamp' });
R('carousel', 'Music carousel', 'top', 9, [0.6, 0.6, 0.8], { cols: 'kid', use: 'carousel', cosy: 7, tags: 'music toy' });
R('cuckoo', 'Bluebird clock', 'wall', 6, [0.6, 0.3, 0.85], { cols: 'cot', y: 1.25, cosy: 5, tags: 'clock' });
R('stainedscreen', 'Stained glass screen', 'floor', 9, [1.5, 0.4, 1.6], { cols: 'moo', light: { y: 0.9, r: 2, k: 0.4 }, cosy: 7, tags: 'lamp' });
R('honeypot', 'Honey pot seat', 'floor', 6, [0.8, 0.8, 0.6], { use: 'sofa', seat: ONE(0.5, 0), cosy: 6, tags: 'comfy' });
R('fishtank', 'Bubble tank', 'floor', 10, [1.1, 0.5, 1.15], { cols: 'sea', light: { y: 0.8, r: 2.2, k: 0.5 }, cosy: 8, tags: 'lamp water' });
R('giantbutton', 'Giant button table', 'floor', 7, [1.1, 1.1, 0.5], { cols: 'kid', surf: top([0.5, 0.8, 0.8, 0, 0]), cosy: 6, tags: 'table' });
R('quiltbed', 'Queen bee bed', 'floor', 14, [1.75, 2, 1.4], { cols: 'kid', use: 'bed', seat: BED2, cosy: 12, tags: 'bed comfy' });
R('rainbowrug', 'Rainbow rug', 'rug', 5, [2.5, 1.5, 0.03], { cols: 'kid', cosy: 7, out: true, tags: 'rug comfy' });
const Z = (id, name, layer, size, got, o = {}) => F(id, name, 'rare', layer, 0, size, { got, prize: true, ...o });
Z('prize_blossom', 'Blossom cup', 'top', [0.35, 0.3, 0.45], 'A prize from the Blossom Picnic', { cols: 'ber', cosy: 5, tags: 'prize' });
Z('prize_seed', 'Golden seed jar', 'top', [0.3, 0.3, 0.42], 'A prize from the Seed Fair', { cosy: 5, tags: 'prize' });
Z('prize_regatta', 'Regatta boat', 'top', [0.5, 0.25, 0.55], 'A prize from the Lantern Regatta', { cols: 'sea', cosy: 5, tags: 'prize' });
Z('prize_derby', 'Golden fish', 'top', [0.45, 0.25, 0.45], 'A prize from the Fishing Derby', { cosy: 5, tags: 'prize' });
Z('prize_harvest', 'Horn of plenty', 'top', [0.5, 0.35, 0.35], 'A prize from the Harvest Table', { cosy: 5, tags: 'prize' });
Z('prize_moon', 'Moon Night lantern', 'top', [0.4, 0.35, 0.5], 'A prize from Moon Night', { cols: 'moo', light: { y: 0.28, r: 3, k: 0.9 }, cosy: 6, tags: 'prize lamp' });
Z('prize_snow', 'Little snow bear', 'top', [0.35, 0.35, 0.5], 'A prize from the Snow Bear Contest', { cols: 'fes', cosy: 5, tags: 'prize' });
Z('prize_longnight', 'Long Night candle', 'top', [0.35, 0.35, 0.5], 'A prize from The Long Night', { cols: 'fes', light: { y: 0.42, r: 3.2, k: 1 }, cosy: 6, tags: 'prize lamp' });
for (const p in PEOPLE) F('portrait_' + p, `Portrait of ${PEOPLE[p].first}`, 'rare', 'wall', 0, [0.7, 0.08, 0.8], { m: 'portrait', who: p, got: `A gift from ${PEOPLE[p].first} when you are the best of friends`, y: 1.2, cosy: 6, tags: 'picture portrait' });
// ------------------------------------------------------------ only from the craft bench
const H = (id, name, layer, size, o = {}) => F(id, name, 'workshop', layer, 0, size, { made: true, got: 'Make it at a craft bench', cosy: 5, ...o });
H('patchrug', 'Patchwork rug', 'rug', [2, 1.5, 0.03], { cols: 'cot', out: true, tags: 'rug comfy' });
H('woolpouffe', 'Woolly pouffe', 'floor', [0.7, 0.7, 0.45], { cols: 'cot', use: 'sofa', seat: ONE(0.42, 0), tags: 'comfy' });
H('driedflowers', 'Dried flower bunch', 'wall', [0.4, 0.15, 0.6], { cols: 'ber', y: 1.3, tags: 'flowers' });
H('flowerwreath', 'Flower wreath', 'wall', [0.6, 0.12, 0.6], { cols: 'ber', y: 1.3, tags: 'flowers' });
H('fluffcloud', 'Fluff cloud mobile', 'wall', [0.75, 0.45, 0.8], { cols: 'moo', y: 1.5, tags: 'comfy' });
H('woodbear', 'Carved wooden bear', 'top', [0.3, 0.3, 0.45], { cols: 'cot', out: true, tags: '' });
H('quiltwall', 'Quilted wall hanging', 'wall', [1.1, 0.08, 1], { cols: 'cot', y: 0.9, tags: 'comfy picture' });

// ------------------------------------------------------------ wallpapers, floors, curtains, windows
/** [id, name, page, price, pattern, colours…]. Drawn by house/paper.js. Free ones have price 0. */
const P = (l) => l.map(([id, name, page, price, pat, ...c]) => ({ id, name, page, price, pat, c }));
export const WALLPAPERS = P([
  ['sprig', 'Cream sprigs', 'cottage', 0, 'sprig', '#fbeed3', '#8fb37e', '#e58a94'], ['plaster', 'Warm plaster', 'cottage', 0, 'plain', '#f5e2c0', '#eed6ac'], ['stripe', 'Sage stripes', 'cottage', 0, 'stripe', '#f4ecd2', '#cfdcb4', '#b4c998'], ['boards', 'Painted boards', 'cottage', 0, 'boards', '#eef0e4', '#d3dccb'],
  ['gingham', 'Berry gingham', 'kitchen', 45, 'gingham', '#fff6ec', '#ee9fae'], ['tile', 'White tiles', 'kitchen', 45, 'tile', '#fbfaf2', '#cddfe2'], ['lemon', 'Lemon branches', 'kitchen', 60, 'fruit', '#e2f0ec', '#f6cf4e', '#7da867'], ['bluetile', 'Flower tiles', 'kitchen', 70, 'flowertile', '#f8f6ee', '#7aa9c9', '#f0b765'],
  ['pine', 'Pine cabin', 'workshop', 50, 'planks', '#dfb57d', '#c79558'], ['blueprint', 'Blueprint', 'workshop', 60, 'grid', '#5f86a8', '#a9c6da'], ['brick', 'White bricks', 'workshop', 55, 'brick', '#f1e8dc', '#d3c4b2'],
  ['strawb', 'Strawberry patch', 'berry', 70, 'berry', '#fdeee6', '#e0566f', '#7fae62'], ['dots', 'Raspberry dots', 'berry', 55, 'dots', '#f8cfd6', '#fff4f2'], ['hearts', 'Little hearts', 'berry', 60, 'hearts', '#fff3ea', '#ec94a6'],
  ['leaves', 'Forest leaves', 'mossy', 70, 'leaves', '#dfe5c4', '#88a55c', '#a9bf7c'], ['toad', 'Toadstools', 'mossy', 75, 'toad', '#f0e7cd', '#cf5546', '#8ea564'], ['birch', 'Birch trunks', 'mossy', 75, 'birch', '#f3efe4', '#a79c8a'],
  ['waves', 'Gentle waves', 'sea', 70, 'waves', '#d8ecee', '#8dbccd', '#f7fbf7'], ['sailor', 'Sailor stripes', 'sea', 60, 'stripe', '#fbf7ec', '#8db4cc', '#5f93b5'], ['shells', 'Shells on sand', 'sea', 75, 'shells', '#f6e6cb', '#eaa88f', '#fff8ec'],
  ['clouds', 'Cloudy day', 'play', 60, 'clouds', '#b7dcee', '#ffffff'], ['paws', 'Paw prints', 'play', 55, 'paws', '#fbe9bd', '#e9b56a'],
  ['stars', 'Starry night', 'moon', 90, 'stars', '#46538c', '#f8dc8c', '#6d7ab3'], ['snow', 'Snow lace', 'festive', 80, 'snow', '#cfe2ec', '#ffffff'],
  ['cobble', 'Cellar stone', 'none', 0, 'cobble', '#b3a797', '#8f8475'],
]);
export const FLOORS = P([
  ['honey', 'Honey boards', 'cottage', 0, 'floorboards', '#dba868', '#c48d4e'], ['oak', 'Oak boards', 'cottage', 0, 'floorboards', '#b98858', '#9d6d42'], ['patch', 'Patchwork felt', 'cottage', 90, 'patch', '#e9c79a', '#a9c295', '#e2a0a4'], ['cork', 'Soft cork', 'cottage', 45, 'cork', '#d6a878', '#b98a5b'],
  ['checks', 'Sage checks', 'kitchen', 0, 'checks', '#f8eed8', '#a9c29a'], ['cherrychecks', 'Cherry checks', 'kitchen', 65, 'checks', '#fbf0e2', '#d9808e'], ['terracotta', 'Terracotta tiles', 'kitchen', 0, 'tiles', '#d5906a', '#b87552'], ['bluewhite', 'Blue and white tiles', 'kitchen', 80, 'flowertile', '#f6f4ec', '#7aa3c6', '#a9c3d9'],
  ['herring', 'Herringbone', 'workshop', 80, 'herring', '#cd9a63', '#ab7844'], ['flags', 'Stone flags', 'workshop', 0, 'flags', '#c2b8a8', '#9d9384'],
  ['pinkcarpet', 'Berry carpet', 'berry', 75, 'carpet', '#e6909f', '#f0b4bd'], ['mosscarpet', 'Moss carpet', 'mossy', 75, 'carpet', '#93ad62', '#adc47c'],
  ['white', 'Whitewashed boards', 'sea', 65, 'floorboards', '#eee3cf', '#d6c6a8'], ['puzzle', 'Puzzle mat', 'play', 70, 'puzzle', '#f6cf73', '#7fc0d4', '#ee8f7f', '#9ccb8a'], ['nightcarpet', 'Night sky carpet', 'moon', 95, 'stars', '#4d5a94', '#f8dc8c', '#6d7ab3'], ['candy', 'Peppermint tiles', 'festive', 85, 'checks', '#fffaf2', '#e27a83'],
]);
/** [id, name, page, price, main, second, pattern] */
export const CURTAINS = [['cream', 'Cream linen', 'cottage', 0, '#fbf0da', '#efdcb8', 'plain'], ['sage', 'Sage stripes', 'cottage', 0, '#a9c295', '#f4ecd2', 'stripe'], ['berryc', 'Berry spots', 'berry', 35, '#e0758a', '#fff0ea', 'spot'], ['skyc', 'Sky cotton', 'cottage', 25, '#9cc6dc', '#d3e8f0', 'plain'], ['mustard', 'Mustard check', 'kitchen', 35, '#e8b954', '#fbe9c0', 'stripe'], ['mossc', 'Moss velvet', 'mossy', 45, '#7f9a55', '#9cb571', 'plain'], ['sailorc', 'Sailor stripes', 'sea', 40, '#f8f5ec', '#5f93b5', 'stripe'], ['nightc', 'Midnight stars', 'moon', 55, '#4d5a94', '#f8dc8c', 'spot'], ['holly', 'Holly red', 'festive', 45, '#c9484c', '#fff0ea', 'spot'], ['none', 'No curtains', 'cottage', 0, '#ffffff', '#ffffff', 'none']].map(([id, name, page, price, a, b, pat]) => ({ id, name, page, price, a, b, pat }));
export const WINDOWS = [{ id: 'cottage', name: 'Cottage panes', price: 0 }, { id: 'arch', name: 'Arched', price: 40 }, { id: 'round', name: 'Porthole', price: 50 }, { id: 'heart', name: 'Sweetheart', price: 60 }];
export const OUTSIDE = {
  wall: [['Cream', '#fbeed3'], ['Butter', '#f7dc97'], ['Rose', '#f3c1bd'], ['Sage', '#cddbb4'], ['Sky', '#c3dcea'], ['Lilac', '#d9cbe6'], ['Brick', '#d9906e'], ['Snow', '#f9f8f3']],
  roof: [['Terracotta', '#c96f4e'], ['Berry', '#c4506d'], ['Moss', '#7a9650'], ['Slate', '#6f7f93'], ['Plum', '#83618f'], ['Straw', '#d9b265'], ['Teal', '#4f9390'], ['Cocoa', '#8a5f45']],
  door: [['Leaf', '#5fa55a'], ['Berry', '#d9486e'], ['Sky', '#5b9fc4'], ['Sun', '#f0b13c'], ['Plum', '#8a62a0'], ['Cocoa', '#7d5236'], ['Cream', '#f7e8c8'], ['Midnight', '#46538c']],
};

// ------------------------------------------------------------ what rooms arrive with
/** [piece, wall n|e|s|w or 'c' for the middle, how far along 0..1, {c: colour, dx, dz, on: stands on the last piece with a top, y}] or {x,z,a} exact. */
export const KITS = {
  main: { style: { wall: 'sprig', floor: 'honey', curtain: 'sage', win: 'cottage' }, items: [
    ['stove', { x: -2.97, z: -2.55, a: 0 }], ['counter', { x: -1.85, z: -2.6, a: 0 }], ['bowl', { x: -2.15, z: -2.58, a: 0, on: 'counter' }], ['teapot', { x: -1.6, z: -2.58, a: 0.4, on: 'counter' }],
    ['cot_rug', { x: 0.875, z: 0.625, a: 0 }], ['cot_table', { x: 0.875, z: 0.625, a: 0 }], ['home_book', { x: 0.875, z: 0.7, a: 0, on: 'cot_table' }], ['cot_chair', { x: 0.0, z: 0.625, a: Math.PI / 2 }], ['cot_chair', { x: 1.75, z: 0.625, a: -Math.PI / 2 }],
    ['cot_bed', { x: -2.4, z: 1.75, a: Math.PI / 2 }], ['cot_side', { x: -3.1, z: 0.5, a: Math.PI / 2 }], ['cot_tlamp', { x: -3.1, z: 0.5, a: 0, on: 'cot_side' }],
    ['icebox', { x: 3.05, z: 0.25, a: -Math.PI / 2 }], ['chest', { x: 3.1, z: 1.25, a: -Math.PI / 2 }], ['mirror_old', { x: 3.1, z: 2.3, a: -Math.PI / 2 - 0.0 }],
    ['cot_flamp', { x: 0.8, z: -2.6, a: 0 }], ['cot_pic', 'w', 0.62, {}], ['doormat', { x: 0, z: 2.5, a: Math.PI }],
  ] },
  kitchen: { style: { wall: 'tile', floor: 'checks', curtain: 'mustard', win: 'cottage' }, items: [['oven', 'n', 0.18], ['counter', 'n', 0.5], ['sink', 'n', 0.86], ['cakestand', 'on', 0], ['island', 'c', 0, { dx: 0, dz: 0.1 }], ['fruitbowl', 'on', 0], ['panrack', 'w', 0.5], ['spicerack', 'e', 0.5], ['cot_sconce', 'n', 0.3]] },
  bathroom: { style: { wall: 'boards', floor: 'bluewhite', curtain: 'skyc', win: 'arch' }, items: [['bath', 'n', 0.3, { c: 1 }], ['basin', 'w', 0.8, { c: 1 }], ['towels', 's', 0.5, { c: 2 }], ['bathmat', 'c', 0, { dx: -0.4, dz: 0.1, c: 2 }], ['duck_toy', 's', 0.2], ['cot_sconce', 'w', 0.4], ['laundry', 'n', 0.95]] },
  bedroom: { style: { wall: 'stripe', floor: 'oak', curtain: 'cream', win: 'cottage' }, items: [['cot_bed', 'w', 0.5, { c: 2 }], ['cot_side', 'w', 0.18, { c: 2 }], ['cot_tlamp', 'on', 0, { c: 2 }], ['mirror_old', 'n', 0.25], ['cot_robe', 'n', 0.6, { c: 2 }], ['cot_rug', 'c', 0, { dx: 0.6, dz: 0.2, c: 2 }], ['cot_pic', 'w', 0.8, { c: 2 }], ['cot_plant', 's', 0.8]] },
  living: { style: { wall: 'plaster', floor: 'honey', curtain: 'berryc', win: 'cottage' }, items: [['hearth', 'n', 0.55], ['cot_sofa', 'c', 0, { dx: 0.4, dz: 1.2, a: Math.PI, c: 1 }], ['cot_arm', 'e', 0.45, { c: 1 }], ['cot_rug', 'c', 0, { dx: 0.4, dz: -0.2, c: 1 }], ['cot_shelf', 'n', 0.12, { c: 1 }], ['cot_side', 'e', 0.85, { c: 1 }], ['radio', 'on', 0], ['cot_flamp', 'n', 0.92, { c: 1 }], ['cot_clock', 'n', 0.3, { c: 1 }]] },
  sunroom: { style: { wall: 'boards', floor: 'terracotta', curtain: 'none', win: 'arch' }, items: [['winseat', 'e', 0.5, { c: 4 }], ['bigplant', 's', 0.08], ['bigplant', 's', 0.92, { c: 2 }], ['cot_side', 'c', 0, { dx: 0.9, dz: 0.3, c: 4 }], ['vase', 'on', 0, { c: 1 }], ['cot_plant', 's', 0.5, { c: 4 }], ['cot_plant', 's', 0.35, { c: 1 }], ['rope_rug', 'c', 0, { dx: 0, dz: 0 }]] },
  side: { style: { wall: 'plaster', floor: 'oak', curtain: 'cream', win: 'cottage' }, items: [['cot_rug', 'c', 0, { c: 3 }], ['cot_flamp', 'n', 0.9, { c: 3 }], ['cot_chair', 'e', 0.5, { c: 3 }]] },
  stairs: { style: { wall: 'sprig', floor: 'oak', curtain: 'sage', win: 'cottage' }, items: [['cot_sconce', 'e', 0.7], ['cot_pic', 'w', 0.4], ['coats', 's', 0.1]] },
  landing: { style: { wall: 'sprig', floor: 'oak', curtain: 'sage', win: 'cottage' }, items: [['cot_sconce', 's', 0.8], ['cot_plant', 's', 0.5], ['cot_pic', 'n', 0.42, { c: 3 }]] },
  west: { style: { wall: 'plaster', floor: 'honey', curtain: 'cream', win: 'cottage' }, items: [['cot_rug', 'c', 0, { c: 4 }], ['cot_flamp', 'n', 0.1, { c: 4 }], ['cot_chair', 'w', 0.5, { c: 4 }]] },
  east: { style: { wall: 'plaster', floor: 'honey', curtain: 'cream', win: 'cottage' }, items: [['cot_rug', 'c', 0, { c: 1 }], ['cot_flamp', 'n', 0.9, { c: 1 }], ['cot_chair', 'e', 0.5, { c: 1 }]] },
  attic: { style: { wall: 'boards', floor: 'honey', curtain: 'none', win: 'round' }, items: [['cot_rug', 'c', 0, { c: 5 }], ['chest', 'e', 0.3, { c: 5 }], ['cot_flamp', 'e', 0.8, { c: 5 }], ['bookpile', 'n', 0.6]] },
  tower: { style: { wall: 'stars', floor: 'oak', curtain: 'none', win: 'arch' }, items: [['telescope', { x: 0, z: -1.1, a: Math.PI }], ['moo_rug', { x: 0, z: 0.4, a: 0 }], ['moo_flamp', { x: -2.1, z: -0.4, a: 1.2 }], ['cot_arm', { x: 1.7, z: 0.5, a: -1.57, c: 3 }]] },
  cellar: { style: { wall: 'cobble', floor: 'flags', curtain: 'none', win: 'cottage' }, items: [['larder', 'n', 0.5], ['cheeserack', 'n', 0.85], ['barrel', 'e', 0.35, { c: 1 }], ['lantern_oil', 'on', 0], ['barrel', 'e', 0.6, { c: 1 }], ['jampot', 's', 0.75], ['cheesecrock', 's', 0.9], ['crates', 's', 0.45], ['cot_sconce', 'n', 0.2, { c: 3 }]] },
};
/** The six kinds a side room, upper room or attic can be. */
export const KINDS = [
  { id: 'library', name: 'Library', icon: 'bookshelf', note: 'Books right up to the ceiling. Once a week, one of them holds a recipe or a story.', style: { wall: 'leaves', floor: 'herring', curtain: 'mossc' }, items: [['bookcase', 'n', 0.2], ['bookcase', 'n', 0.55], ['ladderlib', 'n', 0.88], ['desk', 'e', 0.6, { c: 2 }], ['readlamp', 'on', 0], ['cot_arm', 'w', 0.8, { c: 3 }], ['cot_rug', 'c', 0, { c: 3 }], ['globe', 's', 0.9, { c: 2 }], ['bookpile', 's', 0.75]] },
  { id: 'craft', name: 'Craft studio', icon: 'craft', note: 'A cosy place to make furniture and presents out of wood, wool and flowers.', style: { wall: 'pine', floor: 'cork', curtain: 'mustard' }, items: [['craftbench', 'n', 0.45], ['toolwall', 'n', 0.45, { y: 1.35 }], ['sewing', 'e', 0.7], ['spinwheel', 'w', 0.85], ['easel', 's', 0.85], ['paints', 'e', 0.35], ['rope_rug', 'c', 0], ['cot_flamp', 'n', 0.92, { c: 3 }], ['crates', 's', 0.55]] },
  { id: 'music', name: 'Music room', icon: 'instrument', note: 'Tap out a little tune, and your partner will join in for a duet.', style: { wall: 'waves', floor: 'honey', curtain: 'skyc' }, items: [['piano', 'n', 0.45], ['cot_plant', 'on', 0], ['pouffe', 'n', 0.45, { off: 0.95 }], ['fiddle', 'e', 0.8], ['xylophone', 'w', 0.85], ['drum', 's', 0.85, { c: 0 }], ['musicstand', 'e', 0.55], ['cot_rug', 'c', 0, { c: 2 }], ['cot_flamp', 'n', 0.9, { c: 2 }]] },
  { id: 'guest', name: 'Guest room', icon: 'bed', note: 'A soft, snug bed, all ready for a neighbour to stay the night.', style: { wall: 'hearts', floor: 'oak', curtain: 'berryc' }, items: [['cot_bed1', 'n', 0.5, { c: 1 }], ['cot_side', 'n', 0.72, { c: 1 }], ['cot_tlamp', 'on', 0, { c: 1 }], ['cot_dresser', 'e', 0.7, { c: 1 }], ['vase_jug', 'on', 0, { c: 2 }], ['cot_arm', 'w', 0.85, { c: 1 }], ['cot_rug', 'c', 0, { c: 1, dz: 0.4 }], ['cot_pic', 'n', 0.2, { c: 1 }]] },
  { id: 'play', name: 'Playroom', icon: 'arcade', note: 'A room for playing, with an arcade cabinet and every toy you can think of.', style: { wall: 'clouds', floor: 'puzzle', curtain: 'mustard' }, items: [['arcade', 'n', 0.4], ['tent', 'e', 0.75], ['toybox', 'w', 0.85], ['rockpony', 's', 0.55, { a: 0.8 }], ['blocks', 'c', 0, { dx: -0.6, dz: 0.3 }], ['train', 'c', 0, { dx: 0.3, dz: 0.6 }], ['clothbunny', 'n', 0.6], ['kite', 'n', 0.75], ['cot_flamp', 'n', 0.92, { c: 3 }]] },
  { id: 'open', name: 'Open room', icon: 'house', note: 'An empty room with nothing fixed, so you can fill it just as you please.', style: null, items: [] },
];
/** The three pieces every kind-less room keeps are in KITS; this lists rooms that can choose. */
export const CHOOSE = ['side', 'west', 'east', 'attic'];

// ------------------------------------------------------------ things to make
defineItems([
  ['flowercrown', 'Flower crown', 'gift', 55, 0, 'gift flower', 'A pretty crown, made by paw at the craft bench.'], ['fluffbear', 'Fluff bear', 'gift', 95, 0, 'gift soft', 'A tiny, cuddly bear, stuffed full of the softest fluff.'], ['woodbird', 'Wooden bird', 'gift', 40, 0, 'gift wood', 'A little wooden bird that whistles if you blow very gently.'],
  ['lavenderbag', 'Lavender bag', 'gift', 45, 0, 'gift soft herb', 'Pop it under your pillow and have sweet dreams.'], ['friendband', 'Friendship band', 'gift', 35, 0, 'gift soft', 'A bracelet plaited in two colours, just for a friend.'], ['shellbox', 'Shell box', 'gift', 90, 0, 'gift shell shiny', 'A shiny box of shells, just right for tiny treasures.'], ['mittens', 'Woolly mittens', 'gift', 190, 0, 'gift soft', 'Snug mittens joined by a string, so that nobody ever loses one.'], ['notebook', 'Pressed flower notebook', 'gift', 60, 0, 'gift flower', 'A notebook of pressed flowers, where every page smells of the garden.'],
]);
/** {furn|item, n, mats: {id: n}, flower: any flowers needed, note} */
export const CRAFTS = [
  { furn: 'woodbear', mats: { wood: 8 } }, { furn: 'cot_chair', mats: { wood: 10 } }, { furn: 'cot_side', mats: { wood: 12 } }, { furn: 'cot_table', mats: { wood: 24 } }, { furn: 'crates', mats: { wood: 14 } }, { furn: 'cot_shelf', mats: { wood: 36, fibre: 4 } }, { furn: 'toybox', mats: { wood: 20, stone: 2 } }, { furn: 'nest_box', mats: { wood: 15, fibre: 5 } },
  { furn: 'gbench', mats: { wood: 18, stone: 4 } }, { furn: 'fence', n: 4, mats: { wood: 8 } }, { furn: 'steps', n: 4, mats: { stone: 8 } }, { furn: 'patchrug', mats: { wool: 1, fibre: 10 } }, { furn: 'woolpouffe', mats: { wool: 2, fluff: 1 } }, { furn: 'quiltwall', mats: { wool: 1, fluff: 1, fibre: 6 } }, { furn: 'fluffcloud', mats: { fluff: 2, wood: 2 } }, { furn: 'flowerwreath', flower: 4, mats: { fibre: 4 } }, { furn: 'driedflowers', flower: 3, mats: { fibre: 2 } },
  { item: 'flowercrown', flower: 3, mats: { fibre: 1 } }, { item: 'woodbird', mats: { wood: 6 } }, { item: 'friendband', mats: { fibre: 6 } }, { item: 'lavenderbag', mats: { lavender: 2, fibre: 2 } }, { item: 'notebook', flower: 2, mats: { birchbark: 2 } }, { item: 'fluffbear', mats: { fluff: 2, fibre: 3 } }, { item: 'blanket', mats: { wool: 1 } }, { item: 'mittens', mats: { wool: 1, fluff: 1 } }, { item: 'shellbox', mats: { wood: 6, cockle: 3 } },
];
