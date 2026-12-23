// The one map everybody shares. 1 unit = 1 metre = 1 farm tile. x grows east, z grows south, y is up.
// `face` is the direction a front looks: 0 = south (+z), PI/2 = east (+x), PI = north (-z), -PI/2 = west (-x).
const S = 0, E = Math.PI / 2, N = Math.PI, W = -Math.PI / 2;

export const BOUNDS = { x0: -80, z0: -16, w: 256, d: 144 };

export const ZONES = [
  { id: 'home', name: 'The homestead', x: 0, z: 0, w: 64, d: 64 },
  { id: 'wood', name: 'Whispering Wood', x: -72, z: 0, w: 64, d: 64 },
  { id: 'woodpath', name: 'The wood path', x: -8, z: 27, w: 8, d: 10 },
  { id: 'lane', name: 'Hedge Lane', x: 64, z: 26, w: 32, d: 12 },
  { id: 'village', name: 'Thimblebrook', x: 96, z: 0, w: 72, d: 64 },
  { id: 'covepath', name: 'The cove path', x: 128, z: 64, w: 10, d: 10 },
  { id: 'cove', name: 'Shell Cove', x: 96, z: 74, w: 72, d: 40 },
];
export const zoneAt = (x, z) => ZONES.find((q) => x >= q.x && x < q.x + q.w && z >= q.z && z < q.z + q.d) || null;

// Sixteen plots of 16 x 16 tiles. level: 0 old tools, 1 copper, 2 silver, -1 open from the start.
export const PLOTS = [
  { id: 'orchard', name: 'Old Orchard', c: 0, r: 0, level: 1, note: 'Shady fruit trees, and a picnic rug' },
  { id: 'garden', name: 'Backyard Garden', c: 1, r: 0, level: 0, note: 'Flowers, herbs and a swinging hammock' },
  { id: 'bees', name: 'Bee Meadow', c: 2, r: 0, level: 1, note: 'Buzzing hives among the wildflowers' },
  { id: 'stable', name: 'Stable Meadow', c: 3, r: 0, level: 2, note: 'A home for ponies, with a little ring' },
  { id: 'workshop', name: 'Workshop Yard', c: 0, r: 1, level: 0, note: 'A craft bench and storage' },
  { id: 'yard', name: 'Cottage Yard', c: 1, r: 1, level: -1, note: 'Your home, your postbox and your front step' },
  { id: 'pond', name: 'The Pond', c: 2, r: 1, level: 0, note: 'Fish, a little dock and lily pads' },
  { id: 'barn', name: 'Barn Paddock', c: 3, r: 1, level: 1, note: 'A field for goats, sheep and cows' },
  { id: 'coop', name: 'Coop Corner', c: 0, r: 2, level: 0, note: 'A corner for hens, ducks and rabbits' },
  { id: 'first', name: 'First Field', c: 1, r: 2, level: -1, note: '64 tiles ready to plant' },
  { id: 'long', name: 'Long Field', c: 2, r: 2, level: 1, note: 'Lots of room for big harvests' },
  { id: 'stony', name: 'Stony Field', c: 3, r: 2, level: 2, note: 'Stony now, but good for root crops' },
  { id: 'glass', name: 'Glasshouse Terrace', c: 0, r: 3, level: 2, note: 'Sunny crops all year round' },
  { id: 'bramble', name: 'Bramble Field', c: 1, r: 3, level: 1, note: 'Wild berries now, and crops later' },
  { id: 'sunny', name: 'Sunny Field', c: 2, r: 3, level: 2, note: 'Where giant crops like to grow' },
  { id: 'well', name: 'Old Well Grove', c: 3, r: 3, level: 2, note: 'Cool shade, mushrooms and an old well' },
].map((p) => ({ ...p, x: p.c * 16, z: p.r * 16, w: 16, d: 16 }));
export const plotAt = (x, z) => (x < 0 || z < 0 || x >= 64 || z >= 64 ? null : PLOTS[Math.floor(z / 16) * 4 + Math.floor(x / 16)]);
export const plot = (id) => PLOTS.find((p) => p.id === id);

// Tiles that are always clear and never farmed: the lane through the homestead, the wood path, the front path.
// Each is {x,z,w,d} with x,z the north-west corner.
export const PATHS = [
  { x: 0, z: 31, w: 64, d: 2 },          // homestead lane, wood gate to village gate
  { x: 23, z: 26, w: 2, d: 5 },          // front step to the lane
  { x: -8, z: 30.5, w: 8, d: 3 },        // to the wood
  { x: 64, z: 30.5, w: 32, d: 3 },       // Hedge Lane
  { x: 96, z: 30, w: 26, d: 4 },         // village main street in from the west
  { x: 131, z: 40, w: 4, d: 36 },        // village green south to the cove
];
export const onPath = (x, z) => PATHS.some((p) => x >= p.x && x < p.x + p.w && z >= p.z && z < p.z + p.d);

// The cottage. The first room is 7 x 6 m, centred here. The house may grow to fill `reach`.
/** Things for two on the front lawn: the garden pump with its hose, and the heart tree with its sign. */
export const PUMP = { x: 21.9, z: 29.9 }, HEART = { x: 31.25, z: 28, sign: { x: 31.25, z: 29.95 } };
export const COTTAGE = { x: 24, z: 21.5, w: 7, d: 6, face: S, door: { x: 24, z: 25.4 }, reach: { x: 16.5, z: 16.5, w: 15, d: 9.4 } };
export const HOME = {
  postbox: { x: 27.2, z: 28.6 }, crate: { x: 29.2, z: 28.8 }, bench: { x: 20.4, z: 27.2, face: S },
  gardenGate: { x: 30.6, z: 16, face: S },     // locked at the start; fence runs along z = 16 from x 16 to 32
  woodGate: { x: 0, z: 32 }, villageGate: { x: 64, z: 32 },
  firstTiles: { x: 20, z: 35, w: 8, d: 8 },    // 64 clear tiles in First Field
  pond: { x: 40, z: 23.5, rx: 5.6, rz: 4.8 },  // oval water, dock on its south side
  dock: { x: 40, z: 28, w: 1.8, d: 3.2, face: N },
  bench2: { x: 34.4, z: 27.6, face: E },       // by the pond, where Ba reads
  coop: { x: 5, z: 38, w: 5, d: 4, face: S }, hutch: { x: 11.5, z: 37, w: 3, d: 2, face: S },
  barn: { x: 56, z: 20, w: 8, d: 6, face: S }, stable: { x: 57, z: 5, w: 7, d: 5, face: S },
  hives: { x: 40, z: 5, face: S }, craftBench: { x: 6, z: 20, w: 3, d: 1.4, face: S },
  glasshouse: { x: 8, z: 56, w: 11, d: 11, face: E },
  hammock: { x: 20, z: 7, face: S }, well: { x: 57, z: 57 },
};

// Thimblebrook. w runs along the front, d is depth. keeper is the neighbour id. The counter/door is in front.
export const GREEN = { x: 132, z: 30, r: 9 };
export const BANDSTAND = { x: 132, z: 25.5, r: 2.8 };
export const VILLAGE_WELL = { x: 139, z: 33 };
export const BOARD = { x: 136.5, z: 36.5, face: S };
export const SHOPS = [
  { id: 'thatch', name: 'Thatch Works', keeper: 'oswin', x: 106, z: 9, w: 10, d: 8, face: S },
  { id: 'nook', name: 'The Nook', keeper: 'quill', x: 119, z: 8, w: 9, d: 8, face: S },
  { id: 'post', name: 'Post Office', keeper: 'maple', x: 132, z: 7.5, w: 8, d: 7, face: S },
  { id: 'bakery', name: 'Crumb & Kettle', keeper: 'marla', x: 146, z: 8, w: 10, d: 8, face: S },
  { id: 'woolly', name: 'The Woolly Thread', keeper: 'juniper', x: 160, z: 20, w: 9, d: 8, face: W },
  { id: 'soak', name: 'The Long Soak', keeper: 'clementine', x: 160.5, z: 38, w: 12, d: 9, face: W },
  { id: 'curios', name: 'Tilly’s Curios', keeper: 'tilly', x: 110, z: 54, w: 8, d: 7, face: N },
  { id: 'seed', name: 'Seed & Sprig', keeper: 'pim', x: 122, z: 55, w: 9, d: 7, face: N },
  { id: 'dock', name: 'Dock Shack', keeper: 'nori', x: 144, z: 56, w: 8, d: 7, face: N },
  { id: 'barnyard', name: 'Alder’s Barnyard', keeper: 'alder', x: 158, z: 55, w: 12, d: 9, face: N },
];
export const shop = (id) => SHOPS.find((s) => s.id === id);
/** A point `out` metres in front of a building's front wall, `side` metres to its left. */
export function frontOf(b, out = 1.2, side = 0) {
  const k = b.d / 2 + out, s = Math.sin(b.face), c = Math.cos(b.face);
  return { x: b.x + s * k + c * side, z: b.z + c * k - s * side, face: b.face };
}

// Whispering Wood. The brook runs north to south through it.
export const BROOK = { pts: [[-56, -4], [-54, 10], [-58, 22], [-53, 34], [-57, 46], [-54, 58], [-56, 70]], w: 3, bridge: { x: -53.6, z: 32 }, fishing: { x: -50.6, z: 20 } };
export const WOOD_CLEARING = { x: -34, z: 32, r: 7 };
// Shell Cove. Sand from z 76, sea south of `shore`.
export const COVE = { shore: 98, pier: { x: 146, z: 98, w: 2.4, d: 10 }, pools: [{ x: 108, z: 94, r: 2 }, { x: 115, z: 96, r: 1.5 }, { x: 103, z: 88, r: 1.6 }] };
