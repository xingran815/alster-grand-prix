// Records the sound of an autopilot race, faster than real time, to check the mix by ear or by numbers.
//   node tools/audio/record.mjs [first stretch 0-10] [seconds] [out.mp3] [seed] [city]
// Needs Playwright with Chromium, and ffmpeg.
import { spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../..', import.meta.url));
const [month = 0, secs = 60, out = 'race.mp3', seed = 3, city = 'hamburg'] = process.argv.slice(2);
const TYPES = { '.js': 'text/javascript', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = createServer(async (q, r) => {
  try {
    const path = normalize('/' + decodeURIComponent(q.url.split('?')[0]));
    const body = path === '/' ? '<!DOCTYPE html>' : await readFile(join(root, path));
    r.writeHead(200, { 'content-type': TYPES[extname(path)] || 'text/html' }); r.end(body);
  } catch { r.writeHead(404); r.end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const browser = await chromium.launch(), page = await browser.newPage(), problems = [];
page.on('pageerror', (e) => problems.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
await page.goto(`http://127.0.0.1:${server.address().port}/game.html`);
const { chunks, log } = await page.evaluate(async ([month, secs, seed, city]) => {
  const { travel } = await import('/src/cities.js'), C = await travel(city);
  const { GameAudio } = await import('/src/audio.js'), { Ride } = await import('/dev/ride.js');
  const ctx = new OfflineAudioContext(2, 44100 * secs, 44100), A = new GameAudio('/audio/', ctx), log = [], FPS = 30;
  await A.unlock();
  for (let i = month; i < C.MONTHS.length; i++) await A.preload(i);
  await Promise.all(['music/star', 'music/santa'].map((n) => A.fetch(n)));
  A.tidy = () => {}; // rendering outruns downloads, so keep everything in memory
  for (const n of ['setSong', 'setMix', 'setSpecial']) { const f = A[n].bind(A); A[n] = (x, ...o) => { const l = `${n.slice(3)} ${n === 'setMix' ? Object.keys(x).join(' and ') : x}`; if (log.at(-1)?.[1] !== l) log.push([+ctx.currentTime.toFixed(1), l]); return f(x, ...o); }; }
  const ride = new Ride(A, { month, seed });
  const tick = (t) => ctx.suspend(t).then(async () => {
    ride.step(1 / FPS); await new Promise((r) => setTimeout(r)); // let started loops attach
    if (t + 1 / FPS < secs) tick(t + 1 / FPS);
    ctx.resume();
  });
  tick(0.05);
  const b = await ctx.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), pcm = new Float32Array(l.length * 2);
  for (let i = 0; i < l.length; i++) { pcm[2 * i] = l[i]; pcm[2 * i + 1] = r[i]; }
  const chunks = [];
  for (let i = 0; i < pcm.length; i += 750000) chunks.push(await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(new Blob([pcm.slice(i, i + 750000)])); }));
  return { chunks, log };
}, [+month, +secs, +seed, city]);
await browser.close(); server.close();
const { status, stderr } = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', '-', '-q:a', '4', out], { input: Buffer.concat(chunks.map((c) => Buffer.from(c, 'base64'))) });
for (const [t, what] of log) console.log(String(t).padStart(6), what);
console.log(status ? `ffmpeg: ${stderr}` : `Wrote ${out}`);
if (problems.length) console.log('Problems:\n' + problems.join('\n'));
process.exit(status || problems.length ? 1 : 0);
