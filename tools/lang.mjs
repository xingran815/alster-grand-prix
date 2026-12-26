// Which texts a translation lacks, or has too many of. node tools/lang.mjs [city] checks the shared texts and those of every city, or of one;
// with --list it prints the English texts as JSON.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const root = path.join(import.meta.dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8'), all = new Set();
const { CITIES, SOON, travel } = await import(pathToFileURL(path.join(root, 'src/cities.js'))), only = process.argv.slice(2).find((a) => !a.startsWith('--'));
const { ITEMS, LEVELS } = await import(pathToFileURL(path.join(root, 'src/race.js')));
// the page: texts and labels, without the performance check
const page = read('index.html').replace(/<script.*?<\/script>|<title>.*?<\/title>|<button[^>]*(?:class="debug"|id="check[^"]*")[^>]*>.*?<\/button>|<fieldset id="month".*?<\/fieldset>|<div id="check".*?(?=<div id="lost")/gs, '');
for (const [, s] of page.matchAll(/>([^<>]+)</g)) if (/[a-z]{2}/i.test(s) && !/^\s*(km\/h|st|English|Hamburg 2026)\s*$/.test(s)) all.add(s.trim()); for (const [, s] of page.matchAll(/aria-label="([^"]+)"/g)) all.add(s);
// what stands in t('…'), and the tables of the display
const hud = read('src/hud.js'), str = /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"/g, take = (code) => { for (const m of code.matchAll(str)) { const s = (m[1] ?? m[2]).replace(/\\(.)/g, '$1'); if (/[a-zA-Z]{2}/.test(s)) all.add(s); } };
for (const f of ['hud', 'main', 'lesson']) { const code = read(`src/${f}.js`); for (const m of code.matchAll(/\bt\(([^()]*?(?:\([^()]*\)[^()]*?)*)\)/g)) for (const s of m[1].replace(/\{[^{}]*\}\)?$/, '').matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (/[A-Z ]/.test(s[1]) || s[1] === 'driving') all.add(s[1].replace(/\\(.)/g, '$1')); }
take(hud.slice(hud.indexOf('const HELP'), hud.indexOf('// What a newcomer'))); for (const l of hud.split('\n').filter((l) => /^export const TIPS|^const START/.test(l))) take(l.replace(/\b(touch|keys):/g, '')); take(hud.match(/const \[a, b\] = \{ go.*?\}\[want\]/)[0]); all.add(hud.match(/t\('(In a curve, hold [^']+)'/)[1]); take(read('src/lesson.js').match(/const STEPS = .*/)[0]);
for (const m of read('src/main.js').match(/const MOMENT = .*/)[0].matchAll(/, '([^']+)'\]/g)) all.add(m[1]); for (const n of Object.values({ ...CITIES, ...SOON })) if (n !== 'Sample') all.add(n);
for (const i of [...Object.values(ITEMS), ...Object.values(LEVELS)]) { all.add(i.name); if (i.hint) all.add(i.hint); }
all.delete('{hello}');
// what one city says: its events, its finds, the captions of its photos
const own = async (id) => { const C = await travel(id), l = new Set(); for (const m of C.MONTHS) for (const c of m.cards) for (const s of [c.date, c.title, c.text]) l.add(s); for (const f of C.FINDS) for (const s of [f.name, f.hint, f.text]) l.add(s); for (const m of Object.values(C.MOMENTS)) l.add(m[2]); return [...l].filter((s) => !all.has(s)); };
const lists = [...(only ? [] : [['shared', 'src/lang', [...all]]])]; for (const id of only ? [only] : Object.keys(CITIES)) lists.push([id, `src/cities/${id}/lang`, await own(id)]);
if (process.argv.includes('--list')) { console.log(JSON.stringify(lists.flatMap((l) => l[2]), null, 1)); process.exit(); }
let bad = 0; for (const [name, dir, texts] of lists) for (const f of fs.readdirSync(path.join(root, 'src/lang'))) {
  const file = path.join(root, dir, f); if (!fs.existsSync(file)) { bad++; console.log(name, f, 'is missing'); continue; }
  const d = (await import(pathToFileURL(file))).default, text = d.text ?? d, say = (what, l) => { if (l.length) { bad++; console.log(name, f, what, l); } }, holes = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  say('misses', texts.filter((s) => !text[s])); say('does not need', Object.keys(text).filter((s) => !texts.includes(s))); say('has other blanks', Object.keys(text).filter((s) => holes(s) !== holes(text[s]))); if (d.place && d.place(1).length !== 2) say('place', ['wrong']);
}
console.log(`${lists.map((l) => `${l[2].length} ${l[0]}`).join(', ')} texts, ${bad ? 'to mend' : 'all there'}`); process.exit(bad ? 1 : 0);
