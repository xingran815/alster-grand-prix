// Turns the words of the film into transparent pictures, in the game's own fonts:  node tools/film/titles.mjs <folder> <width>x<height>
import { createRequire } from 'node:module'; import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '../..'), [out, size] = process.argv.slice(2), [width, height] = size.split('x').map(Number), tall = height > width; mkdirSync(out, { recursive: true });
const cut = JSON.parse(readFileSync(join(HERE, 'cut.json'), 'utf8')), logo = existsSync(join(out, '../logo.png')) ? `data:image/png;base64,${readFileSync(join(out, '../logo.png')).toString('base64')}` : null;
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width, height } });
await page.route('**/*', (r) => { const p = new URL(r.request().url()).pathname; return r.fulfill({ path: join(ROOT, p === '/' ? 'tools/film/titles.html' : p) }); }); await page.goto('http://localhost:4173/');
const br = tall ? '<br>' : '', NAME = tall ? 'Alster<br>Grand Prix' : 'Alster Grand Prix', mid = (y, html, cls = '') => `<div class="t center ${cls}" style="top:${Math.round(y * height)}px">${html}</div>`;
const title = (h) => logo ? `<div class="logo"><img src="${logo}" style="height:${h}px">Hamburg 2026</div>` : `<div class="name">${NAME}<small>Hamburg 2026</small></div>`;
const all = {
  hook1: mid(tall ? 0.1 : 0.06, `<div class="big">Hamburg’s ${br}whole year 2026</div>`), hook2: mid(tall ? 0.1 : 0.06, `<div class="big">in one free ${br}kart game</div>`),
  name: mid(logo ? (tall ? 0.075 : 0.02) : tall ? 0.1 : 0.13, title(500)),
  end1: mid(tall ? 0.04 : 0.01, title(500)),
  end2: mid(tall ? 0.6 : 0.6, `<div class="go">Play it free in your browser<b>Link in the post</b><small>On a phone or computer, nothing to install</small></div>`),
  end3: mid(tall ? 0.84 : 0.885, `<div class="fine">A free fan project, not affiliated with ${br}any club, venue, festival, show or company in it.<br>Piano recordings: Salamander Grand Piano by Alexander Holm, CC BY 3.0</div>`),
};
for (const s of cut.shots) if (Array.isArray(s.text)) all[`c-${s.shot}`] = `<div class="t caption"><div class="month">${s.text[0]}</div><div class="what">${s.text[1]}</div></div>`;
for (let m = 0; m < 12; m++) all[`y-${m}`] = `<div class="t center year">${[...'JFMAMJJASOND'].map((l, i) => `<i class="${i < m ? 'past' : i === m ? 'now' : ''}">${l}</i>`).join('')}</div>`;
const at = {};
for (const [id, html] of Object.entries(all)) {
  await page.evaluate(([h, tall]) => { document.body.className = tall ? 'tall' : ''; document.body.innerHTML = h; }, [html, tall]); await page.evaluate(async () => { await document.fonts.ready; for (const i of document.images) await i.decode(); });
  const b = await page.evaluate(() => { const r = document.body.firstElementChild.getBoundingClientRect(); return { x: Math.floor(r.x), y: Math.floor(r.y), width: Math.ceil(r.width) + 1, height: Math.ceil(r.height) + 1 }; });
  if (b.x < 0 || b.y < 0 || b.x + b.width > width + 1 || b.y + b.height > height + 1) console.log(`${id} sticks out:`, JSON.stringify(b)); b.x = Math.max(0, b.x); b.y = Math.max(0, b.y); b.width = Math.min(b.width, width - b.x); b.height = Math.min(b.height, height - b.y);
  await page.screenshot({ path: join(out, `${id}.png`), clip: b, omitBackground: true }); at[id] = [b.x, b.y];
}
writeFileSync(join(out, 'at.json'), JSON.stringify(at)); await browser.close();
