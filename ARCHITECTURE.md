# How the code fits together

three.js + plain JavaScript modules, bundled by esbuild into `build/game.js`. A small Node server (`build/server.mjs`) gives out the page and keeps two players in step. No other downloads at run time. **Every model, texture, icon and sound is made by code.**

## Two players

- **One world, two copies.** `G.state` is plain JSON. `src/net/link.js` compares it with the last known shared copy a few times a second and sends only the differences (`src/net/sync.js`: numbers travel as "plus 5", lists of things with an `id` or `n` item by item). The server (`server/homes.mjs`) puts everybody's changes in one order, sends them on and saves them in SQLite (`server/store.mjs`). `MINE` in `sync.js` lists what is never shared, such as settings.
- **Nothing gets lost.** Changes stay in a list until the server confirms them, and are sent again after a break. The server ignores what it already has. A server that comes back with an older world asks the device for its newer one (`want`), and a server without the home gets it back (`create` with code and uid).
- **`G.duo`** (`src/together/duo.js`): `on` (two-player build), `live` (the other one is here now), `lead` (one device looks after the clock and gives things out), `send/hear` for messages, `both([step, page])` and `meet(key)` to wait for each other, `puppet(token)/unpuppet(token)` to move the other bear yourself during a scene, `night()`. Give out new numbers with `G.duo.uid(obj, key)`.
- **`src/together/refresh.js`** puts the picture right after a change from the other side. New shared state that can be seen needs a line there.
- **`G.partner.remote`** is true while somebody plays that bear. Its `walkTo`, `play`, `place` and speech then do nothing here.
- **`G.mate.along(kind, data, text, icon)`** asks the other player to come to something big. **`G.game2`** (`src/together/games.js`) runs the games for two. A game is `{id, name, icon, text, how, coop?, world?, make(T)}`; `T.send/on` is ordered and never lost, `T.cast/hear` is quick and may be lost, `T.rng` is the same on both sides, `T.finish({win, stars, best, text})` ends it.
- **Farming for two:** `src/together/hose.js` (`G.hose`, roles `hose` and `pump`, nothing saved), `src/together/hearttree.js` with `heartshape.js` (`G.heart`, saved in `state.heart: {n, bo, ba, bloom}`) and `src/together/heave.js` (`G.heave`). Enormous crops are `state.farm.big`; which crops can grow so large, and how large, is `WHOPPERS` in `src/systems/farm/tiles.js`. In heave-ho exactly one device counts the pulls and calls `G.farm.heaved()`; after a break the one with fewer pulls gives way. `src/together/beat.js` is the big round button with the closing ring.
- **Weeds:** `src/systems/farm/weeds.js`, called from the farm's `night`. They are ordinary obstacles with a `weed` stage (1 to 4), saved in `state.farm.ob` with letters of their own (`WEED` in `farm/obstacles.js`), and counted in `T.weeds`, never in `T.left`. So `plotCleared` and the keepsakes do not notice them. `T.take` also returns what has `grown`, for the second player after a night. Test: `node tools/duo.mjs tests/weeds.mjs --size 640x480`.
- **Without a server** (`?fresh`) the game runs for one player with a temporary save. Only for tests.

## Rules for every module

1. A module is a *feature*: `export default { id, defaults(state), init(G), start(G), update(G, dt), minute(G, min), night(G, news), morning(G, news, {allNight, newSeason}), beforeSave(G) }`. All parts are optional. `init` runs once in the order of `src/features.js`, then every `start`. Set your alias in `init` (`G.farm = this`).
2. Save data lives in `G.state[yourId]` (from `defaults`), plain JSON only. Changes are sent within a second, and at once after `G.save()`. Call `G.save()` after anything the player would hate to lose.
3. Other features may be missing or half-built. Call across with optional chaining: `G.kitchen?.open?.('pan')`. Never import another feature's file; import only `core/*`, `data/*`, `gfx/kit.js`, `world/layout.js`, `world/ground.js`, `ui/ui.js` (`ico`, `icon`).
4. Gameplay time uses `G.sched` (`wait`, `after`, `every`, `tween`) or `update(dt)`, **never** `setTimeout`, `Date.now()` or your own `requestAnimationFrame`: tests step the clock by hand.
5. Money and items only through `G.pay / G.earn / G.add / G.take`.
6. Everything is touch-first on a tablet held sideways: targets at least 56 px, text at least 18 px, icons always with a word the first time. Must also work by mouse. Must fit 1024x768, 1280x800 and 1180x820 without cut-off text.
7. Cosy first: nothing dies, nothing is lost, nothing nags, no punishments. Respect `G.state.settings.calm` (reduced motion) and `noTiming` (no timing tests: always succeed gently).
8. Words the player reads: warm, plain, cutesy British English, no em dashes. Speak clearly and kindly to the player, in full sentences that explain what is going on and what to do next. Story and dialogue may be chatty and narrative, with an occasional rhyme, but buttons, labels and names stay short so they fit. No recorded voices: characters babble through `G.audio.babble` (the UI does this by itself).
9. Expressions: a spoken line may start with a mood tag, `[mood] text`, to set the speaker's face and portrait. Moods: neutral, happy, asleep, sleepy, surprised, sad, love, think, busy, read, munch, wink, hearts, cross, shy, laugh, excited, worried, proud. Tags work only where text goes through `ui.bubble` (`say`, `talk`, `G.ui.tip`, festival `say`/`talk`), shop `say` and minigame `bubble`. Never tag text shown elsewhere (story pages, letters, toasts, cards, hints, windows, menus). Bubbles stay up long enough to be read, so chain timed lines with `.then`.
10. Performance: a mid-range tablet must hold 30 frames. Merge static shapes with `Kit`, repeat with `scatter`/`InstancedMesh`, reuse geometries and `MAT.*`. Whole outdoor view budget is 150 draw calls and 450k triangles, so keep your share small. Never allocate in `update` without need.
11. CSS: put it in your own `.css` file, `import css from './x.css'`, `addCSS(css)` once. Prefix your classes. Reuse the kit's look (`felt`, `btn`, `tile`, `grid`, `row`, `tabrow`, `switch`, CSS variables). The style is *stitched felt and buttons*: cream panels, dashed stitches, soft wobbly corners.

## The world

`src/world/layout.js` is the one shared map (metres; x east, z south, y up; one tile = 1 m). Homestead x 0..64, z 0..64 in 16 plots; Whispering Wood x -72..-8; Hedge Lane x 64..96; Thimblebrook x 96..168, z 0..64; Shell Cove x 96..168, z 74..114. `face` 0 looks south (+z), PI/2 east, PI north, -PI/2 west. `ground.js` has `height(x,z)`, water levels, `pondDist`, `brookDist`.

`G.world`: `.out` (group for all outdoor meshes) · `.grid` (walk grid: `block(id, {x,z,r} | {x,z,w,d,a} | [..])`, `unblock(id)`, `isFree`, `nearestFree`, `path`) · `.open(x,z,w,d)` / `.close(...)` carve walkable strips over water · `.addFloor(fn(x,z)→height|null)` for docks and bridges · `.height(x,z)` · `.loc` current location, `'out'` outdoors · `.addLocation(id, {group, grid, height, y, camera, onEnter, onExit})` · `.enter(id, x, z, face, {fade, withPartner})` · `.addSpot({id, loc, x, z, r, h, icon, label, when, act(G), priority, actor, stand:{x,z,face}})` / `.removeSpot(id)`: anything usable with the big button or a tap. `label`/`icon` may be functions.

## G at a glance

- `G.state`, `G.save(now?)`, `G.bus.on/emit`, `G.sched`, `G.rng`-style helpers in `core/util.js` (`rng`, `rand`, `hash01`, `el`, `clamp`, `lerp`, `damp`, `smooth`, `ease`, `listText`, `plural`), `G.dayRng(tag)` stable per day.
- `G.time`: `.day .season(0-3) .dayOfSeason(1-14) .year .min(360..1800) .hour .dark(0..1) .isNight .weather('sun rain breeze storm haze snow fog') .wet .fullMoon .weatherOn(day) .hold(token) .release(token) .text()`. One real second = one game minute. Windows, talks and cards hold the clock by themselves.
- `G.player`, `G.partner`, `G.bears.bo/.ba`: `Actor` with `.pos .heading .loc .walkTo(x,z,{near,face})→Promise<bool> .faceTo(p) .play(anim,{dur,loop,hold}) .idle() .say(text,{kind}) .talk(lines,{choices})→Promise<id> .emote(id) .place(x,z,face,loc) .hidden .creature .distTo(o)`. New ones: `new Actor(G, {id,name,kind,look,voice,colour,x,z,face,speed})` from `core/actor.js`.
- `G.lock(token)/unlock(token)` stop player control. `G.locked`. `G.open(id)` has something unlocked (`wood` day 3, `cove` and `nightmarket` day 15, `stall` day 29).
- `G.has(key,n) G.count(id) G.add(key,n) G.take(key,n,{any}) G.pay(n,why)→bool G.earn(n,why) G.stat(k,n) G.stamp(group,id)→true if new G.hasStamp`. Item data: `data/items.js` (`item(key)`, `itemName`, `sellPrice`, `hasTag`, `byCat`, `defineItems`, `registerResolver`). Keys: `carrot`, `carrot:1` Lovely, `carrot:2` Prize.
- `G.ui`: `bubble(who,text,{kind:'say|think|shout|tip',dur,tap})`, `talk(who,lines,{choices})`, `narrate(pages,{title,art})` story window, `tip(id,text)` said once by the companion, `hint(text|null)` standing instruction, `toast(text,icon)`, `card({title,text,icon|art})→Promise`, `window({title,icon,body(el,win),tabs,width,full,foot,onClose})→win{close,refresh,setFoot,closed}`, `ask(title,text,buttons)→id`, `pickItem({title,filter,price})→key|null`, `tile(key,{n,price,onclick,on,off,unknown,sub})`, `price(n)`, `fade(fn,text)`, `emote(who,id)` (heart, note, sleep, surprise, question, sparkle, sad, sweat), `setRing(list,current,onPick)`, `addTab(id,icon,label,open)`, `mini(on)` hides the HUD for a minigame, `cutscene(on)`, `busy`. `ico(id)` gives an icon span, `icon(id)` the svg text.
- `G.input.capture({down(p)→bool, move(p), up(p,cancelled), tap(p)→bool, action()→bool, key(e)→bool})→release`. `p = {x,y,g:{x,y,z},dx,dy,type}`. `G.input.screen(x,y,z)`, `G.input.ground(px,py)`.
- `G.cam`: `shot({x,y,z,yaw,pitch,dist},dur)→Promise` then `release()`; `occluders.push({x,z,r,h,set(k)})` fades things that hide the bear; `zoom`, `want`, `limits`.
- `G.audio.sfx(name,{vol,rate})`, names below. `G.audio.music(theme|null)` forces a theme (`festival`, `minigame`, `title`), null goes back to the season's own music.
- `G.light = {sun, hemi, setIndoor(on)}` (land). `G.quality.now = {fur,furNpc,furFarm,npcs,shadow,grass,dpr,fps}`, event `quality`.
- `gfx/kit.js`: `Kit` builder (`box cyl cone ball blob lathe tube slab torus at`), `MAT.paint/indoor/gloss/sway/glow/glass/paint2`, shared uniforms `U`, `scatter`, `setPlace`, `patch`, `merge`, `paint`, `dispose`, `SEASON_COL`, `WOODC`, `STONEC`. Sizes in metres; shapes stand on their base.

**Events** on `G.bus`: `minute(min) hour(h) dusk day(day,info) awake(info) season(i) zone(id,was) loc(id,was) gain(key,n,first) inv spend(n,why) earn(n,why) order(id) built(id) stamp(group,id) swap(who) mate menu key(e) action walktap(g) quality saved` plus: `harvest(cropId,key,n) plant(id) water(n) clear(kind,x,z) plotdone(plotId) keepsake(plotId) tool(id,level) cook(recipeId,key,first) eat(key) catch(fishId,size,first) forage(id) pet(animalId) animal(kind) gift(personId,key,reaction) friend(personId,cup) chat(personId) request(done) minigame(id,score) festival(id) decorate(roomId) letter(id) festivalstart(id)`. Emit yours; listen to others freely.

**Sound names**: `tap open close page pickup pay coins nope fanfare sparkle pop step_grass step_path step_wood step_snow step_sand hoe water plant harvest sickle axe hammer treefall rockbreak splash plop reel bell sizzle bubble chop stir pour whoosh knock door gate purr hen duck goat sheep cow pony rabbit cat dog frog owl bird bee thunder drum cheer ribbon camera tick letter build snore yawn hug boop`.

**Creature kinds** for `Actor`/`G.makeCreature`: `bo ba` · neighbours `badger beaver squirrel alpaca frog capybara hedgehog mouse moose redpanda tortoise fox` · farm `hen duck rabbit goat sheep cow pony` · pets `kitten puppy` · wild `butterfly bluebird dormouse owl moth heron turtle pondfrog duckling dragonfly beetle snail`. Animation names every upright creature has: `idle sit sleep wave talk happy(dance) sad yawn stretch scratch read knit eat drink carry hoe water plant harvest(pick up) chop(axe) hammer sickle fish(hold rod) reel cook(stir) knead push hug boop kiss point highfive paint clap think sniff cheer lie(on back) swim skate ride photo`. Four-legged ones: `idle walk(auto) eat sleep happy sit call`. `creature.hold(object3d)` puts a prop in the right paw; `creature.face('happy|sleepy|surprised|sad|love|think|neutral')`.

## Who offers what

| Alias | Offers to others |
| --- | --- |
| `G.builder` | `has(id) job why(id) order(id)`; list in `systems/builder.js` (`BUILDS`) |
| `G.land` | sky, light, ground, trees, weather, wood, cove. `G.land.glide()` season-morning camera glide |
| `G.evenings` | Fig's night market on dry summer evenings: `isMarket()`, `market()`, `song()`; festivals at home from year 3: `canHost()`, `host()` |
| `G.buildings` | outside looks: `refresh()`, `prop(id)→Object3D` (bunting, lantern, stall, crate, cake, rowboat, snowbear, table, rug, paperboat, giftbox, telescope, keepsakes by plot id), `setFestival(id|null)`, `gardenGate(open)`, `houseStyle({wall,roof,door})` |
| `G.house` | `give(furnitureId,n)`, `catalogue(opts)`, `seats(kind)→[{x,z,face,loc,pose,y}]`, `bedSpot(who)`, `has(furnitureId)`, `cosiness()`, `placeMode(on)`, `FURN` data |
| `G.uses` | registry: `G.uses.stove = {icon, label, when?, act(G, piece)}`. The house makes a spot for every placed piece whose data has `use: 'stove'`. Known uses: `stove bowl teapot oven jampot cheesecrock churn icebox cupboard chest mill mirror wardrobe bed sofa fridge radio bookshelf telescope arcade craft bath instrument homebook hearth` |
| `G.farm` | `plotCleared(id) isClear(x,z) clearedCount() toolLevel(id) upgrade(id) setTool(id) reserve(id,{x,z,w,d})→bool release(id) flowers()→{total,white} cropsReady() waterAll()` |
| `G.kitchen` | `open(station) learn(recipeId) known(id) eat(key) effect` |
| `G.larder` | what is kept at home instead of in the backpack: `open(place)` for `icebox cupboard chest`, `fetch(keys)` brings things back for cooking. `G.kitchen` cooks from there too |
| `G.charms` | the six night market vendors, three each evening (`systems/nightstalls.js`): `open(id) use(item) on(item)` (working today) `owns(item)` (treasures) `tonight() names()` |
| `G.fishing` | `start(where) pondFish`. Better rods widen the hours, seasons and weather (`_odds`) |
| `G.animals` | `openShop() list pet count(kind)`. A pet is one animal on both devices: `rec.by` is the bear it follows, and that bear's device moves it (message `pet`) |
| `G.people` | `actor(id) points(id) cups(id) addFriend(id,n) addOption({id,who,icon,text,when,act}) atWork(id) say(id,text) menu(id)` |
| `G.post` | `send({id,from,title,text,items:{key:n},buttons,now})`, letters arrive in the postbox next morning |
| `G.shops` | `open(shopId)` |
| `G.minigames` | `today()→[ids] play(id) list` |
| `G.festivals` | `today()→festival|null next()→{festival,inDays} list board()` (the window behind the boards on the green, `FESTBOARDS` in `world/buildings.js`) |
| `G.skating` | the game on any ice (`G.world.surface(x,z) === 'ice'`): `cur` (the running game, or null), `twirl()` |
| `G.mountain` | the places `mountain` and `mine`, only open while `G.land.river` is frozen: `up() down() course() dig(node) bites()`. `systems/mountain/foot.js` and `cave.js` build them; `course.js` has `plan(seed,{easy})`, which lays out a Tumble Run without needing a screen, and `run()`. The save always holds the bears at the river, never on the mountain |
| `G.pixies` | `list today plan()`. Which pixie comes, and where, is worked out from the day, so both devices agree |
| `G.companion` | `with` (walking paw in paw), `follow(on)`, `activity`, `helpNear(x,z)` |
| `G.story` | first ten minutes and tips. Flags in `G.state.flags` |

## The Android app

`android/` holds a small Java app without any libraries. It does not contain a second server: it runs the same `build/server.mjs` with the copy of Node that Termux makes for Android.

- `android/build.py` builds it without Gradle. Node and its libraries go into the APK as `lib….so`, because Android only lets an app run programs from the folder where its libraries are unpacked. Names such as `libz.so.1` are not allowed there, so the script shortens them inside the files as well.
- `Game.java`: the game's files (unpacked from the app, or fetched from this repository's `main`), and how Node is started. An update replaces all files in one go and keeps the last version beside them.
- `GameService.java`: keeps the server going. The server gets `BOBA_APP`, a word it repeats in `/healthz`, so that a server in another app is never mistaken for our own. It saves and stops when its standard input closes: that also happens when Android removes the app.
- `MainActivity.java`: the screen. Tapping the icon starts the service and opens the browser as soon as the server answers.
- **The signing key is not in this repository.** Android only installs an update that is signed with the same key, so keep the folder `bobahome-signing-key` safe.
- The finished app is in the branch `app`, which holds nothing else and never gets merged, so that `main` stays small. A new version replaces that branch with one new commit.
- **Pushing to `main` is a release.** The app's *Look for a newer version* takes `index.html`, `manifest.webmanifest`, `build/`, `fonts/` and `icons/` from there, whenever `build/version.txt` differs. Run `node tools/build.mjs` first.

## Testing

`node tools/build.mjs --dev` then `node tools/try.mjs "fresh&hour=10&at=24,34" script.mjs`. Address options: `fresh` (temporary save, skips the introduction), `day=15`, `hour=18.5`, `weather=rain`, `at=x,z,yaw,dist,pitch`, `items=wood*50,carrot:1*3`, `buttons=5000`, `all` (everything unlocked and built), `q=high|standard|light`, `who=ba`, `notips`. In the page: `__G`, `await __step(seconds)`.

With two players: `node tools/duo.mjs script.mjs` starts a real server and two copies of Chrome. See `tests/games.mjs`, `tests/gamebreaks.mjs`, `tests/farmtogether.mjs` (`ONLY=cuts` or `ONLY=stress` breaks the connection on purpose), `tests/mountainduo.mjs` (`PART=1` the news and the skating, `PART=2` the run and the mine), `tests/shutdowns.mjs` and `tools/chaos.mjs` (the tutorial while everything goes wrong).

On a virtual Android tablet: `python android/build.py --test`, install `android/BoAndBa-test.apk`, then `node tools/duo.mjs tests/shutdowns.mjs --app emulator-5554` (with `ADB` set to the path of adb). Two copies of Chrome then play on the app's server while it is switched off and killed.
