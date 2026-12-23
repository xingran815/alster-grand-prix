# Sound

`src/audio.js` plays the files in `audio/`. The scripts here make those files, so change the scripts and not the MP3s.

| Command | Makes |
| --- | --- |
| `python3 tools/audio/music.py [name ...]` | `audio/music/`: one loop per song, most with a `-hot` layer the game adds for boosts and stunts, and two finish fanfares |
| `python3 tools/audio/ambience.py [name ...]` | `audio/place/`: what each place and event sounds like |
| `python3 tools/audio/sfx.py` | `audio/sfx.mp3`: all effects and vehicle loops in one file |
| `node tools/audio/record.mjs 0 60 race.mp3` | A recording of an autopilot race, with the full mix |

Listen to everything on `dev/audio.html`, served from the repository root.

Needs Python with `numpy scipy numba pedalboard mido`, and on Ubuntu `ffmpeg fluidsynth musescore-general-soundfont-lossless hydrogen-drumkits libttspico-utils`.

## Sources

- Recorded instruments (`real.py`, downloaded and checked on first use): VSCO 2 Community Edition by Versilian Studios, CC0; Salamander Grand Piano V3 by Alexander Holm, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), resampled and mixed; drums from the Colombo Acoustic Drumkit by Marcos Guglielmetti (Ubuntu package `hydrogen-drumkits`), GPL 2 or later with an exception that lets music made with it carry any licence.
- Recorded in Hamburg (`field.py`), all CC0 on Freesound: Millerntor by itmightgetloud ([829456](https://freesound.org/s/829456/)), port birthday by ckater ([353436](https://freesound.org/s/353436/)), Landungsbrücken ([342878](https://freesound.org/s/342878/)) and Christmas market ([457618](https://freesound.org/s/457618/)) by Pfannkuchn, FC St. Pauli against Bochum by ralphloop ([492984](https://freesound.org/s/492984/)).
- Other instruments: MuseScore General sound font by S. Christian Collins and Fluid (R3) by Frank Wen, MIT licence, with parts in the public domain. Full text in `audio/LICENSE-soundfont.txt`.
- Voices: the German voice of SVOX Pico, distributed as Apache 2.0. No one was recorded for this game.
- Synthesised here: basses, leads, engines, effects, weather, and the drums and crowds that are not recorded yet.
- Old tunes, all in the public domain: Carol of the Bells (Leontovych, 1916, melody only), Stille Nacht (Gruber, 1818), The Banks of Sacramento, sung in Hamburg as De Hamborger Veermaster (traditional), Jingle Bells (Pierpont, 1857), Die Gedanken sind frei (traditional), Joy to the World (Mason, 1839), Deck the Halls (traditional).
- Everything else is original, including the main theme.
