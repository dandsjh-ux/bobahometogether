# Bo and Ba's Home

A cosy life builder about two small, round, very fluffy bears who inherit a cottage beside an overgrown valley. Clear the land, plant it, cook what grows, fill the house with rooms and animals, and become part of a village of twelve neighbours.

**One player. Plays offline. Saves on your device by itself.** You play Bo or Ba; the other bear lives with you, keeps you company, helps and explains things in speech bubbles. You can swap at any time.

## Play

**On a computer:** download this repository (Code, Download ZIP), unpack it and double-click `index.html`. No installation and no internet needed.

**On a tablet:** open the game from a web address once (for example GitHub Pages for this repository), then choose *Add to Home Screen*. After that first visit it opens full screen and works with no internet.

| | Tablet | Computer |
| --- | --- | --- |
| Walk | Left thumb on the left side; to the edge to trot. Or tap the ground | W A S D or arrow keys, or click |
| Do the obvious thing | Big round button | E, or the button |
| Use a tool | Choose it, then drag over the land | The same with the mouse, or keys 1 to 8 |
| Look, zoom | Drag on the right side, pinch | Drag, mouse wheel |
| Be nice to the other bear | Tap the bear or the round picture | Click |

One real second is one game minute. The clock stops in windows, talks, cooking, decorating and minigames, and when you leave.

## Saving

- The game saves every ten seconds, every night, after anything important, and when you leave or lock the screen.
- Two alternating save slots are kept, so a crash while saving cannot spoil the game.
- A copy of each morning is kept for 14 days: Settings, My game.
- *Download* there saves the whole valley as a small file, and *Choose file* opens it on another device.
- Nothing is sent anywhere. Clearing the browser's data removes the saves, so download a copy first.
- A game opened from disk and the same game opened from a web address keep separate saves. Move between them with the download file.

## For grown-up tinkerers

Plain JavaScript and three.js. All models, textures, icons, music and sounds are made by code in this repository.

    npm install
    npm run build      # writes build/game.js, build/style.css and sw.js
    npm run serve      # http://localhost:8820, also for a tablet on the same Wi-Fi

`ARCHITECTURE.md` explains how the parts fit together. Prices, crops, recipes, neighbours and all the words are in `src/data`.

## Credits

3D engine: [three.js](https://threejs.org) (MIT licence). Fonts: Baloo 2 and Nunito (SIL Open Font Licence).
