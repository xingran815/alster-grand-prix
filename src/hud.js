// Everything written on the screen during a race and on the results.
import { MONTHS, DRIVERS } from './content.js';
import { ITEMS } from './race.js';
import { ICONS } from './icons.js';

const $ = (id) => document.getElementById(id), css = (n) => '#' + n.toString(16).padStart(6, '0');
export const time = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const TH = ['', 'st', 'nd', 'rd'], el = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
const again = (e, cls = 'hit') => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
const HELP = [
  ['Keyboard', [['Up or W', 'Gas. Hold it from "1" for a rocket start'], ['Down or S', 'Brake and reverse'], ['Left, Right or A, D', 'Steer'], ['Space or Shift', 'Hold in a bend to drift, let go for a boost. Press in the air for a trick'], ['E, Enter or Ctrl', 'Use the item. Hold Down to throw it backwards'], ['C', 'Look back'], ['P or Esc, M', 'Pause, sound']]],
  ['Phone', [['Left thumb', 'Slide to steer. The gas is always on'], ['Drift', 'Hold in a bend, let go for a boost. Tap in the air for a trick'], ['Item', 'Tap to use it. Swipe down to throw it backwards']]],
  ['On the road', [['Red boxes', 'Hold an item'], ['Coins', 'Up to ten make you faster'], ['Glowing pads', 'Give a boost'], ['Golden stars', 'One hangs over a jump in each month. Can you get all twelve?']]],
];

export class Hud {
  constructor() {
    this.year = $('year'); this.cells = MONTHS.map((m) => { const i = el('i', m.name.slice(0, 1)); this.year.append(i); return i; }); this.dots = []; this.last = {};
    for (const [h, list] of HELP) { const d = document.createElement('dl'); for (const [a, b] of list) d.append(el('dt', a), el('dd', b)); $('help-body').append(el('h3', h), d); }
    for (const m of MONTHS) { const s = document.createElement('section'), a = el('a', 'Source'); a.href = m.src; a.target = '_blank'; a.rel = 'noopener noreferrer'; s.append(el('h3', m.name)); for (const c of m.cards) s.append(el('p', `${c.date}: ${c.title}. ${c.text}`)); s.append(a); $('facts-body').append(s); }
  }
  // Writes to the page only when something changed.
  set(id, v, how = (e, x) => { e.textContent = x; }) { if (this.last[id] === v) return false; this.last[id] = v; how($(id), v); return true; }
  start(G) {
    this.last = {}; this.count = 9; this.cardT = 0; $('card').classList.remove('on'); for (const e of [$('toast'), $('count')]) e.classList.remove('hit');
    this.dots.forEach((d) => d.remove()); this.dots = G.order.map((o, i) => { const d = el('s', '', i ? '' : 'me'); d.style.setProperty('--c', css(DRIVERS[o].body)); return d; }).slice(0, G.race.karts.length); this.year.append(...this.dots);
    $('place').hidden = G.race.cruise; this.got = new Set(); this.pos = G.race.me.pos; this.cells.forEach((c) => { c.className = ''; });
  }
  toast(t) { const e = $('toast'); e.textContent = t; again(e); }
  card({ i, k }) { const c = MONTHS[i].cards[k], e = $('card'); e.querySelector('time').textContent = c.date; e.querySelector('h2').textContent = c.title; e.querySelector('p').textContent = c.text; e.classList.add('on'); this.cardT = 6.5; }
  event(e) {
    if (e.id !== 0) return;
    if (e.type === 'memory') { this.got.add(e.month); this.toast(`Star of ${MONTHS[e.month].name}`); this.last.year = null; }
    else if (e.type === 'land' && e.air > 1.6) this.toast(`${e.air.toFixed(1)} s in the air`);
    else if (e.type === 'boost' && e.why === 'start') this.toast('Rocket start');
    else if (e.type === 'gullNear') this.toast('Seagull!');
    else if (e.type === 'finish') this.toast('Finish!');
  }
  frame(G, dt, countSound) {
    const R = G.race, me = R.me, n = G.sec, T = G.T;
    if (this.set('place', me.pos, (e, v) => { e.children[0].textContent = v; e.children[1].textContent = TH[v] || 'th'; }) && me.pos < this.pos) again($('place'), 'up'); this.pos = me.pos;
    this.set('year', n * 100 + this.got.size, () => this.cells.forEach((c, i) => { c.className = (i < n ? 'past' : i === n ? 'now' : '') + (this.got.has(i) ? ' star' : ''); }));
    R.karts.forEach((k, i) => { const m = T.sectionAt(Math.min(k.s, T.len - 1)), a = T.sections[m].s0, b = T.sections[m + 1]?.s0 ?? T.len; this.dots[i].style.left = `${((m + Math.min(1, (k.s - a) / (b - a))) / 12) * 100}%`; });
    this.set('clock', time(me.time), (e, v) => { e.children[0].textContent = v; }); this.set('coins', me.coins); this.set('stars', this.got.size); this.set('speed', Math.round(Math.abs(me.v) * 3.6), (e, v) => { e.children[0].textContent = v; });
    const rolling = me.roll > 0, it = rolling ? Object.keys(ITEMS)[Math.floor(R.t * 11) % 10] : me.item;
    this.set('icon', it || '', (e, v) => { e.innerHTML = v ? ICONS[v] : ''; }); this.set('item', rolling ? 'roll' : it ? 'full' : '', (e, v) => { e.className = v; }); this.set('uses', me.uses > 1 && it ? `×${me.uses}` : ''); this.set('item-name', it && !rolling ? `${ITEMS[it].name}: ${ITEMS[it].hint.toLowerCase()}` : '');
    const c = R.state === 'grid' ? Math.ceil(-R.clock) : 0; if (c < this.count && c < 4) { this.count = c; const e = $('count'); if (c || R.clock < 1) { e.textContent = c || 'Go!'; again(e); if (c) countSound(); } }
    if (this.cardT > 0 && (this.cardT -= dt) <= 0) $('card').classList.remove('on');
  }
  results(G, best) {
    const R = G.race, me = R.me, i = me.finishPos; $('res-head').textContent = R.cruise ? 'The year is over' : i === 1 ? 'You won the year' : `You finished ${i}${TH[i] || 'th'}`; $('res-sub').textContent = `${time(me.time)}${best ? ', your best time on this level' : ''}. ${me.coins} coins, ${this.got.size} of 12 stars.`;
    $('res-stars').replaceChildren(...MONTHS.map((m, k) => el('span', (this.got.has(k) ? '★ ' : '☆ ') + m.name.slice(0, 3), this.got.has(k) ? 'got' : ''))); this.table(G);
  }
  table(G) { $('res-list').replaceChildren(...(G.race.cruise ? [] : G.race.order.map((k, n) => { const li = el('li', '', k.human ? 'me' : ''); li.append(el('b', n + 1), el('span', k.human ? `${DRIVERS[G.order[k.id]].name} (you)` : DRIVERS[G.order[k.id]].name), el('span', k.done ? time(k.time) : 'driving')); return li; }))); }
}
