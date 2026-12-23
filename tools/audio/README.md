# Sound

`src/audio.js` plays the files in `audio/`. The scripts here make those files, so change the scripts and not the MP3s.

| Command | Makes |
| --- | --- |
| `python3 tools/audio/music.py [name ...]` | `audio/music/`: one loop per song, most with a `-hot` layer the game adds for boosts and stunts, and two finish fanfares |
| `python3 tools/audio/ambience.py [name ...]` | `audio/place/`: what each place and event sounds like |
| `python3 tools/audio/sfx.py` | `audio/sfx.mp3`: all effects and vehicle loops in one file |
| `node tools/audio/record.mjs 0 60 race.mp3` | A recording of an autopilot race, with the full mix |

Listen to everything on `dev/audio.html`, served from the repository root.

Needs Python with `numpy scipy numba pedalboard mido`, and on Ubuntu `ffmpeg fluidsynth musescore-general-soundfont-lossless libttspico-utils`.

## Sources

- Instruments: MuseScore General sound font by S. Christian Collins and Fluid (R3) by Frank Wen, MIT licence, with parts in the public domain. Full text in `audio/LICENSE-soundfont.txt`.
- Voices: the German voice of SVOX Pico, distributed as Apache 2.0. No one was recorded for this game.
- Synthesised here: most drums, basses, leads, engines, effects, weather and crowds.
- Old tunes, all in the public domain: Carol of the Bells (Leontovych, 1916, melody only), Stille Nacht (Gruber, 1818), The Banks of Sacramento, sung in Hamburg as De Hamborger Veermaster (traditional), Jingle Bells (Pierpont, 1857), Die Gedanken sind frei (traditional), Joy to the World (Mason, 1839), Deck the Halls (traditional).
- Everything else is original, including the main theme.
