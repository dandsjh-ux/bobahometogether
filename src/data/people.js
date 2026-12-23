// The twelve neighbours. `voice` shapes the babble; 1 is Bo's pitch.
export const PEOPLE = {
  marla: { name: 'Marla Crumb', first: 'Marla', animal: 'badger', place: 'bakery', voice: 0.95, colour: '#8c5a6b', likes: ['fruit', 'baking', 'butter'], loves: ['rhubarbcrumble'], manner: 'A brisk badger baker who is secretly very soft' },
  oswin: { name: 'Oswin Thatch', first: 'Oswin', animal: 'beaver', place: 'thatch', voice: 0.8, colour: '#8a6239', likes: ['material', 'nut'], loves: ['hardwood', 'wedge'], manner: 'A careful beaver who measures everything twice' },
  pim: { name: 'Pim', first: 'Pim', animal: 'squirrel', place: 'seed', voice: 1.6, colour: '#c9602f', likes: ['nut', 'seed', 'flower'], loves: ['sunflowerloaf'], manner: 'A squirrel who talks very fast and hides things' },
  juniper: { name: 'Juniper Loom', first: 'Juniper', animal: 'alpaca', place: 'woolly', voice: 1.15, colour: '#8f78b8', likes: ['soft', 'flower', 'shiny'], loves: ['fluff'], manner: 'A dreamy knitter who is very, very honest' },
  nori: { name: 'Nori', first: 'Nori', animal: 'frog', place: 'dock', voice: 1.35, colour: '#4f9a5d', likes: ['fish', 'shell', 'sea'], loves: ['muddle'], manner: 'A cheerful soul who simply loves the rain' },
  clementine: { name: 'Clementine', first: 'Clementine', animal: 'capybara', place: 'soak', voice: 0.75, colour: '#c98a4b', likes: ['herb', 'fruit', 'sweet'], loves: ['lavendertea'], manner: 'As calm as a warm bath, whatever happens' },
  quill: { name: 'Professor Quill', first: 'Quill', animal: 'hedgehog', place: 'nook', voice: 1.25, colour: '#6b7fa8', likes: ['shell', 'forage', 'mushroom'], loves: ['*new'], manner: 'An excitable scholar who forgets things' },
  tilly: { name: 'Tilly Tock', first: 'Tilly', animal: 'mouse', place: 'curios', voice: 1.8, colour: '#b86a86', likes: ['shiny', 'dairy', 'shell'], loves: ['oldbrick', 'cheese'], manner: 'A tiny voice and a very sharp head for bargains' },
  alder: { name: 'Alder', first: 'Alder', animal: 'moose', place: 'barnyard', voice: 0.6, colour: '#6f7d4f', likes: ['leafy', 'fruit', 'root'], loves: ['carrotcake'], manner: 'Enormous, gentle and very, very shy' },
  maple: { name: 'Maple', first: 'Maple', animal: 'redpanda', place: 'post', voice: 1.4, colour: '#c0563a', likes: ['fruit', 'sweet', 'flower'], loves: ['blueberrypancakes'], manner: 'Always running late, and always so sorry' },
  tansy: { name: 'Old Tansy', first: 'Tansy', animal: 'tortoise', place: 'green', voice: 0.65, colour: '#7d8f55', likes: ['leafy', 'flower', 'veg'], loves: ['radishsalad'], manner: 'Slow, funny and wise beyond her years' },
  fig: { name: 'Fig', first: 'Fig', animal: 'fox', place: 'bandstand', voice: 1.1, colour: '#d9743a', likes: ['sweet', 'fish', 'feather', 'shiny'], loves: ['honeycake'], manner: 'Theatrical and generous to a fault' },
};
export const CUPS = [100, 250, 500, 800, 1200];
export const cupsFor = (pts) => CUPS.filter((c) => pts >= c).length;
