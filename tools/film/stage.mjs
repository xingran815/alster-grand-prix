// Opens the game with its loop stopped, so that pictures can be taken one by one.
import { createRequire } from 'node:module';
import { existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const need = createRequire(import.meta.url), { chromium } = (() => { try { return need('playwright'); } catch { return need('playwright-core'); } })(); // see NODE_PATH in README.md
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../..'), ORIGIN = 'http://localhost:4173';
export async function open({ width = 1920, height = 1080, dpr = 1, chrome = false, q = 2 } = {}) {
  const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist'], ...(chrome ? { channel: 'chrome' } : {}) });
  const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr })).newPage();
  page.on('pageerror', (e) => console.error('page:', e.message)); page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.route('**/*', (r) => { const p = new URL(r.request().url()).pathname, f = join(ROOT, p === '/' ? 'index.html' : decodeURIComponent(p)); return existsSync(f) && statSync(f).isFile() ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await page.goto(`${ORIGIN}/#q=${q}&debug`);
  await page.waitForFunction(() => window.ready, null, { timeout: 600000, polling: 500 });
  await page.addStyleTag({ content: 'body[data-screen=film] > :not(canvas) { display: none !important }' });
  await page.evaluate(() => import('/tools/film/page.js'));
  return { browser, page };
}
