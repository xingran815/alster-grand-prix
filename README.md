# Grand Prix of the Year

A 3D kart race for the browser, on the keyboard, a gamepad or a phone's touch screen. Choose Hamburg, Berlin, Paris, Rome or Istanbul: one race of about four minutes goes through the city from January to December 2026, past the events of each month. Race against seven rivals, or take a quiet drive alone.

A free fan project, not affiliated with any club, venue, festival, show or company that appears in it.

## Run it

There is nothing to install or build. The page must come from a web server, any static one does:

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

It needs WebGL 2 and `DecompressionStream`: a current Chrome, Edge or Firefox, or Safari from iOS 16.4 or macOS 13.3.

## Controls

| | Keyboard | Gamepad | Phone |
|---|---|---|---|
| Steer | Arrows or A, D | Left stick or cross | Left thumb |
| Gas, brake | Up or W, Down or S | RT or A, LT or B | Always on, Brake button |
| Drift, trick in the air | Space or Shift | RB or LB | Drift button |
| Use the item | E or Enter | X or Y | Item button, swipe down to throw backwards |
| Look back | C | | |
| Pause, sound | P or Esc, M | Start | Pause button |

## Files

- `index.html`, `src/shell.js`: the page. It stays open for the whole visit and holds one city at a time in a frame. Another city gets a new frame, and the old one goes with all the memory it had.
- `game.html`, `css/game.css`: the game in that frame, with its menus. It also runs by itself, for tests: `http://localhost:8000/game.html`.
- `assets/cities/<id>/poster.webp`, `card.webp`: the pictures of a city on the first page, the big one while the city loads.
- `src/main.js`: menus, saving and the loop. `game.js` joins race, world, camera and effects. `race.js` holds the rules and the rivals, `track.js` and `layout.js` lay the road.
- `src/cities/`: the cities, one folder for each, with its road, scenery, facts, finds and texts. `src/cities.js` loads one of them. How to make one: `src/cities/README.md`.
- `src/lang.js` and `src/lang/`: the languages. The English text is the key. For a new one add a line in `LANGS` and a file, then run `node tools/lang.mjs`, which names what is missing. `lesson.js`: how a newcomer learns to drift.
- `src/world.js`, `kit.js`, `buildings.js`, `people.js`, `props.js`, `models.js`, `textures.js`: what stands beside the road. `show.js` moves the people and events that play along with the karts (a city lists them in its `events.js`), `moves.js` makes the movements that were not recorded. `render.js`, `light.js`, `gfx.js`, `fx.js`: how it is drawn. `audio.js` and `audio/`: sound and music.
- `assets/`, `vendor/`: models, pictures and three.js. Binary models are stored as text (`*.bin.json`, made by `tools/art/text.mjs`).
- `tools/`: scripts that made the art and the sound, and `node tools/simulate.mjs normal 3`, which runs races without pictures. `dev/`: pages to look at single parts.
- `.claude/skills/play-game/`: lets a separate agent play and check the game.

For tests, the address takes options, for example `#city=rome&month=may&go=1&seed=3&q=0`.

## Saved data

The browser keeps stars, best times in seconds and options in `localStorage`, under `karting-city`, the name the game had first. Nothing leaves the device.

```json
{ "v": 1, "best": { "normal": 331.2 }, "stars": [0, 4], "opts": { "driver": 0, "level": "normal", "sound": true } }
```

`stars` lists calendar months from 0 (January) to 11 (December). January and February share one stretch: its star is saved as 0, and an old 1 counts for it too. `eggs` lists the ids of the finds.

Every other city has a record of its own beside it, `karting-city-<id>` (`karting-city-berlin`), in the same form without `opts`.

## Credits

Sources and licences are in `assets/*/CREDITS.md`, `assets/fonts/LICENSE.txt`, `audio/CREDITS.md`, `audio/LICENSE-soundfont.txt`, `vendor/three-LICENSE.txt` and `vendor/meshoptimizer-LICENSE.txt`. The facts link to their sources on the "What happened" page.
