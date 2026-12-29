# Sound

`src/audio.js` plays the files in `audio/`. The scripts here make those files, so change the scripts and not the MP3s.

| Command | Makes |
| --- | --- |
| `python3 tools/audio/music.py [name ...]` | `audio/music/`: one loop per song, most with a `-hot` layer the game adds for boosts and stunts, and two finish fanfares |
| `python3 tools/audio/ambience.py [name ...]` | `audio/place/`: what each place and event sounds like |
| `python3 tools/audio/cities_berlin.py [name ...]`, `cities_paris.py`, `cities_rome.py`, `cities_istanbul.py` | The songs and places of that city, `berlin-*`, `paris-*` and so on in both folders; prints the numbers for `SOUND` in the city's `index.js`. `cities.py` is what they share, `south.py` the instruments of Rome and Istanbul |
| `python3 tools/audio/sfx.py` | `audio/sfx.mp3`: all effects and vehicle loops in one file; `audio/find/`: rare ones, loaded when they are played |
| `node tools/audio/record.mjs 0 60 race.mp3` | A recording of an autopilot race, with the full mix |

Listen to everything on `dev/audio.html`, served from the repository root.

Needs Python with `numpy scipy numba pedalboard mido`, and on Ubuntu `ffmpeg fluidsynth musescore-general-soundfont-lossless hydrogen-drumkits`.

## Sources

Every recording, instrument and old tune is credited in [audio/CREDITS.md](../../audio/CREDITS.md), those of Rome and Istanbul in `assets/cities/<city>/CREDITS.md`, which ship with the game. `real.py`, `south.py` and `field.py` download the recordings and check them on first use.
