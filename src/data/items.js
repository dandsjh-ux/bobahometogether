// Master list of everything that can sit in the backpack. Prices are in buttons.
// Item keys: 'carrot' plain, 'carrot:1' Lovely (x1.25), 'carrot:2' Prize (x1.5).
export const ITEMS = {};
const resolvers = {};
/** defineItems([[id, name, cat, sell, buy, 'tag tag', 'description'], …]). buy 0 = not sold in shops. */
export function defineItems(rows) {
  for (const [id, name, cat, sell, buy = 0, tags = '', desc = ''] of rows) ITEMS[id] = { id, name, cat, sell, buy, tags: tags ? tags.split(' ') : [], desc };
}
/** For made-up-on-the-spot items such as family dishes: ids starting with `prefix~`. fn(id) → item object */
export const registerResolver = (prefix, fn) => { resolvers[prefix] = fn; };
export const baseId = (key) => key.split(':')[0];
export const qualityOf = (key) => Number(key.split(':')[1] || 0);
export const QUALITY = ['', 'Lovely', 'Prize'];
export function item(key) {
  const id = baseId(key);
  if (ITEMS[id]) return ITEMS[id];
  const p = id.split('~')[0];
  if (resolvers[p]) { const it = resolvers[p](id); if (it) return (ITEMS[id] = it); }
  return { id, name: id, cat: 'misc', sell: 1, buy: 0, tags: [], desc: '' };
}
export const itemName = (key) => { const q = qualityOf(key); return (q ? QUALITY[q] + ' ' : '') + item(key).name; };
export const sellPrice = (key) => Math.round(item(key).sell * [1, 1.25, 1.5][qualityOf(key)]);
export const hasTag = (key, t) => item(key).tags.includes(t);
export const byCat = (cat) => Object.values(ITEMS).filter((i) => i.cat === cat);

// ---------- crops. [id, name, season(s), days, again, seedPrice, sell, tags]
export const CROPS = {};
const C = (id, name, season, days, again, seed, sell, tags, extra = {}) => {
  CROPS[id] = { id, name, season, days, again, seed, sell, ...extra };
  defineItems([[id, name, 'crop', sell, 0, tags, extra.desc || ''], [id + '_seed', name + ' seeds', 'seed', Math.floor(seed / 3), seed, 'seed', `Plant these in ${['spring', 'summer', 'autumn', 'winter', 'the glasshouse'][season]} and they will be ready in ${days} days${again ? `, then again every ${again} days` : ''}.`]]);
};
C('springonion', 'Spring onion', 0, 3, 0, 8, 18, 'veg leafy herb green'); C('radish', 'Radish', 0, 4, 0, 10, 26, 'veg root red');
C('peas', 'Peas', 0, 5, 2, 30, 16, 'veg green'); C('potato', 'Potato', 0, 6, 0, 20, 48, 'veg root starch');
C('strawberry', 'Strawberry', 0, 6, 3, 50, 32, 'fruit berry sweet red'); C('rhubarb', 'Rhubarb', 0, 9, 0, 40, 105, 'fruit veg sour red');
C('cucumber', 'Cucumber', 1, 5, 3, 30, 22, 'veg green fresh'); C('tomato', 'Tomato', 1, 6, 2, 35, 18, 'veg fruit red');
C('blueberry', 'Blueberry', 1, 7, 3, 55, 36, 'fruit berry sweet blue'); C('sunflower', 'Sunflower seeds', 1, 7, 0, 25, 68, 'nut seedfood yellow');
C('sweetcorn', 'Sweetcorn', 1, 8, 4, 45, 56, 'veg yellow sweet'); C('watermelon', 'Watermelon', 1, 11, 0, 60, 165, 'fruit sweet red fresh', { giant: true });
C('carrot', 'Carrot', 2, 4, 0, 12, 30, 'veg root orange'); C('wheat', 'Wheat', 2, 5, 0, 10, 30, 'grain');
C('sweetpotato', 'Sweet potato', 2, 6, 0, 22, 54, 'veg root starch orange sweet'); C('mushroomlog', 'Log mushroom', 2, 6, 3, 45, 30, 'veg mushroom');
C('cranberry', 'Cranberry', 2, 7, 3, 50, 34, 'fruit berry sour red'); C('pumpkin', 'Pumpkin', 2, 11, 0, 60, 170, 'veg orange', { giant: true });
C('leek', 'Leek', 3, 5, 0, 18, 42, 'veg leafy green'); C('winterberry', 'Winterberry', 3, 7, 3, 45, 32, 'fruit berry red');
C('snowcabbage', 'Snow cabbage', 3, 7, 0, 28, 68, 'veg leafy white', { giant: true });
C('pineapple', 'Pineapple', 4, 9, 0, 70, 160, 'fruit sweet yellow tropical', { glass: true }); C('chilli', 'Chilli', 4, 6, 3, 45, 30, 'veg spicy red tropical', { glass: true });
C('vanilla', 'Vanilla pod', 4, 10, 4, 90, 70, 'spice sweet tropical', { glass: true });
// ---------- trees: saplings take 14 days, then fruit every 3 days (in `season`; glass trees all year)
export const TREES = {};
const T = (id, name, season, sapling, sell, tags, glass) => { TREES[id] = { id, name, season, sapling, sell, glass: !!glass }; defineItems([[id, name, 'crop', sell, 0, tags], [id + '_sapling', name + (glass ? ' tree in a pot' : ' sapling'), 'seed', Math.floor(sapling / 3), sapling, 'sapling', glass ? 'A little tree in a pot for the glasshouse. Once it is grown, it gives fruit every 3 days.' : 'It grows up in 14 days, and then gives fruit every 3 days when in season.']]); };
T('cherry', 'Cherry', 0, 220, 38, 'fruit sweet red'); T('plum', 'Plum', 1, 220, 40, 'fruit sweet purple'); T('apple', 'Apple', 2, 200, 36, 'fruit sweet red'); T('pear', 'Pear', 2, 200, 38, 'fruit sweet green');
T('mango', 'Mango', 4, 400, 75, 'fruit sweet tropical orange', true); T('coconut', 'Coconut', 4, 400, 70, 'fruit nut tropical white', true); T('cocoa', 'Cocoa', 4, 450, 80, 'spice cocoa tropical', true);
// ---------- flowers. Colours are separate item ids: tulip_red … ; herbs regrow every 2 days
export const FLOWERS = [['tulip', 'Tulip'], ['daisy', 'Daisy'], ['poppy', 'Poppy'], ['pansy', 'Pansy'], ['rose', 'Rose'], ['cosmos', 'Cosmos'], ['aster', 'Aster'], ['snowdrop', 'Snowdrop']];
export const FLOWER_COLOURS = [['white', 'White', '#fff8f0'], ['red', 'Red', '#e2504f'], ['yellow', 'Yellow', '#ffd24a'], ['pink', 'Pink', '#f79ac0'], ['blue', 'Blue', '#6f9be8'], ['purple', 'Purple', '#9a6fd0']];
for (const [f, n] of FLOWERS) { defineItems(FLOWER_COLOURS.map(([c, cn], i) => [`${f}_${c}`, `${cn} ${n.toLowerCase()}`, 'flower', 12 + i * 4, 0, 'flower ' + c, 'So pretty in a vase, or wrapped up as a present.'])); }
defineItems(FLOWERS.flatMap(([f, n]) => FLOWER_COLOURS.slice(0, 3).map(([c, cn]) => [`${f}_${c}_seed`, `${cn} ${n.toLowerCase()} seeds`, 'seed', 4, 15, 'flowerseed seed', 'Plant these in your garden. Two colours side by side may make a brand new one.'])));
export const HERBS = ['mint', 'basil', 'thyme', 'rosemary', 'lavender'];
defineItems([['mint', 'Mint', 'herb', 10, 0, 'herb leafy green fresh'], ['basil', 'Basil', 'herb', 10, 0, 'herb leafy green'], ['thyme', 'Thyme', 'herb', 10, 0, 'herb'], ['rosemary', 'Rosemary', 'herb', 11, 0, 'herb'], ['lavender', 'Lavender', 'herb', 14, 0, 'herb flower purple']]);
defineItems(HERBS.map((h) => [h + '_plant', ITEMS[h].name + ' plant', 'seed', 12, 40, 'herbseed seed', 'Once it is planted, it grows back every 2 days.']));
// ---------- materials and useful things
defineItems([
  ['wood', 'Wood', 'material', 3, 12, 'material'], ['stone', 'Stone', 'material', 3, 12, 'material'], ['fibre', 'Fibre', 'material', 2, 0, 'material'], ['hardwood', 'Hardwood', 'material', 14, 0, 'material'],
  ['ore', 'Copper ore', 'material', 15, 0, 'material'], ['crystal', 'Crystal', 'material', 60, 0, 'material shiny'], ['glasspane', 'Glass', 'material', 10, 30, 'material'], ['oldbrick', 'Old brick', 'material', 12, 0, 'material'],
  ['wool', 'Wool', 'animal', 130, 0, 'soft material'], ['fluff', 'Soft fluff', 'animal', 30, 0, 'soft material'], ['compost', 'Compost', 'farm', 2, 10, 'compost', 'It feeds the soil, so you have a better chance of Lovely and Prize crops.'],
  ['wildseeds', 'Wild seeds', 'seed', 3, 0, 'seed', 'Plant them and see! They grow into a surprise from this season.'], ['feed', 'Animal feed', 'farm', 1, 2, 'feed', 'Food for your animals. A hen eats 1 a day, and a cow eats 3.'],
  ['sprinkler1', 'Copper sprinkler', 'farm', 60, 180, 'sprinkler', 'It waters the 8 tiles all around it, every single morning. Tap it to move it.'], ['sprinkler2', 'Silver sprinkler', 'farm', 200, 600, 'sprinkler', 'It waters the 24 tiles around it, every single morning. Tap it to move it.'],
  ['blanket', 'Knitted blanket', 'gift', 40, 90, 'soft gift', 'A soft warm blanket, for tucking round a sleepy bear.'], ['wedge', 'Oak wedge', 'gift', 25, 55, 'gift wood', 'A small oak wedge, measured most carefully indeed.'], ['brasskey', 'Brass key', 'key', 0, 0, 'key', 'A little brass key. It fits the old gate to the backyard.'],
]);
// ---------- kitchen cupboard, always sold in the village
defineItems([
  ['flour', 'Flour', 'pantry', 8, 14, 'grain baking'], ['sugar', 'Sugar', 'pantry', 8, 14, 'sweet baking'], ['rice', 'Rice', 'pantry', 10, 16, 'grain'], ['bread', 'Bread', 'pantry', 12, 20, 'grain bread'], ['oil', 'Oil', 'pantry', 8, 14, 'oil'], ['chocolate', 'Chocolate', 'pantry', 18, 30, 'sweet cocoa'],
  ['milk', 'Milk', 'pantry', 50, 60, 'milk dairy'], ['butter', 'Butter', 'pantry', 30, 45, 'dairy butter'], ['cheese', 'Cheese', 'pantry', 60, 80, 'dairy cheese'], ['cream', 'Cream', 'pantry', 28, 0, 'milk dairy cream', 'Thick and soft, straight from the churn. It goes anywhere that milk goes.'], ['egg', 'Egg', 'pantry', 12, 20, 'egg protein'],
  ['duckegg', 'Duck egg', 'animal', 20, 0, 'egg protein'], ['goatmilk', 'Goat milk', 'animal', 35, 0, 'milk dairy'], ['honey', 'Honey', 'animal', 45, 60, 'sweet honey'],
]);
// ---------- small wonders from the neighbours' stalls at the summer night market. What they do is in systems/nightstalls.js
defineItems([
  ['glowlure', 'Glow-worm lure', 'charm', 0, 140, 'shiny', 'Use it before you go fishing. All day long, every fish of the season will come to look, whatever the hour or the weather.'],
  ['twinhook', 'Twin hook', 'charm', 0, 160, 'shiny', 'For one whole day, every other catch will bring up a second fish.'],
  ['moondust', 'Moon dust', 'charm', 0, 320, 'shiny', 'Sprinkle it over your garden, and everything planted there grows a whole day older at once.'],
  ['starcompost', 'Star compost', 'charm', 0, 180, 'shiny', 'One bag feeds forty patches of dug earth at once, so you may pick more Lovely and Prize crops.'],
  ['slowwatch', 'Slow pocket watch', 'charm', 0, 220, 'shiny', 'Wind it up, and that whole day will go by a good deal more slowly.'],
  ['findersglass', 'Finder’s glass', 'charm', 0, 130, 'shiny', 'For one whole day, you will find twice as much of everything out in the wild.'],
  ['fireflyfizz', 'Firefly fizz', 'charm', 0, 110, 'shiny', 'It tickles all the way down to your paws, and you will both walk much faster until bedtime.'],
  ['dreamsachet', 'Lavender dream pillow', 'charm', 0, 260, 'shiny', 'Use it before bed. You will dream of a recipe that you do not know, and remember it all.'],
  ['moonhay', 'Moon hay', 'charm', 0, 120, 'shiny', 'One bundle feeds every one of your animals for the day, and cheers them all up.'],
  ['cloverbell', 'Clover bell', 'charm', 0, 240, 'shiny', 'Ring it, and everything that your animals make that night will be Lovely or even Prize.'],
  ['kindribbon', 'Ribbon of kindness', 'charm', 0, 150, 'shiny', 'Wear it for a day, and you will make friends twice as quickly.'],
]);
// ---------- fish. [season list], where, when — see FISH
export const FISH = {};
const F = (id, name, seasons, where, when, sell, size) => { FISH[id] = { id, name, seasons, where, when, sell, size }; defineItems([[id, name, 'fish', sell, 0, 'fish protein' + (where === 'cove' ? ' sea' : ' freshwater')]]); };
F('minnow', 'Minnow', [0, 1, 2, 3], 'pond', 'day', 8, [4, 9]); F('carp', 'Dapple carp', [0, 1, 2, 3], 'pond', 'any', 18, [25, 60]); F('perch', 'Perch', [0, 1], 'pond', 'day', 22, [15, 35]); F('smelt', 'Smelt', [3], 'pond', 'day', 26, [10, 20]);
F('pike', 'Pike', [2, 3], 'pond', 'dusk', 70, [50, 110]); F('koi', 'Lantern koi', [2], 'pond', 'fullmoon', 200, [40, 75]); F('trout', 'Brook trout', [0, 2], 'brook', 'morning', 30, [20, 45]); F('catfish', 'Catfish', [1], 'brook', 'rainnight', 55, [45, 100]);
F('eel', 'Eel', [2], 'brook', 'rain', 60, [40, 90]); F('sardine', 'Sardine', [1, 2], 'cove', 'day', 14, [10, 22]); F('bream', 'Sea bream', [0, 1], 'cove', 'morning', 48, [25, 55]); F('puffcheek', 'Puff-cheek', [1], 'cove', 'dusk', 65, [15, 40]);
// the cave pond under Snowy Mountain: rare, shy and worth a small fortune
F('glimmerfin', 'Glimmerfin', [3], 'cave', 'any', 95, [14, 28]); F('crystalcarp', 'Crystal carp', [3], 'cave', 'any', 140, [30, 60]); F('lanternsnout', 'Lantern-snout', [3], 'cave', 'dusk', 190, [35, 70]);
F('moonlighteel', 'Moonlight eel', [3], 'cave', 'night', 230, [60, 120]); F('frostkoi', 'Frost koi', [3], 'cave', 'morning', 300, [40, 80]); F('kingwhisker', 'Old King Whisker', [3], 'cave', 'any', 480, [110, 190]);
// ---------- foraging in the wood: four finds a season; shells and rock pools at the cove
export const FORAGE = {
  0: ['wildgarlic', 'morel', 'primrose', 'birchbark'], 1: ['raspberry', 'elderflower', 'chanterelle', 'feather'],
  2: ['hazelnut', 'blackberry', 'penny', 'acorn'], 3: ['pinecone', 'rosehip', 'snowmushroom', 'mistletoe'],
};
/** What grows on the berry bushes in the wood, season by season. */
export const BERRIES = { 0: ['woodstrawberry', 'gooseberry'], 1: ['raspberry', 'bilberry', 'redcurrant'], 2: ['blackberry', 'elderberry', 'sloe'], 3: ['frostberry', 'cloudberry', 'rosehip'] };
/** What the mine under Snowy Mountain hides. */
export const MINED = ['silverore', 'rosequartz', 'oldcoin', 'amethyst', 'fossil', 'sunstone', 'moonstone', 'icediamond'];
defineItems([
  ['woodstrawberry', 'Wild strawberry', 'forage', 17, 0, 'fruit berry sweet red', 'No bigger than a button, and twice as sweet as the ones in the garden.'], ['gooseberry', 'Gooseberry', 'forage', 15, 0, 'fruit berry sour green', 'Round, green, hairy and very pleased with itself.'],
  ['bilberry', 'Bilberry', 'forage', 18, 0, 'fruit berry sweet blue', 'One pawful, and your whole face is purple.'], ['redcurrant', 'Redcurrant', 'forage', 17, 0, 'fruit berry sour red', 'They hang in rows, like tiny lanterns at a party.'],
  ['elderberry', 'Elderberry', 'forage', 18, 0, 'fruit berry sour purple', 'Best in a jam or a pie, with plenty of sugar.'], ['sloe', 'Sloe', 'forage', 19, 0, 'fruit berry sour blue', 'So sour that your ears curl up.'],
  ['frostberry', 'Frostberry', 'forage', 24, 0, 'fruit berry sweet blue', 'It only ripens in the snow, and tastes like a cold clear morning.'], ['cloudberry', 'Cloudberry', 'forage', 26, 0, 'fruit berry sweet orange', 'A small golden cloud on a stalk. It tastes of honey and baked apple.'],
  ['silverore', 'Silver nugget', 'material', 38, 0, 'material shiny', 'A lump of silver from under the mountain.'], ['rosequartz', 'Rose quartz', 'material', 45, 0, 'material shiny', 'Pink all the way through, like the inside of a shell.'],
  ['oldcoin', 'Old bear coin', 'material', 55, 0, 'material shiny', 'There is a bear on one side and a very small fish on the other.'], ['amethyst', 'Amethyst', 'material', 75, 0, 'material shiny', 'A cluster of purple points, like a tiny frozen crown.'],
  ['fossil', 'Curly fossil', 'material', 85, 0, 'material shell', 'Somebody lived in here, a very, very long time ago.'], ['sunstone', 'Sunstone', 'material', 110, 0, 'material shiny', 'It stays warm, even in the snow.'],
  ['moonstone', 'Moonstone', 'material', 140, 0, 'material shiny', 'Hold it up, and a little light slides about inside it.'], ['icediamond', 'Ice diamond', 'material', 320, 0, 'material shiny', 'It looks just like ice, but it never melts. Nobody knows why.'],
  ['pixiedust', 'Pixie dust', 'gift', 120, 0, 'shiny gift', 'A pinch of pure good luck from a friend in the wood. Everybody is thrilled to be given some.'],
]);
defineItems([
  ['wildgarlic', 'Wild garlic', 'forage', 14, 0, 'herb leafy green'], ['morel', 'Morel', 'forage', 22, 0, 'mushroom veg'], ['primrose', 'Primrose', 'forage', 10, 0, 'flower yellow'], ['birchbark', 'Birch bark', 'forage', 9, 0, 'material'],
  ['raspberry', 'Raspberry', 'forage', 18, 0, 'fruit berry sweet red'], ['elderflower', 'Elderflower', 'forage', 14, 0, 'flower sweet white'], ['chanterelle', 'Chanterelle', 'forage', 24, 0, 'mushroom veg yellow'], ['feather', 'Jay feather', 'forage', 12, 0, 'blue'],
  ['hazelnut', 'Hazelnut', 'forage', 18, 0, 'nut'], ['blackberry', 'Blackberry', 'forage', 16, 0, 'fruit berry sweet purple'], ['penny', 'Penny bun', 'forage', 28, 0, 'mushroom veg'], ['acorn', 'Acorn', 'forage', 8, 0, 'nut'],
  ['pinecone', 'Pine cone', 'forage', 10, 0, 'material'], ['rosehip', 'Rosehip', 'forage', 16, 0, 'fruit sour red'], ['snowmushroom', 'Snow mushroom', 'forage', 26, 0, 'mushroom veg white'], ['mistletoe', 'Mistletoe', 'forage', 18, 0, 'green'],
  ['cockle', 'Cockle shell', 'shell', 8, 0, 'shell'], ['scallop', 'Scallop shell', 'shell', 14, 0, 'shell'], ['whelk', 'Spiral whelk', 'shell', 20, 0, 'shell'], ['seaglass', 'Sea glass', 'shell', 26, 0, 'shell shiny'], ['starfish', 'Starfish charm', 'shell', 34, 0, 'shell'], ['pearl', 'Little pearl', 'shell', 90, 0, 'shell shiny'],
  ['seaweed', 'Seaweed', 'forage', 9, 0, 'veg leafy sea green'],
]);
