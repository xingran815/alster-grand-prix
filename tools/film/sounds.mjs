// Records the game's own sounds for each shot, in step with the pictures:  node tools/film/sounds.mjs <folder> [shot,shot]
import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path'; import { open } from './stage.mjs';
const [out, some] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const { browser, page } = await open({ width: 64, height: 36, q: 0 }), shots = some ? some.split(',') : await page.evaluate(() => Object.keys(film.SHOTS));
for (const id of shots) writeFileSync(join(out, `${id}.f32`), Buffer.concat((await page.evaluate((id) => film.sound(id, 0.8, id === 'finish' ? 7 : 1), id)).map((c) => Buffer.from(c, 'base64')))); // the finish rings on under the end card
await browser.close();
