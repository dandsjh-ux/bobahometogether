# Bo and Ba's Home, Together

A cosy life builder about two small, round, very fluffy bears who inherit a cottage beside an overgrown valley. Clear the land, plant it, cook what grows, fill the house with rooms and animals, and become part of a village of twelve neighbours.

**Two players, on two devices, in the same little world at the same time.** One of you is Bo, the other one is Ba. An Android tablet at home is the server and keeps everything, so there is nothing to pay for and nothing on the internet. Its app starts the server and opens the game in the browser with one tap.

**[Download the Android app](https://github.com/dandsjh-ux/bobahometogether/raw/app/BoAndBa.apk)** (65 MB)

**[How to put the app on the tablet, start it and stop it](TABLET-SERVER.md)** (or, without the app, [with Termux](TERMUX.md))

## Playing together

- **The first evening is for both of you.** A pony brings you to the cottage, and every step of the tutorial waits until you have both done your part.
- **One shared world.** Farm, house, animals, money, letters and friendships belong to you both, and you see each other's changes at once.
- **Tap your partner's picture** to hug, dance, talk, share a snack, call them over or play a game.
- **Festivals, the pony cart and Fig's slow dance:** when one of you starts, the other one is asked to come along.
- **Night comes when you are both in bed.** If only one of you is playing, it comes straight away.
- **You can play alone, too.** The other bear then keeps you company and helps, until its player is back.

## Growing things together

- **Pump and hose.** The green pump stands on the front lawn. One bear pumps in time with the ring, and the other one holds the hose and aims with a finger or the mouse. Steady pumping sprays further, and now and then it brings a rainbow: whatever you water under it grows extra lovely. You can swap at any time. Yes, you can soak each other.
- **The Heart Tree.** A tiny tree with a sign, just to the right of the cottage. It grows in every night after you have both given it a drink, by can or by hose. After 12 such nights it is covered in buds. Put a paw on it together, and see what happens. It never withers, so there is no hurry.
- **Heave-ho!** Now and then a ripe radish, carrot, leek, rhubarb, sunflower, melon, pumpkin or snow cabbage grows enormous overnight. The morning news and a note beside it tell you that it takes two. Your partner is asked to come, and then you both press *HO!* as the ring closes. The giant three by three crops are pulled up in the same way.

- **Weeds.** Ground that nobody uses slowly goes wild again: first a small tuft, then long grass, then brambles, and after some weeks a thick bush. The sickle clears all of it, and never touches a crop while it cuts weeds. Nothing grows close enough to a crop to block it, nothing grows in winter, and a field you have cleared still counts as cleared.
- **Outdoor ovens.** The stone bread oven and the clay oven always bake more than one of a dish.

The first three are extras. Everything else on the farm can still be done alone, and when only one of you is playing, the other bear helps. With *No timing* switched on in the settings, any press counts.

## Out and about

- **Berry bushes.** Every morning a dozen bushes in Whispering Wood are full of berries. Each season has its own kinds, and the blackberries from the brambles at home grow there all year round.
- **Pixies.** On some days something twinkles between the trees. Walk up to it, say hello, and you are given a present. Eight different pixies live in the wood, two in each season.
- **Skating.** In winter the pond and the river in the wood freeze over. Step on the ice and press *Start* at the top of the screen: catch snow stars for a minute, and twirl. Two bears skate for one score.
- **The Snowy Mountain.** Only in winter. A neighbour comes to tell you both about it on a winter morning. Skate north along the river in Whispering Wood to get to the foot of it. There you will find:
  - **The Tumble Run**, a track full of things to jump and dodge. It is a new one every time, and there is a treasure chest full of buttons at the top. The first chest of the day is the best one.
  - **The old mine**, where crystals and minerals can be dug out of the rock with a hoe. There are new ones every day.
  - **The cave pond**, deep in the mine, with six rare fish that live nowhere else. It gives eight bites a day.
- **Festival boards.** On the day of a festival two big boards stand on the village green. Tap one to see everything there is to do, and to start it.

## Seven games for two

| Game | |
| --- | --- |
| Quilt Pairs | Find the matching patches |
| Four Buttons in a Row | Drop buttons, and line up four |
| Doodle and Guess | One draws, the other one guesses |
| Blanket Bounce | Hold a blanket together and catch what falls |
| Cake Tower | Take turns, and stack it sky high |
| Two Peas in a Pod | How well do you know each other? |
| Hide and Seek | Hide on the farm, dressed as a bush |

They open once the tutorial is finished: tap your partner's picture, then *Play a game*. The neighbours' own games are still there as well.

| | Tablet | Computer |
| --- | --- | --- |
| Walk | Left thumb on the left side; to the edge to trot. Or tap the ground | W A S D or arrow keys, or click |
| Do the obvious thing | Big round button | E, or the button |
| Use a tool | Choose it, then drag over the land | The same with the mouse, or keys 1 to 8 |
| Look, zoom | Drag on the right side, pinch | Drag, mouse wheel |

## Trying it on a computer

With [Node](https://nodejs.org) 22.13 or newer, and no other installation:

    node build/server.mjs      # then open http://localhost:8830 in two browsers

The home is then kept in the folder `data`.

## For grown-up tinkerers

Plain JavaScript and three.js. All models, textures, icons, music and sounds are made by code in this repository. The server is one file with no dependencies, and uses the SQLite inside Node.

    npm install
    npm run build                                  # writes build/
    python android/build.py                        # writes android/BoAndBa.apk (what it needs is explained at the top of that file)
    npm test                                       # the server, the shared world, and the tracks up the mountain
    node tools/duo.mjs tests/games.mjs             # two real browsers play all the games for two
    node tools/duo.mjs tests/gamebreaks.mjs        # the same, while things go wrong
    node tools/duo.mjs tests/mountainduo.mjs       # winter for two: skating, the mountain and the mine
    PART=1 node tools/duo.mjs tests/shutdowns.mjs  # the server is switched off and on (PART 1 to 3)

`ARCHITECTURE.md` explains how the parts fit together. Prices, crops, recipes, neighbours and all the words are in `src/data`.

## Credits

3D engine: [three.js](https://threejs.org) (MIT licence). Fonts: Baloo 2 and Nunito (SIL Open Font Licence).
