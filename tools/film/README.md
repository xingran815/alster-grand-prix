# Demo video

Makes the game's demo video. Nothing here is part of the game, and the game's files are not changed for it.

- `shots.js`: every shot, with its place in the year, its length and its camera.
- `cut.json`: the edit. Songs with their bars, shots with their lengths in bars, words, and where the music steps back for a hit.
- `page.js`: runs inside the game's page in place of the frame loop, so each picture may take as long as it needs.
- `render.mjs`: draws the shots in full quality, one video file without sound for each shot. Quick on a computer with a graphics card.
- `sounds.mjs`: records the game's own sounds for each shot.
- `titles.html`, `titles.mjs`: the words, in the game's fonts. A `logo.png` beside the titles folder takes the place of the name on the end card.
- `edit.py`: cuts the music, mixes the sound and puts everything together.

```
node tools/film/render.mjs --out film/wide --size 1920x1080 --mbps 60 --chrome     # tall: 1080x1350
node tools/film/sounds.mjs film/sounds
node tools/film/titles.mjs film/titles-wide 1920x1080
python3 tools/film/edit.py sound film/sounds film/sound.wav
python3 tools/film/edit.py picture film/wide film/titles-wide film/parts-wide     # ONLY=leap,loop redoes a few shots
python3 tools/film/edit.py join film/parts-wide film/sound.wav alster-grand-prix.mp4
```

Needs Node 20+ and Playwright with a browser, or Google Chrome and `playwright-core`; Python 3 with numpy, and ffmpeg with rubberband. If Playwright is installed elsewhere, point `NODE_PATH` at that `node_modules`.
