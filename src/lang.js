// The language of the game. English texts are the keys: t('Settings') gives the word in the player's language, or the English one if it is missing.
// A new language needs one line in LANGS and one file in src/lang/; what only one city says stands in src/cities/<id>/lang/. tools/lang.mjs says what is missing in it.
import { C } from './cities.js';

export const LANGS = { en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français', pl: 'Polski', tr: 'Türkçe', ru: 'Русский', uk: 'Українська', zh: '简体中文' };
const EN = { place: (n) => [n, ['', 'st', 'nd', 'rd'][n] || 'th'], text: {} };
let now = EN, code = 'en', asked = 0; const nodes = [];

export const lang = () => code;
export const t = (s, v) => { const x = now.text[s] ?? s; return v ? x.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m) : x; };
/** Place n in a race, as the number and the small part behind it: 1 and "st". */
export const place = (n) => now.place(n);
/** What stands between two texts: a full stop, a comma, a colon. */
export const marks = () => now.marks || ['. ', ', ', ': '];
/** Name of a month, 0 to 11. */
export const monthName = (i, long) => { const s = new Intl.DateTimeFormat(code, { month: long ? 'long' : 'short', timeZone: 'UTC' }).formatToParts(new Date(Date.UTC(2026, i, 15))).map((p) => p.value).join('').replace(/\.$/, ''); return s.charAt(0).toLocaleUpperCase(code) + s.slice(1); };
/** The language to start with: the one chosen before, else the first one of the device that the game speaks. */
export function first(kept) { for (const l of [kept, ...(navigator.languages || [navigator.language])]) { const c = String(l || '').toLowerCase().split('-')[0]; if (Object.hasOwn(LANGS, c)) return c; } return 'en'; }
/** Remember every English text that stands in the page itself. */
export function collect(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode, s = n.data.trim(); if (/[a-z]{2}/i.test(s) && !n.parentElement.closest('script')) nodes.push([s, (x) => { n.data = n.data.replace(n.data.trim(), () => x); }]); }
  for (const e of root.querySelectorAll('[aria-label]')) nodes.push([e.getAttribute('aria-label'), (x) => e.setAttribute('aria-label', x)]);
}
/** Change to language c. Resolves to false if a later choice has overtaken it or it could not be loaded. */
export async function speak(c) {
  const mine = ++asked; let next = EN; if (c !== 'en') try { const [all, city] = await Promise.all([import(`./lang/${c}.js`), import(`./cities/${C.id}/lang/${c}.js`).catch(() => null)]); next = { ...all.default, text: { ...all.default.text, ...city?.default } }; } catch { return false; } if (mine !== asked) return false;
  now = next; code = c; document.documentElement.lang = c === 'zh' ? 'zh-CN' : c; for (const [s, put] of nodes) put(t(s)); return true;
}
