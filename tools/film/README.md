# Demo video

Makes the game's demo video. Nothing here is part of the game, and the game's files are not changed for it.

- `shots.js`: every shot, with its place in the year, its length and its camera.
- `page.js`: runs inside the game's page in place of the frame loop, so each picture may take as long as it needs.
- `render.mjs`: draws the shots in full quality, one video file without sound for each shot. Quick on a computer with a graphics card.

Needs Node 20+ and Playwright with a browser, or Google Chrome and `playwright-core`. If either is installed elsewhere, point `NODE_PATH` at that `node_modules`.
