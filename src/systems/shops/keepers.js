// The look, voice and buying habits of every shop. Lines speak plainly and warmly; `[mood]` at the start picks the keeper's face (not on `buysText` or `closed`, which are signs).
import { item, hasTag, baseId } from '../../data/items.js';
const cat = (k) => item(k).cat, any = (k, ...t) => t.some((q) => hasTag(k, q));
const DISH = ['dish', 'drink', 'food', 'meal', 'preserve', 'bake'];
export const isDish = (k) => DISH.includes(cat(k)) || any(k, 'dish');
const DRESS = new Set(['key']);
/** Never offered for sale over a counter. */
export const canSell = (k) => item(k).sell > 0 && !DRESS.has(cat(k)) && !hasTag(k, 'key');

export const SHOPDATA = {
  market: {
    name: 'Night market', keeper: 'fig', acc: '#8A5AA8', acc2: '#4B3672', tint: '#F1E6F6', deco: 'stars', emblem: 'lantern',
    buys: (k) => ['dish', 'food', 'fruit', 'fish'].includes(cat(k)) || any(k, 'sweet'), buysText: 'The night market buys anything that is good to eat, especially if it comes on a stick.',
    hello: { any: ['[excited] Step right up, step right up! Supper on a stick!', '[happy] Everything tastes a little better after dark, you know.', '[wink] Mind the moths, if you please. They were here first.', '[happy] A lantern for the lady? A lantern for the gentleman?', '[proud] I accept buttons, of course, and also applause.'], summer: ['[excited] A warm night and a cold ice. What perfect harmony!'], evening: ['[happy] The night is young, and I am very nearly as young!'] },
    bought: ['[excited] What a magnificent choice!', '[excited] Listen to that! The crowd goes wild!', '[happy] Bravo! Go and enjoy it under the stars.'], sold: ['[excited] Sold! Take a bow, my friend!', '[happy] It will be gone before the song is over.'], away: '[busy] I’ll be back right after this song!',
  },
  bakery: {
    acc: '#C4607A', acc2: '#93405A', tint: '#FBE6E3', deco: 'gingham', emblem: 'bun',
    buys: (k) => isDish(k) || any(k, 'fruit', 'grain', 'egg', 'dairy', 'milk', 'honey', 'baking', 'bread'), buysText: 'Marla buys cooked dishes, fruit, grain, eggs, milk and honey.',
    hello: {
      any: ['[happy] Wipe your paws first, love, and then come in properly.', '[think] You look hungry. Mind you, you always look hungry.', '[happy] The bread is on your left, and compliments go on the right.', '[wink] Stand up nice and straight. The buns are watching you.', '[shy] I kept a warm one back for you. Don’t tell a soul.', '[busy] Quick now, the oven won’t wait, and neither will I.', '[happy] Flour, sugar and good sense. I sell two of those.'],
      morning: ['[happy] You’re up early! Good. The bread is still singing.', '[proud] The first loaf came out at four. I’ve been waiting for you.'], evening: ['[love] I’m nearly closing. Take the last bun, and hush.', '[sleepy] The ovens are cooling down, and so am I. Come in.'],
      wet: ['[cross] Shake yourself dry outside, please. This is a dry shop.', '[happy] Rainy days are soup days. You’ll want some bread with that.'], snow: ['[surprised] Shut that door, quick! You’ll chill the dough.', '[happy] You’ve got snow on your ears again. Come and warm up by the oven.'],
      spring: ['[happy] The rhubarb is up. I am very nearly cheerful.'], summer: ['[cross] It’s far too hot to bake. I baked anyway.'], autumn: ['[happy] There are pumpkins everywhere. I call that good manners.'], winter: ['[happy] You must eat more in winter. That isn’t advice, it’s a rule.'],
    },
    bought: ['[happy] A very sensible choice. Eat it while it’s warm.', '[proud] Good choice. I’d have told you if it wasn’t.', '[wink] There you are. Don’t squash it on the way home.', '[think] Hm. You’ve got good taste. Don’t let it spread.'],
    sold: ['[happy] Clean, ripe and honest. I’ll gladly take it.', '[excited] That will be a pie by four o’clock.', '[proud] Not bad at all. That’s high praise, coming from me.'], poor: ['[think] Short of buttons, are you? Sell me some fruit and come back.', '[happy] Come back when you can. The bun will wait for you. Probably.'],
    away: '[cross] I’ve gone to have a word with the miller. Leave your buttons in the jar.', closed: 'The dough is fast asleep, and so am I. See you in the morning.',
  },
  thatch: {
    acc: '#8F6A3C', acc2: '#6A4B27', tint: '#F6E9D0', deco: 'planks', emblem: 'mallet',
    buys: (k) => cat(k) === 'material' || any(k, 'wood'), buysText: 'Oswin buys wood, stone, ore and anything that you can build with.',
    hello: {
      any: ['[happy] Do come in. The door is exactly ninety centimetres wide. I checked.', '[think] Measure twice, they say. Then measure me out a cup of tea.', '[proud] I have drawn your house again, entirely from memory.', '[busy] Mind the shavings, please. I have sorted them by size.', '[love] A good wooden beam never argues. I am very fond of beams.', '[think] You are four minutes early. Or perhaps I am four minutes late.', '[happy] I dreamed about dovetail joints last night. It was a lovely night.'],
      morning: ['[happy] Good morning! My spirit level is in a very good mood.'], evening: ['[happy] I work best in the evening, when there are fewer elbows about.'],
      wet: ['[excited] What splendid rain! It tests all the roofs for me.'], snow: ['[think] Eleven centimetres of snow so far. I expect twelve by lunch.'],
      spring: ['[happy] Wood swells in the spring, and so does ambition.'], summer: ['[excited] Dry timber and long evenings. Perfect weather for building!'], autumn: ['[love] Autumn wood grows the straightest. I do love autumn.'], winter: ['[happy] Winter is the time for joinery, and for thick socks.'],
    },
    bought: ['[proud] That is good, sound stuff. I tapped every single piece.', '[happy] I counted it twice, and it is all there.', '[worried] Please carry it nice and level.'], sold: ['[love] What an excellent grain! I shall put it to very good use.', '[think] I weighed it, then weighed it again, and we agree.'], poor: ['[happy] There is no hurry at all. The plans will keep.', '[shy] You are a little bit short. Of buttons, I mean. Not in height.'],
    away: '[busy] I’m up on a roof. The prices are pencilled on the wall.', closed: 'I put my tools down at eight o’clock. Even hammers need their rest.',
  },
  seed: {
    acc: '#D9803A', acc2: '#A85A20', tint: '#FBEBD2', deco: 'leaves', emblem: 'sprout',
    buys: (k) => (cat(k) === 'crop' && !any(k, 'sapling')) || cat(k) === 'seed' || cat(k) === 'flower' || any(k, 'nut') || k === 'compost', buysText: 'Pim buys every sort of crop, and seeds, nuts and flowers too.',
    hello: {
      any: ['[excited] Hello, hello, hello! Seeds? Yes, seeds! Lots of seeds!', '[surprised] I hid the very best ones, and now I forget where! Have a look about!', '[happy] You plant it, you water it, you eat it, and you plant it all again!', '[laugh] Two jars fell over, so now it’s a mystery mix!', '[wink] I can talk even faster, if you’re in a hurry!', '[worried] Did you see a walnut? No? Then forget that I asked.', '[excited] Everything in this shop wants to grow bigger. Just like me!'],
      morning: ['[excited] It’s the very best hour for planting! Buy your seeds, then off you go!'], evening: ['[excited] I’ve had eleven cups of acorn coffee! Hello!'],
      wet: ['[happy] Free watering today! The sky is doing all our jobs for us!'], snow: ['[surprised] The leeks love this weather! I do not love this weather! Brrr!'],
      spring: ['[excited] It’s spring! It’s really, actually, truly spring!'], summer: ['[proud] My sunflowers are taller than Alder! Very nearly!'], autumn: ['[worried] It’s nut season. I’m trying very hard to stay calm.'], winter: ['[proud] Winter seeds are tough little things. Tiny and tough, just like me!'],
    },
    bought: ['[excited] Yes! Good! Give them a drink, and then tell me everything!', '[happy] Get them in the ground by lunch! I believe in you!', '[love] Lovely, lovely, lovely! Off you go, and do come back!'], sold: ['[surprised] Would you look at that! LOOK at it! Wow!', '[shy] I promise not to eat it all. I might eat a little bit.'], poor: ['[surprised] Oh! That isn’t quite enough! Radishes are cheap, though! Try radishes!'],
    away: '[busy] I’m out looking for something that I hid. Do help yourself!', closed: 'Shh! The seeds are all fast asleep. I’m not, but please come back at eight.',
  },
  woolly: {
    acc: '#8F78B8', acc2: '#69549A', tint: '#EFE7F7', deco: 'knit', emblem: 'yarn',
    buys: (k) => any(k, 'soft') || k === 'fluff' || k === 'wool' || cat(k) === 'flower' || k === 'feather', buysText: 'Juniper buys wool, soft fluff, feathers, and flowers to make dye.',
    hello: {
      any: ['[think] That is a very brave scarf. I mean that kindly. Mostly.', '[surprised] I dreamed that you were wearing yellow. We need to talk about it.', '[happy] Colours are only feelings that have learned to sit still.', '[think] You have very nice shoulders. I’m afraid your sleeves disagree.', '[love] Do touch everything. The wool gets lonely.', '[wink] I wouldn’t wear it myself, but you might.', '[happy] Two bears and one jumper. I have seen it work, you know.'],
      morning: ['[think] The morning light is very honest. I apologise in advance.'], evening: ['[happy] Everything looks better by lamplight, even stripes.'],
      wet: ['[worried] Wet fur near the wool? Oh dear. Do drip over there.'], snow: ['[excited] At last! This is proper scarf weather.'],
      spring: ['[happy] Blossom pink is back in fashion. For me, it never left.'], summer: ['[think] Do try a straw hat. The sun has no taste whatsoever.'], autumn: ['[proud] Rust, plum and mossy green. The trees have copied me again.'], winter: ['[love] Wear two jumpers. Nobody ever regretted a second jumper.'],
    },
    bought: ['[happy] It chose you. I was only watching.', '[love] Yes. Now you look just like yourself.', '[proud] Better. So much better. I am being generous today.'], sold: ['[love] It’s so soft that I may need a moment.', '[busy] This will be a sleeve by Tuesday.'], poor: ['[happy] There’s no rush, dear. Wool is very patient, and so am I.'],
    away: '[sleepy] I’m asleep in the yarn basket. Please choose quietly.', closed: 'The knitting needles are resting, and so are my eyes.',
  },
  dock: {
    acc: '#3F8F86', acc2: '#2A6A64', tint: '#DFF1EE', deco: 'waves', emblem: 'float',
    buys: (k) => cat(k) === 'fish' || cat(k) === 'shell' || any(k, 'fish', 'sea', 'shell'), buysText: 'Nori buys every fish and every shell, and pays the full price.',
    hello: {
      any: ['[excited] Ribbit! I mean, good day to you! Ribbit!', '[happy] The water says hello. It says it rather wetly.', '[laugh] What’s the fish of the day? All of them!', '[wink] Do mind the puddle. That one belongs to me.', '[surprised] Can I smell pudding? Is it a muddled one?', '[happy] You don’t need any bait here. Our fish are just very nosy.', '[sleepy] Sit down, dangle your feet and forget all about the time.'],
      morning: ['[happy] The trout get up early, and so do I. We have a good gossip.'], evening: ['[worried] It’s dusk! The big ones are putting their teeth in.'],
      wet: ['[excited] It’s RAINING! Isn’t it just PERFECT?', '[love] This is the best day of the week! Drip, drip, drip!'], snow: ['[happy] Cut a round hole in the ice and sing into it, and the fish will come.'],
      spring: ['[love] There are tadpoles everywhere, and I know every one by name.'], summer: ['[sleepy] Warm mud between your toes. Pure bliss.'], autumn: ['[happy] Eels in the rain. It’s wriggly poetry.'], winter: ['[surprised] Look, ice! It’s water that has decided to stay!'],
    },
    bought: ['[proud] It’s as strong as a lily stem, or even stronger!', '[excited] Lovely stuff! Now go and get it wet!'], sold: ['[excited] Ooh, a wiggly one! Paid in full!', '[surprised] What a beauty! It’s going straight on the ice!', '[happy] I’ll tell all the others that you said hello.'], poor: ['[happy] Catch one fish, then sell me one fish. Easy as anything!'],
    away: '[busy] I’m under the dock. Shout loudly, or splash.', closed: 'I’m off listening to the frogs. Some of them are cousins.',
  },
  soak: {
    acc: '#5E93B5', acc2: '#3F6C8C', tint: '#E1EFF6', deco: 'bubbles', emblem: 'steam',
    buys: (k) => any(k, 'herb', 'honey') || k === 'honey' || (isDish(k) && any(k, 'tea', 'restful', 'drink')) || k === 'elderflower' || k === 'rosehip', buysText: 'Clementine buys herbs, honey, elderflower and rosehips to make the tea.',
    hello: {
      any: ['[happy] Mm. You made it. There’s no rush now, dear.', '[love] The water is warm. It is always warm.', '[happy] Pop your worries in the basket, and I’ll give them a wash.', '[sleepy] Somebody sneezed last spring. Nothing else has happened since.', '[happy] Breathe in, nice and slow. Now breathe out. Very good.', '[think] Time is only hot water with a clock on.', '[love] A little bird sat on me this morning. We both enjoyed it very much.'],
      morning: ['[sleepy] The early steam is always the softest steam.'], evening: ['[love] The lamps are lit and the water is glowing. Do stay a while.'],
      wet: ['[happy] Rain falling on hot water is the nicest music that there is.'], snow: ['[love] Snow on your nose, and warm to your toes.'],
      spring: ['[happy] There are petals in the pool again. I let them stay.'], summer: ['[wink] A hot bath on a hot day. Trust me, dear. It works.'], autumn: ['[happy] A leaf floated past me, so I named it Gerald.'], winter: ['[love] Winter is the very reason that hot water was invented.'],
    },
    bought: ['[happy] Take it slowly now. It isn’t a race.', '[love] Mm. That’s good.'], sold: ['[love] Mm, it smells just like a quiet afternoon.', '[happy] The teapot says thank you.'], poor: ['[happy] Buttons come and buttons go, dear. The steam is free.'],
    away: '[sleepy] I’m in the pool. The jar knows all the prices.', closed: 'The water is resting after a long day. Do come back in the morning.',
  },
  nook: {
    acc: '#6B7FA8', acc2: '#4A5C82', tint: '#EAE6D8', deco: 'paper', emblem: 'book',
    buys: (k) => cat(k) === 'forage' || any(k, 'mushroom') || k === 'wildseeds', buysText: 'Quill buys anything that was found in the wood, to help with his studies.',
    hello: {
      any: ['[surprised] Ah, bears! Or is it Thursday? Perhaps it is both!', '[worried] Do mind that pile. And that pile. And the other pile.', '[think] I had a question for you! Where on earth has it gone?', '[surprised] My glasses! Have you seen them? Ah. They are on my nose.', '[excited] Absolutely everything is interesting, if you squint at it!', '[proud] I have named a beetle after you. It is small, but very noble.', '[laugh] Come in! We have knowledge, and also biscuits. The biscuits are older.'],
      morning: ['[surprised] Good evening! No? Is it morning? Splendid, either way!'], evening: ['[love] I am reading by lamplight again. Just one more chapter. Or nine.'],
      wet: ['[excited] What a day for snails! Forty-one so far! A record!'], snow: ['[think] They say that no two snowflakes match. I am still checking.'],
      spring: ['[excited] Morels and primroses! I simply must sit down!'], summer: ['[happy] A jay dropped me a feather today, along with an opinion.'], autumn: ['[excited] There are penny buns under the oaks! Run! Carefully!'], winter: ['[love] Pine cones close up when the air is damp. What clever things!'],
    },
    bought: ['[excited] Marvellous! Make a note of that! No, I shall make a note of it!'], sold: ['[love] Oh, do look at its darling little gills!', '[excited] Superb! I shall label it at once!', '[surprised] I have never seen one of these before! Not since Tuesday!'], poor: ['[happy] Never mind! Learning is free, and so are the late fees!'],
    away: '[busy] I am following a beetle. I shall be back when it gets where it is going.', closed: 'The books are all dreaming. Please come back in the morning, and turn pages softly.',
  },
  curios: {
    acc: '#B86A86', acc2: '#8C4763', tint: '#F8E6EA', deco: 'stars', emblem: 'key',
    buys: (k) => any(k, 'shiny') || ['oldbrick', 'seaglass', 'pearl', 'starfish', 'crystal', 'feather', 'acorn'].includes(baseId(k)) || cat(k) === 'gift', buysText: 'Tilly buys old bricks, shiny things and any present that nobody wanted.',
    hello: {
      any: ['[happy] I’m down here. No, lower than that. Hello!', '[wink] Look with your eyes, my dears, and buy with your buttons.', '[proud] It isn’t old. It is experienced.', '[think] That chair once belonged to a duke. Or it may have been a duck.', '[proud] I never cheat. I simply round up very neatly.', '[surprised] Is that cheese that I can smell? I’m only asking.', '[happy] A small shop with a small keeper and enormous bargains.'],
      morning: ['[happy] The first customer of the day gets my second-best smile.'], evening: ['[think] Late shoppers pay just the same. I did try it the other way.'],
      wet: ['[wink] Umbrellas are extra, I’m afraid. Everything is extra.'], snow: ['[worried] Do stamp the snow off your feet, but not anywhere near the teacups.'],
      spring: ['[excited] Spring cleaning! Theirs, not mine, which is why I have so much stock.'], summer: ['[wink] Everything must go! Eventually, and at full price.'], autumn: ['[cross] A squirrel tried to sell me my very own nuts.'], winter: ['[happy] There are gifts for everybody, and prices for you.'],
    },
    bought: ['[surprised] Sold! No, wait. Yes. Definitely sold.', '[wink] It will look much taller at your house.', '[happy] A pleasure doing business. There’s no need to count your change.'], sold: ['[excited] Hm. I suppose so. I LOVE it. I mean, I suppose so.', '[happy] Into the good drawer you go.'], poor: ['[wink] No buttons? Well, we could always discuss cheese.'],
    away: '[busy] I’m inside the big clock. Please do not wind it.', closed: 'The shop is shut. This mouse needs her four hours of sleep.',
  },
  barnyard: {
    acc: '#7E8F4B', acc2: '#5A6A31', tint: '#EEF1DA', deco: 'hay', emblem: 'horseshoe',
    buys: (k) => cat(k) === 'animal' || any(k, 'leafy', 'root', 'grain') || k === 'egg' || k === 'milk' || k === 'feed', buysText: 'Alder buys eggs, milk, wool, leafy greens, root vegetables and grain.',
    hello: {
      any: ['[shy] Oh. Hello. I’ll just stand here behind this post.', '[shy] Um. You can come in, if you’d like to.', '[happy] The hens told me that you were kind. So, welcome.', '[worried] Sorry. I’ve got my antlers tangled in the bunting again.', '[shy] I practised a nice greeting for you. This isn’t it.', '[happy] The animals like slow, gentle hands. Yours are just right.', '[shy] I made a bench. It’s for you. All right, bye.'],
      morning: ['[laugh] Everybody has had breakfast. So have I, a bit, by accident.'], evening: ['[sleepy] The cows sleep standing up. So do I, sometimes.'],
      wet: ['[happy] The ducks are very happy today. That helps.'], snow: ['[surprised] I knitted the goat a hat, and she ate it.'],
      spring: ['[love] The lambs are here. I cried a bit. Well, quite a lot.'], summer: ['[happy] It’s very bright today, so I’ve found a good bit of shade.'], autumn: ['[happy] The carrots are in. I think I might be smiling.'], winter: ['[love] Deep straw and warm noses. I do like winter.'],
    },
    bought: ['[shy] Oh. Thank you very much. The animals will thank you too.', '[happy] That’s a good amount. Well done.'], sold: ['[surprised] Did you grow that yourselves? You must be very gentle.', '[love] Thank you. I’ll share it out between everyone.'], poor: ['[shy] You can pay me whenever you like. Oh. I’m told that you can’t.'],
    away: '[shy] I’m behind the barn. There were too many people today.', closed: 'The animals are asleep, so I am whispering this sign. Come back at eight.',
  },
  post: {
    acc: '#C0563A', acc2: '#8F3A24', tint: '#FBE9DE', deco: 'airmail', emblem: 'stamp',
    buys: (k) => cat(k) === 'flower' || cat(k) === 'gift' || (isDish(k) && any(k, 'keeps', 'jam', 'preserve')), buysText: 'Maple buys flowers, jams and little gifts, so that she can send them on.',
    hello: {
      any: ['[worried] Sorry! Sorry I’m late! Oh, wait, I’m already here!', '[surprised] Is it still today? Oh, good! Sorry!', '[worried] Your letter is right on top! Or it might be underneath! Sorry!', '[laugh] I ran the whole way, and then I ran it again, because I forgot my bag!', '[happy] Stamps, string or apologies? What can I get you?', '[proud] I sorted all the post by smell this morning!', '[worried] That parcel wasn’t leaking when I picked it up, honestly.'],
      morning: ['[excited] Here’s the morning post! It’s yesterday morning’s, but still!'], evening: ['[surprised] The last collection was at five! Sorry! Quick!'],
      wet: ['[laugh] I’m only a little bit soggy! The ink runs, and so do I!'], snow: ['[surprised] I put the parcels on a sledge, and then I sledged straight into the well!'],
      spring: ['[happy] The seed packets rattle in my bag all the way up the lane!'], summer: ['[sad] Postcards! Everybody is somewhere lovely, except me!'], autumn: ['[laugh] I raced a falling leaf today, and the leaf won.'], winter: ['[think] I’ve got my mittens on, and now I can’t open anything at all.'],
    },
    bought: ['[excited] It’s on its way! Nearly! Very almost!', '[happy] It will be with you tomorrow morning! I promise! Probably at seven!'], sold: ['[love] How lovely! Somebody is going to cry, in a nice way!'], poor: ['[worried] Oh no, I’m so sorry! Is it my fault? Sorry!'],
    away: '[busy] I’m out delivering! Sorry! I’ll be back soon! Sorry!', closed: 'We’re closed! Sorry! Pop your post in the slot! Sorry!',
  },
};
/** Pick a line that suits the hour and weather, never the same twice running. n: how often this shop was greeted. */
export function greeting(G, id, n) {
  const h = SHOPDATA[id].hello, t = G.time, extra = [...(h[['spring', 'summer', 'autumn', 'winter'][t.season]] || []), ...(t.min < 600 ? h.morning || [] : t.min > 1050 ? h.evening || [] : []), ...(t.wet ? h.wet || [] : t.weather === 'snow' ? h.snow || [] : [])];
  if (n % 2 && extra.length) return extra[Math.floor(n / 2) % extra.length];
  return h.any[Math.floor(n / 2) % h.any.length];
}
