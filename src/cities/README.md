# A city of the game

One city is loaded at a time. Everything that belongs to it lies in `src/cities/<id>/`, and `index.js` there exports it as default. The rest of `src/` is shared by all cities: read from it, don't write into it for one city only.

Start from `sample/index.js`, the smallest city that runs, and look at `hamburg/` for a finished one.

- See it: serve the folder and open `index.html#city=<id>&debug&at=300` (`at`: metres from the start; `month=<stretch id>`; `q=0`, `1`, `2` for the quality).
- Drive it without a picture: `node tools/simulate.mjs normal 3 <id>`. The slowest kart should be home within 5 minutes, with no `rescue`.
- Look at one stretch: `dev/shot.html?city=<id>&m=<number>`.
- Check its translations: `node tools/lang.mjs <id>`.
- A city appears on the home screen once it is in `CITIES` in `src/cities.js`.

## index.js

| Part | What it is |
| --- | --- |
| `MONTHS` | The stretches in order: `{ id, cal, cards }`. `cal`: calendar months, 0 to 11, no month in two stretches (the star is saved under the first). `cards`: `{ at, date, title, text, src }`, shown under "What happened", never during the race. |
| `buildCourse()` | Returns `{ track, ents }`, made with `layout()` from `src/layout.js`. |
| `ENV` | Light and weather by name: one for each stretch id, more for `GATES`. |
| `SCENES` | `{ [id]: { road, build(c) } }`. `road`: `snow`, `wet`, `tint`, `cobble` and more, see `roadMaterial` in `src/gfx.js`. Write `snow: 0` for summer, the default is winter. |
| `GATES` | Light that changes within a stretch: `{ [id]: { at: mark, light: env, before, after, until: mark } }`, for tunnels, halls and dives. |
| `TRAITS` | What is special about a stretch, by id: `dry` (no spray, no rain in a leap with `dip`), `dusty` (landings), `xmas: false` (no Christmas lights on houses, no garland, lights or snow on the karts, no bow on the item boxes, no fur on Ole's cap; leave it out for a December), `look` (clothes of those who play along: `race`, `dance`, `pride`, `kiez`, `travel`, `model`), `party` (fountains and fireworks under its high leap), `trucks`, `rainbow`, `rim`, `model` (see marks). |
| `FINDS` | Hidden finds: `{ id, name, hint, text, src }`, id in small letters. Only finds in this list can be found. |
| `GAGS` | What a find of your own shows: `{ [find id]: { build(F), run(q, me, dt, G), life, found(F, me, G), reset(F), stays } }`. `build` returns a THREE object; `run` moves it, `this` is the `Finds` of `src/finds.js`. |
| `WORDS` | `hello`, `chatter` (said twice), `all: [every rival greeted, else]`, `ranks` (five, from newcomer to local), `radar: [you drive, caught]`. |
| `MOMENTS` | Photos on the results page: `{ [event or find id]: [rank, seconds to wait, caption] }`. |
| `SOUND` | See below. `BOARD`: departure board at the start. `skyline(g, gy, spire)`: silhouette on the horizon. `DRIVERS`: eight of its own. `CREDITS`: paths of further credit files. `SHEETS: { shops, signs, fronts, rooms }`: your own versions of the files of these names in `assets/buildings/` (same layout), for shop windows and names in the language of the city. `AO`: shading of its own houses and landmarks, `assets/cities/<id>/ao.bin.json`, made by `tools/art/buildings/ao.mjs --city=<id>` and `tools/art/text.mjs`. |

`stretches([...])` in `src/layout.js` makes `MONTHS`, `ENV`, `SCENES` and `buildCourse` out of one object for each stretch: `{ month, env, lights, road, build(c), lay(L) }`. That way each stretch can be a file.

## The road

`lay(L)` gets `T` (`road`, `leap`, `tube` and `loop` of `src/track.js`) and `add pad boxes coins kicker roofs toys spot mover star zone sight mark here of`, all in metres from the start of the stretch. Each stretch needs one `star`. Boxes about every 15 seconds. About 4:20 for the whole city.

Marks with a meaning for the rules (all optional but the first):

- `finish`: the goal. The road goes on for at least 200 m, because the karts roll out there and the home screen looks at it (`home`: another place for that).
- `sink`, `dive`, `rise`, `float`: the road goes under water, the camera follows, and comes up again. Needs `T.level`, the height of the water.
- `shrink`: from here to the end of the stretch karts are small racing cars in a model world.
- `gp0`, `gp1`: a tunnel that echoes in it.

Leaps: with `glide` below 9 and `dip` (the landing lies lower than it looks) one is high: time slows down and the camera looks over the city. `dip` alone is a leap through a storm. See May, August and October in `hamburg/course.js`. At most two high ones in a city, where the view is best.

Finds without code of your own: `spot(name, 'slow' | 'land' | 'moin', s, l)`, `toys`, `add('camera')`, eight `add('key')` in the road, `add('button')`, and `late` (wait at the start), `everyone` (greet all rivals), `melody`, `bananas`, `slip`.

## The scenery

`build(c)`: `c` is the stretch under construction, `Ctx` in `src/world.js`; `s` in metres into the stretch, `x` in metres right of the centre line, negative is left. `c.r()` is the only source of chance, so that every start looks the same. Ready-made things are in `src/kit.js`, `src/props.js`, `src/ships.js`, `src/heat.js`.

- `c.star(s, x, height, radius)`: stays sharp and gets the full detail. The rest goes soft with the distance. Landmarks set with `c.land` are always sharp.
- Landmarks: `LAND.<name> = { make(g), from, lod }` from `src/buildings.js`, as in `hamburg/landmarks.js`. House kinds: `addHouse(name, { w, h, tints, make(g) })`, then usable in `c.street`.
- Flags: add to `FLAGS` in `src/kit.js` from your own file: `FLAGS.roma = ['#8e1f2f', '#f0b323']`.
- `c.lamps(a, b, gap, { make: (b, dir) => ... })` for street lamps of your own.
- `c.ahead = 200`: metres before the end of this stretch at which the next one is first drawn. 400 without it; less saves draw calls in dense streets.
- A picture you paint again later (a display): `TX.canvasTexture(canvas, { live: true })`. All others leave memory once they are on the graphics card.
- The iPhone counts: few draw calls and shapes, no pictures larger than 1024. Compare with `hamburg` in `G.pic.r.info`.

## Sound

Songs and places are files `audio/music/<name>.mp3` (and `<name>-hot.mp3`, the same with drums) and `audio/place/<name>.mp3`. Without a file for a stretch id, Hamburg's piece of that name plays, so call them `<city>-<name>`.

`SOUND`: `music: { name: { len, hot, bar } }` and `place: { name: seconds }` describe your files; `songs: { id: [first, later] }`, `places: { id: [one for each card] }`; `turn: { id: mark }` changes to the second song and place at a mark, `cards: { id: [song for each card] }` with the cards; `tunnel: { id: place }` inside tubes; `calm: { place: 0..1 }` how far the music steps back; `key: { song: semitones }` from D; `waves: { id: effect }` which crowd cheers; `voices: { hello, reply, reply2, crowd, all, grumble }`.

## Texts

English in the code. Translations in `src/cities/<id>/lang/<code>.js` for all eight languages: `export default { 'English text': 'translation' }`.

## Rules

No months, dates or event names during the race: the player should notice the time of year. No real persons, club crests, coats of arms, brands or symbols of parties. Attacks and deaths stay out. Every fact on a card has a source. Pictures only as JPEG, PNG or WebP, sound only as MP3, each with its licence in a `CREDITS.md`.

Movements of your own for the people of the crowd (riders, rowers): `rig()` and `addRows()` in `src/people.js`.
