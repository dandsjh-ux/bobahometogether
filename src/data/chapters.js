// The storyteller's voice. Warm, plain pages with room to breathe, read in the story window. {me} and {you} become the bears' names.
export const OPENING = [
  { art: 'scene_letter', title: 'Once upon a letter', text: 'Once upon a time, two small, round, very fluffy bears lived in a little flat above a noisy tram stop. Then, one ordinary morning, a letter came tumbling through the door.' },
  { art: 'scene_letter', text: '“Dear Bo and Ba. I have gone to live by the sea, so the cottage is yours now. Mind the third step, and please be kind to the garden. With all my love, from your Great-Aunt Bramble.”' },
  { art: 'scene_road', text: 'So they packed one suitcase, one teapot and eleven sandwiches. They waved goodbye to the tram, took a deep breath, and set off down a very long road to find their new home.' },
  { art: 'scene_road', text: 'By the time the sun began to set, there were nine sandwiches fewer, and the busy road had turned into a quiet little lane with hedges on both sides.' },
];
export const INSIDE = [{ art: 'scene_soup', title: 'One room', text: 'The cottage was only one room. The floor was dusty and the clock had stopped. But the stove was still warm, and somebody kind had left a pot of soup waiting for them.' }, { art: 'scene_soup', text: 'They ate it straight from the pot with two spoons, and they did not say very much, because it was the sort of soup that says everything for you.' }];
export const MORNING = [{ art: 'scene_home', title: 'The first morning', text: 'In the morning, something woke them up. It was not the tram. It was birds! Outside the window, the whole valley lay tangled and green, waiting for somebody to love it.' }];
export const ENDING1 = [
  { art: 'scene_home', title: 'Home', text: 'That evening they sat on the front step and shared a loaf that was still a little warm. Out in the field, six small seeds were tucked in and sleeping.' },
  { art: 'scene_home', text: 'There was no hurry at all. There was a garden to open, a house to grow and a whole village to meet. “Every day,” they promised, “we will make it just a little bit nicer.”' },
  { art: 'homebook', title: 'The rest is yours', text: 'Now you can do whatever you like, in whatever order you like. If you are ever unsure what to do, peek inside the Home Book, or tap the round picture of {mate} for a hug, a chat or a game together. Your home saves itself, so there is nothing to worry about.' },
];
/** First morning of each season. Year two and later use the second set. */
export const SEASON_PAGES = [
  [[{ art: 'scene_spring', title: 'Spring', text: 'Spring had come! The valley shook off its snowy blankets, and pink blossom blew in through the window and landed right in the butter.' }], [{ art: 'scene_spring', title: 'Spring again', text: 'Spring came back, with the same pink blossom and a brand new butter dish. The garden remembered the bears, and it had bloomed early just to tell them so.' }]],
  [[{ art: 'scene_summer', title: 'Summer', text: 'Summer arrived, and the days went golden round the edges. Down in the village, somebody untied a rope, and the path to Shell Cove was open at last.' }, { art: 'scene_summer', text: 'On warm evenings there would be fireflies. {me} promised to stay awake and see them, and {you} promised to help.' }], [{ art: 'scene_summer', title: 'Summer again', text: 'Summer came round, and the sea had not moved an inch. They went to check, and found that it had only been practising its waves.' }]],
  [[{ art: 'scene_autumn', title: 'Autumn', text: 'Autumn came, and the trees turned the colour of toast. The leaves fell into tidy piles, which was very kind of them, because piles are for jumping in.' }, { art: 'scene_autumn', text: 'Down in the village, everyone was putting up market stalls, and there was one space left over that was just wide enough for two bears.' }], [{ art: 'scene_autumn', title: 'Autumn again', text: 'The pumpkins peeped over the fence to see who was at home. It was the very same two bears, only a little bit rounder than before.' }]],
  [[{ art: 'scene_winter', title: 'Winter', text: 'It snowed in the night without telling anyone. The pond had gone hard and shiny, and the whole valley seemed to be holding its breath.' }, { art: 'scene_winter', text: 'Indoors, the stove went tick, tick, tick. “How very clever we were,” said {you}, with a happy sigh, “to bring a teapot.”' }], [{ art: 'scene_winter', title: 'Winter again', text: 'The snow came back and reached right up to the third step. The bears stepped over it very carefully. They always remembered, now.' }]],
];
/** Little chapters for milestones, told once each. */
export const CHAPTERS = {
  harvest: { icon: 'radish', title: 'The first harvest', pages: ['It was only a small radish. But both bears agreed that it was the very best radish that had ever happened to anyone.', 'They gazed at it for a long while, feeling terribly proud, before either of them was allowed to take a bite.'] },
  garden: { icon: 'scene_key', title: 'Behind the gate', pages: ['The old gate had not been opened for years and years, and it complained loudly all the way round.', 'Behind it lay a garden, or the memory of one. In the long grass there was a round, tortoise-shaped dent, and it was still warm.'] },
  kitchen: { icon: 'kitchen', title: 'A proper kitchen', pages: ['Oswin measured the last shelf twice, and then once more for luck, and at last the bears had a proper kitchen of their own.', 'That evening the smell of baking drifted all the way down the lane, and two neighbours suddenly found very good reasons to walk past.'] },
  living: { icon: 'living', title: 'Somewhere to sit', pages: ['“A living room,” {you} explained wisely, “is a room for living in.” Then {you} showed exactly how it was done, by lying down.'] },
  stairs: { icon: 'stairs', title: 'Up', pages: ['Neither bear had ever owned any stairs before. They went up and down them eleven times, just to be quite sure that they worked.'] },
  tower: { icon: 'tower', title: 'The round tower', pages: ['From the top of the tower they could see everything: the wood, the lane, the twinkling village lights and the thin silver line of the sea.', '“We did all that,” said {me}. “Bit by bit,” said {you}. And they stayed up there together until the stars came out.'] },
  sluice: { icon: 'sluice', title: 'Water comes home', pages: ['All night long the brook whispered its way into the hollow. By morning there was a pond where the mud had been, with the whole sky resting inside it.'] },
  animal: { icon: 'hen', title: 'Somebody new', pages: ['The farmyard had been very quiet for a long time. Now it was full of noise and feathers, and it had a great many opinions.'] },
  festival: { icon: 'ribbon', title: 'Bunting', pages: ['The bears had been to the village many times before. But that day, under the fluttering flags, it felt for the first time like going to see friends.'] },
  keepsake: { icon: 'star', title: 'Lost and found', pages: ['All this time the brambles had been keeping something safe. Perhaps they were not such bad brambles after all.', 'There might be one lost treasure hiding under every wild corner of the land. Old Tansy would be sure to know their stories.'] },
  keepsakes: { icon: 'star', title: 'All fourteen', pages: ['The very last wild corner was wild no more. Now fourteen lost treasures stood in the sunshine again.', 'That evening Old Tansy walked the whole valley, very slowly, and gently touched each one. “There you are,” said Tansy. “There you all are.”'] },
  friend: { icon: 'heart', title: 'Five full cups', pages: ['Some friends knock at the door, and some friends just walk right in. That week, somebody special stopped knocking.'] },
  year: { icon: 'scene_home', title: 'A whole year', pages: ['Once round the sun, and back to the front step. The step had been mended, and somehow, in a quiet way, so had the bears.', 'Great-Aunt Bramble sent a shell in an envelope. On the back of the shell she had written: “I always knew it would be you two.”'] },
  allrooms: { icon: 'scene_cottage', title: 'Room for everyone', pages: ['Oswin put away his ruler. “There is nowhere left for me to build,” he said, and he blew his nose on one of the plans.', 'It had all begun with one room and a pot of soup. Now every window was glowing, and every single window was theirs.'] },
};
/** Tips from the companion. on: bus event; test(G, ...args) decides. Each is said once. Keep them plain, warm and clear. */
export const TIPS = [
  { id: 'look', after: 45, text: '[happy] Drag on the right side of the screen to look around, and pinch to zoom in close.' },
  { id: 'trot', after: 100, text: '[excited] Push the stick right out to its edge, and we will trot along, quick as can be!' },
  { id: 'hearttree', after: 150, text: '[love] There’s a tiny tree beside our house. If we both water it, it might grow into something special!' },
  { id: 'save', after: 200, text: '[happy] You never need to save. I write everything down for us, so nothing gets lost.' },
  { id: 'pump', after: 270, text: '[excited] That green pump has a long, long hose. One bear pumps, and the other one sprays!' },
  { id: 'book', after: 330, text: '[happy] Our Home Book collects stamps. Have a peek inside whenever you fancy.' },
  { id: 'map', on: 'zone', test: (G, z) => z === 'village', text: '[happy] Tap a place on the map, and we will walk there together.' },
  { id: 'crate', on: 'harvest', text: '[happy] Pop our spare crops into the crate, and we will be paid for them in the night.' },
  { id: 'eat', on: 'cook', text: '[love] Eating a dish gives us a little treat. Go on, try one!' },
  { id: 'rain', on: 'awake', test: (G) => G.time.wet, text: '[happy] The rain waters everything outdoors, so the watering can gets a day off!' },
  { id: 'evening', on: 'hour', test: (G, h) => h === 18, text: '[sleepy] We can go to bed from now on, if you like, or we can stay up and watch the stars.' },
  { id: 'late', on: 'hour', test: (G, h) => h === 22, text: '[sleepy] My eyes are getting heavy and my paws are too. Shall we go and find our bed?' },
  { id: 'wood', on: 'awake', test: (G) => G.time.day === 3, text: '[excited] The mossy gate to the west is open now! Shall we go and explore?' },
  { id: 'woodin', on: 'zone', test: (G, z) => z === 'wood', text: '[happy] Look out for little sparkles. New things grow in this wood every single night.' },
  { id: 'cove', on: 'zone', test: (G, z) => z === 'cove', text: '[excited] New shells wash in every morning. Do peek into the rock pools, too!' },
  { id: 'shops', on: 'hour', test: (G, h) => h === 20 && G.world.zone === 'village', text: '[sleepy] The shops are closing for the night. They will open again at eight o’clock.' },
  { id: 'gift', on: 'chat', text: '[think] Each neighbour can have one present a day. Watch their faces to see what they love.' },
  { id: 'tools', on: 'earn', test: (G) => G.state.buttons >= 300 && G.count('ore') >= 5, text: '[excited] We have some ore now! Oswin can use it to make our tools even better.' },
  { id: 'build', on: 'gain earn', test: (G) => G.state.buttons >= 800 && G.count('wood') >= 40 && G.count('stone') >= 20, text: '[excited] We have enough to build a kitchen! Let us go and ask Oswin.' },
  { id: 'boulder', on: 'clear', test: (G, k) => /boulder/.test(k), text: '[proud] Two bears together can push what one bear cannot.' },
  { id: 'compost', on: 'gain', test: (G, k) => k === 'compost', text: '[think] Compost helps us grow prize vegetables. Feed the soil before you plant.' },
  { id: 'lovely', on: 'gain', test: (G, k) => /:[12]$/.test(k), text: '[surprised] Ooh, look, a special one! Those sell for even more buttons.' },
  { id: 'winter', on: 'awake', test: (G) => G.time.season === 3, text: '[surprised] Leeks and winterberries can grow even in the snow. Such clever things!' },
  { id: 'pond', on: 'built', test: (G, id) => id === 'sluice', text: '[excited] The pond is full, so the fish will come! Nori sells very good fishing rods.' },
  { id: 'oven', on: 'built', test: (G, id) => id === 'kitchen', text: '[love] We have an oven now! I am thinking of pies. Lots and lots of pies.' },
  { id: 'decor', on: 'loc', test: (G, l) => l !== 'out' && G.time.day > 2, text: '[happy] Open the Catalogue to move our things about. Take all the time you like.' },
  { id: 'crossing', on: 'plant', test: (G, id) => /^(tulip|daisy|poppy|pansy|rose|cosmos|aster|snowdrop)/.test(id), text: '[think] If you plant two colours side by side, the flowers might surprise us.' },
  { id: 'muddle', on: 'cook', test: (G, id) => id === 'muddle', text: '[laugh] It wobbles! Nori would adore it, so let us keep it safe.' },
  { id: 'fest', on: 'awake', test: (G) => [6, 12].includes(G.time.dayOfSeason), text: '[excited] There is a festival tomorrow! It starts at ten o’clock, on the village green.' },
  { id: 'games', on: 'chat', test: (G) => G.time.day >= 2, text: '[happy] Our neighbours have games for us to play. The village board says who and when.' },
  { id: 'swap', after: 900, text: '[wink] There are seven games for two. Tap your partner’s picture and choose “Play a game”.' },
];
