// Clothes for Bo and Ba. Owned pieces live in G.state.wardrobe: {id: true} or {id: {colours: [0, 2]}}. Outfits are {slot: {id, colour}}.
export const SLOTS = [['hat', 'Hat'], ['face', 'Face'], ['neck', 'Neck'], ['body', 'Body'], ['back', 'Back'], ['paws', 'Paws']].map(([id, name]) => ({ id, name }));
const O = (id, name, slot, cost, set, colours, x = {}) => ({ id, name, slot, ...(cost < 0 ? { price: 0, ribbons: -cost } : { price: cost }), set, colours, ...x });
/** cost: buttons, or ribbons when negative. colours: [main, second][] */
export const OUTFITS = [
  O('scarf', 'Long scarf', 'neck', 60, 'cosy', [['#6d8f4e', '#a9c27a'], ['#c9503f', '#f2d3a0'], ['#4f7fa8', '#dfeaf2']], { start: true }),
  O('neckerchief', 'Neckerchief', 'neck', 40, 'field', [['#d9486e', '#ffe3ea'], ['#4f8fc0', '#e6f2fb'], ['#e0a02a', '#fff3cf']], { start: true }),
  O('bowtie', 'Bow tie', 'neck', 70, 'party', [['#8a4fa0', '#f0c94a'], ['#c9403f', '#ffffff'], ['#2f7f78', '#d9efe6']]),
  O('strawhat', 'Straw hat', 'hat', 90, 'field', [['#e6c677', '#d9486e'], ['#e6c677', '#4f8fc0']], { start: true }),
  O('beret', 'Beret', 'hat', 110, 'artist', [['#b8405a', '#8d2c42'], ['#4a5f8a', '#33456a'], ['#d9a83a', '#a87a20']]),
  O('woollyhat', 'Bobble hat', 'hat', 120, 'cosy', [['#6d8f4e', '#fff1d6'], ['#c9503f', '#fff1d6'], ['#4f7fa8', '#ffffff']], { season: 3 }),
  O('flowercrown', 'Flower crown', 'hat', -6, 'spring', [['#f7b7c8', '#ffd65c'], ['#ffffff', '#ffb03a'], ['#b9a4e0', '#fff0a8']], { season: 0 }),
  O('rainhat', 'Rain hat', 'hat', 100, 'rain', [['#f4c13a', '#d99a1f'], ['#5fa8b8', '#3f8090']], { season: 2 }),
  O('nightcap', 'Nightcap', 'hat', 80, 'bedtime', [['#8fa8d8', '#ffffff'], ['#e8a0b4', '#ffffff']]),
  O('acorncap', 'Acorn cap', 'hat', -5, 'autumn', [['#8a5a34', '#5f9a4a'], ['#b5702f', '#5f9a4a']], { season: 2 }),
  O('partyhat', 'Party hat', 'hat', 60, 'party', [['#8a4fa0', '#f0c94a'], ['#3f9ab0', '#ffe08a']]),
  O('glasses', 'Round glasses', 'face', 90, 'artist', [['#6b4530', '#ffffff'], ['#c9403f', '#ffffff'], ['#c9a23a', '#ffffff']]),
  O('sunglasses', 'Sunny glasses', 'face', -4, 'beach', [['#e8839c', '#4a3040'], ['#f4c13a', '#33404a']], { season: 1 }),
  O('jumper', 'Woolly jumper', 'body', 180, 'cosy', [['#c9503f', '#fff1d6'], ['#6d8f4e', '#fff1d6'], ['#4f7fa8', '#ffffff'], ['#e8b23f', '#ffffff']]),
  O('sailor', 'Striped top', 'body', 150, 'beach', [['#ffffff', '#4f7fc0'], ['#fff6e4', '#d9486e']], { season: 1 }),
  O('dungarees', 'Dungarees', 'body', 200, 'field', [['#5f86b5', '#e0c060'], ['#a8683a', '#f0dcb0'], ['#5f8f5a', '#f0dcb0']]),
  O('raincoat', 'Raincoat', 'body', 220, 'rain', [['#f4c13a', '#ffffff'], ['#5fa8b8', '#ffffff']], { season: 2 }),
  O('apron', 'Kitchen apron', 'body', 120, 'kitchen', [['#fff4e2', '#d9486e'], ['#cfe6d0', '#4f8f5a']]),
  O('smock', 'Flower smock', 'body', 210, 'spring', [['#f9dfe6', '#d9688a'], ['#e3eefa', '#5f8fd0']], { season: 0 }),
  O('pyjamas', 'Dotty pyjamas', 'body', 160, 'bedtime', [['#b9cdf0', '#ffffff'], ['#f3bccb', '#ffffff']]),
  O('cape', 'Velvet cape', 'back', -8, 'party', [['#7a3f7a', '#e8c060'], ['#2f6f6a', '#e8c060'], ['#a8303f', '#f3dfbd']]),
  O('satchel', 'Leather satchel', 'back', 130, 'artist', [['#a8683a', '#e0c060'], ['#6b4a3a', '#e0c060']]),
  O('backpack', 'Rucksack', 'back', 160, 'autumn', [['#5f8f5a', '#a8683a'], ['#c9693a', '#6b4530']]),
  O('wings', 'Paper wings', 'back', -10, 'spring', [['#fbe3f0', '#f0a8c8'], ['#dff3fb', '#8fc8e0']]),
  O('mittens', 'Mittens', 'paws', 70, 'cosy', [['#c9503f', '#fff1d6'], ['#6d8f4e', '#fff1d6'], ['#4f7fa8', '#ffffff']], { season: 3 }),
  O('wellies', 'Wellies', 'paws', 110, 'rain', [['#d9486e', '#fff3df'], ['#4f8f5a', '#fff3df'], ['#f4c13a', '#ffffff']]),
];
export const outfit = (id) => OUTFITS.find((o) => o.id === id);
/** What each bear wears on the first morning. */
export const FIRST_OUTFIT = { bo: { neck: { id: 'scarf', colour: 0 } }, ba: { neck: { id: 'neckerchief', colour: 0 } } };
export const START_WARDROBE = Object.fromEntries(OUTFITS.filter((o) => o.start).map((o) => [o.id, true]));
/** Which colours of a piece are owned: true means all of them. */
export const ownedColours = (w, id) => { const v = w?.[id], o = outfit(id); return !v || !o ? [] : Array.isArray(v.colours) ? v.colours.filter((c) => o.colours[c]) : o.colours.map((_, i) => i); };
