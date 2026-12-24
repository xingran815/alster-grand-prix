// Draws shots in full quality, one picture after the other, and saves each as a video file without sound.
//   node tools/film/render.mjs --out <folder> [--size 1920x1080] [--dpr 2] [--mbps 80] [--chrome] [--shots a,b]
// dpr 2 draws twice as wide and high and shrinks the picture, which smooths every edge. A computer with a graphics card needs a few
// minutes for all shots; without one it takes hours. --chrome uses the installed Google Chrome. Shots that are done already are skipped.
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { open } from './stage.mjs';
const { values: o } = parseArgs({ options: { out: { type: 'string' }, size: { type: 'string', default: '1920x1080' }, dpr: { type: 'string', default: '2' }, mbps: { type: 'string', default: '80' }, chrome: { type: 'boolean' }, shots: { type: 'string' }, fps: { type: 'string', default: '60' }, frames: { type: 'string' } } });
const [width, height] = o.size.split('x').map(Number); mkdirSync(o.out, { recursive: true });
const { browser, page } = await open({ width, height, dpr: +o.dpr, chrome: o.chrome });
console.log('graphics:', await page.evaluate(() => { const g = G.pic.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); return `${g.getParameter(e.UNMASKED_RENDERER_WEBGL)}, ${G.pic.W}x${G.pic.H}`; }));
const all = await page.evaluate(() => Object.keys(film.SHOTS));
for (const id of o.shots ? o.shots.split(',') : all) {
  const file = `${o.out}/${id}.h264`; if (existsSync(file)) { console.log(id, 'is there already'); continue; } const t = Date.now();
  let count = await page.evaluate(([id, w, h, fps, mbps, frames]) => film.record(id, { w, h, fps, bitrate: mbps * 1e6, frames }), [id, width, height, +o.fps, +o.mbps, +o.frames || 0]);
  const parts = []; for (;;) { const r = await page.evaluate(() => film.more(30)); parts.push(Buffer.from(r.data, 'base64')); if (r.done) break; }
  writeFileSync(file + '.part', Buffer.concat(parts)); renameSync(file + '.part', file);
  if (id === 'finish' || o.frames) writeFileSync(`${o.out}/${id}-last.png`, Buffer.from(await page.evaluate(() => film.small.canvas.toDataURL('image/png').slice(22)), 'base64')); // to check the colours of the video against
  console.log(`${id}: ${count} pictures, ${((Date.now() - t) / 1000).toFixed(1)} s, ${(Buffer.concat(parts).length / 1e6).toFixed(1)} MB`);
}
await browser.close();
