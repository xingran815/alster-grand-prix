// Everything written on the screen during a race and on the results.
import { MONTHS, DRIVERS, FINDS } from './content.js';
import { ITEMS } from './race.js';
import { ICONS } from './icons.js';
import { chainOf } from './style.js';
import { marks, monthName, place, t } from './lang.js';
import { Lesson, pictures } from './lesson.js';

const $ = (id) => document.getElementById(id), css = (n) => '#' + n.toString(16).padStart(6, '0');
export const time = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
/** Short name of a stretch: its month, or both. */
export const short = (i) => (i ? monthName(i + 1) : `${monthName(0)}–${monthName(1)}`);
const el = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
const link = (src, text = t('Source')) => { const a = el('a', text); a.href = src; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
const again = (e, cls = 'hit') => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
const HELP = [
  ['Keyboard', [['Up or W', 'Gas. Hold it from "1" for a rocket start'], ['Down or S', 'Brake and reverse'], ['Left, Right or A, D', 'Steer'], ['Space or Shift', 'Hold in a curve to drift, let go for a boost. Press in the air for a trick, steer to choose which, press again for another'], ['E or Enter', 'Use the item. Hold Down to throw it backwards. Without an item: say Moin'], ['C', 'Look back'], ['P or Esc, M', 'Pause, sound']]],
  ['Phone', [['Left thumb', 'Slide to steer. The gas is always on'], ['Drift', 'Hold in a curve, let go for a boost. Tap in the air for a trick, steer to choose which, tap again for another'], ['Item', 'Tap to use it. Swipe down to throw it backwards. Without an item: say Moin'], ['Brake', 'Hold to slow down, for example to look around']]],
  ['Driving with style', [['The ring', 'Drifts, tricks, close passes, high fives, roofs and anything you knock over fill it. One after the other counts more'], ['Volle Fahrt', 'When the ring is full, the next drift, trick or pad sets it off'], ['Moin', 'Greet a rival close by and you both get a push'], ['Hidden finds', 'There are {n}. Some want speed, some want manners']]],
  ['On the road', [['Red boxes', 'Hold an item'], ['Coins', 'Up to ten make you faster'], ['Glowing pads', 'Give a boost'], ['Golden stars', 'One on each stretch of the year, on the road or high above a jump. Can you find all eleven?']]],
];

// What a newcomer has to know, while the race loads and at the start.
export const TIPS = (touch) => ((touch ? ['The kart drives by itself. Slide your left thumb to steer', 'Drive into a red box to get an item, then tap the Item button', 'Hold Drift in a curve, let go for a boost'] : ['Hold ↑ or W to accelerate, steer with ← →', 'Drive into a red box to get an item, then press E to use it', 'Hold Space in a curve to drift, let go for a boost']).map((s) => t(s)));
const START = { touch: [['Gas', 'goes by itself'], ['Left thumb', 'slide to steer'], ['Drift', 'hold in a curve, then let go'], ['Item', 'use what a red box gave you']], keys: [['↑', 'accelerate'], ['← →', 'steer'], ['Space', 'hold in a curve, then let go'], ['E', 'use what a red box gave you']] };

export class Hud {
  constructor() {
    this.year = $('year'); this.marks = []; this.last = {};
    if (matchMedia('(pointer: coarse)').matches) [HELP[0], HELP[1]] = [HELP[1], HELP[0]]; this.found = new Set(); this.known = new Set(); this.done = {}; this.lesson = new Lesson(this); this.spell();
  }
  learn(k) { this.known.add(k); this.learnt?.([...this.known]); }
  // The long texts, in the language of the player.
  spell() {
    this.last = {}; $('hands').className = $('hint').className = $('keys').className = ''; this.tip = null; this.lesson.hide(); const how = el('div', '', 'how'); how.append(...pictures()); $('help-body').replaceChildren(el('h3', t('How to drift')), how, el('p', t('In a curve, hold {key} and keep steering into the curve. Sparks fly from the wheels: blue, then orange, then violet. Let go, and the kart shoots forward. The later the colour, the longer the boost.', { key: t(matchMedia('(pointer: coarse)').matches ? 'Drift' : 'Space') })));
    for (const [h, list] of HELP) { const d = document.createElement('dl'); for (const [a, b] of list) d.append(el('dt', t(a)), el('dd', t(b, { n: FINDS.length }))); $('help-body').append(el('h3', t(h)), d); }
    $('facts-body').replaceChildren(); const [dot, , col] = marks(); for (const [i, m] of MONTHS.entries()) { const s = document.createElement('section'); s.append(el('h3', i ? monthName(i + 1, true) : `${monthName(0, true)}, ${monthName(1, true)}`)); for (const c of m.cards) { s.append(el('p', `${t(c.date)}${col}${t(c.title)}${dot}${t(c.text)}`)); if (c.src) s.append(link(c.src)); } if (m.src) s.append(link(m.src)); $('facts-body').append(s); }
  }
  // Writes to the page only when something changed.
  set(id, v, how = (e, x) => { e.textContent = x; }) { if (this.last[id] === v) return false; this.last[id] = v; how($(id), v); return true; }
  start(G) {
    this.last = {}; this.count = 9; $('hands').className = ''; for (const id of ['hint', 'say', 'keys']) $(id).className = ''; if (!this.veteran && G.race.state === 'grid') { $('keys').className = 'on'; $('keys').replaceChildren(...START[document.body.classList.contains('touch') ? 'touch' : 'keys'].map(([a, b]) => { const d = el('span'); d.append(el('b', t(a)), t(b)); return d; })); } this.tip = null; this.sayT = 0; this.next = null; this.quiet = 0; this.fresh = 0; this.seen = {}; this.reply = null; for (const e of [$('toast'), $('count')]) { e.classList.remove('hit'); e.textContent = ''; }
    this.marks.forEach((d) => d.remove()); this.dots = G.order.map((o, i) => { const d = el('s', '', i ? '' : 'me'); d.style.setProperty('--c', css(DRIVERS[o].body)); return d; }).slice(0, G.race.karts.length); this.marks = [...this.dots]; this.year.append(...this.dots);
    $('place').hidden = G.race.cruise; this.got = new Set(); this.lesson.start(G); this.pos = G.race.me.pos; this.len = G.race.finishS;
  }
  // Big words in the middle: one at a time, none in a big jump, small ones (w = 0) not soon after another. What waits is the most important, for a few seconds.
  toast(text, w = 1) { if (w || this.quiet <= -3) { if (!this.next || w >= this.next.w) this.next = { text, w, left: w > 1 ? 9 : 2.5 }; } }
  tell(dt, busy) {
    this.quiet -= dt; const n = this.next; if (!n) return; if (busy || this.quiet > 0) { if (!busy && (n.left -= dt) < 0) this.next = null; return; }
    const e = $('toast'); e.textContent = n.text; again(e); this.quiet = 1.5; this.next = null;
  }
  // The first time a player holds an item, one line says what it does. After that its name is enough.
  item(e, it) {
    e.className = ''; this.fresh = 0; if (!it) { e.textContent = ''; return; } if (this.known.has(it)) { e.textContent = t(ITEMS[it].name); return; }
    this.fresh = 4.5; e.replaceChildren(el('b', t(ITEMS[it].name)), el('span', t(ITEMS[it].hint)), el('i', t(document.body.classList.contains('touch') ? 'Tap the red button to use it' : 'Press E to use it'))); e.className = 'new';
  }
  event(e) {
    if (e.id !== 0) return; this.lesson.event(e); if (e.type === 'box') this.done.box = (this.done.box || 0) + 1;
    if (e.type === 'memory') { this.got.add(e.month); this.toast(t('Golden star {n} of {m}', { n: this.got.size, m: MONTHS.length }), 2); const d = el('b'); d.style.left = this.along(e.s); this.year.append(d); this.marks.push(d); }
    else if (e.type === 'highfive') { this.set('hands', e.n, (d, n) => { d.children[1].textContent = n; }); again($('hands')); $('hands').classList.add('on'); }
    else if (e.type === 'land' && (e.big || e.n > 1)) this.toast((e.big ? `${t('{n} metres!', { n: this.flown })} ` : '') + (e.n > 1 ? t(e.n > 2 ? 'Triple trick' : 'Double trick') : ''), e.big ? 3 : 0);
    else if (e.type === 'fahrt') { this.done.full = 9; this.toast('Volle Fahrt!', 2); }
    else if (e.type === 'row') this.toast(t('All three roofs!'));
    else if (e.type === 'egg') { const f = FINDS.find((q) => q.id === e.name), fresh = !this.found.has(e.name); this.found.add(e.name); if (f) this.toast(fresh ? t('Found: {name}', { name: t(f.name) }) : t(f.name), fresh ? 3 : 0); }
    else if (e.type === 'moin') { this.done.moin = 9; this.say(0, 'Moin!'); if (e.to === 'kart') this.reply = [0.45, e.who]; }
    else if (e.type === 'gesabbel') this.say(0, 'Moin!', 'Gesabbel!');
    else if (e.type === 'moinAll') this.toast(e.n ? 'Moin!' : 'Moin moin!', 0);
    else if (e.type === 'trick') this.done.trick = (this.done.trick || 0) + 1;
    else if (e.type === 'use') this.done.item = (this.done.item || 0) + 1;
    else if (e.type === 'boost' && e.why === 'start') this.toast(t('Rocket start'));
    else if (e.type === 'gullNear') this.toast(t('Seagull!'), 0);
    else if (e.type === 'finish') this.toast(t('Finish!'), 4);
  }
  // A word from a driver, over the kart. then: what somebody by the road thinks of it.
  say(who, text, then) { this.who = who; this.sayT = 1.1; $('say').textContent = text; $('say').className = 'on'; if (then) this.reply = [0.5, 0, then]; }
  words(G, dt) {
    if (this.reply && (this.reply[0] -= dt) <= 0) { const [, who, text] = this.reply; this.reply = null; this.say(who, text || (G.race.karts[who].mors ? 'Mors, Mors!' : 'Moin!')); }
    if (this.sayT <= 0) return; this.sayT -= dt; const p = G.screenOf(this.who); if (this.sayT <= 0 || !p) { this.sayT = 0; $('say').className = ''; return; } $('say').style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px)`;
  }
  // Short hints exactly when they are of use, gone as soon as the player has done it twice. Not for those who have a best time.
  hints(G, dt) {
    const R = G.race, k = R.me, D = this.done, touch = document.body.classList.contains('touch'), key = (a, b) => (touch ? b : a);
    const want = R.state !== 'race' || k.spin > 0 || this.fresh > 0 || this.quiet > 0 || this.lesson.step || k.big && k.air ? '' : k.v < 1 && R.clock > 0.8 && !touch ? 'go' : k.air && k.trickOk && k.airT > 0.1 && !k.tricks && !k.trick && !(D.trick > 1) && !R.level.help ? 'trick' : k.full && !(D.full > 1) ? 'full' : !D.box && !k.air && R.ents.some((e) => e.type === 'box' && e.s > k.s + 15 && e.s < k.s + 95) ? 'box' : !k.item && k.roll <= 0 && !(D.moin > 0) && D.item && R.karts.some((q) => q !== k && Math.abs(q.s - k.s - 3) < 9) ? 'moin' : '';
    if (this.tip && !(this.fresh > 0) && (this.tip.t += dt) < (want === this.tip.k ? 3.6 : 0.9)) return; if (this.tip) { $('hint').className = ''; (this.seen ||= {})[this.tip.k] = R.t; this.tip = null; }
    if (!want || this.veteran || R.t - (this.seen?.[want] ?? -99) < 9 || R.cruise && want === 'full') return; const [a, b] = { go: ['', 'Hold ↑ or W to accelerate, ← → to steer'], box: ['Red box ahead:', 'drive into it to get an item'], trick: [key('Space', 'Drift'), 'in the air: trick'], full: ['Ring full:', 'drift, jump or hit a pad'], moin: [key('E', 'Item'), 'to say Moin'] }[want];
    $('hint').replaceChildren(el('b', a && t(a)), a && ' ', t(b)); $('hint').className = 'on'; this.tip = { k: want, t: 0 };
  }
  along(s) { return `${Math.min(1, s / this.len) * 100}%`; }
  frame(G, countSound, dt) {
    const R = G.race, me = R.me; this.words(G, dt); this.tell(dt, me.big && me.air || this.lesson.step); this.lesson.frame(G, dt, this.fresh <= 0 && this.quiet <= 0 && !this.tip); this.hints(G, dt); this.fresh -= dt;
    this.set('ring', Math.round(me.swing), (e, v) => { e.style.setProperty('--p', v); }); const mul = chainOf(me.chain), st = me.fahrt > 0 ? 'fahrt' : me.full ? 'full' : ''; if (this.st !== st) { this.st = st; $('ring').className = st; } if (this.mul !== mul) { this.mul = mul; $('ring').lastElementChild.textContent = mul > 1 ? `×${mul}` : ''; if (mul > 1) again($('ring')); }
    if (this.set('place', me.pos, (e, v) => { [e.children[0].textContent, e.children[1].textContent] = place(v); }) && me.pos < this.pos) again($('place'), 'up'); this.pos = me.pos;
    R.karts.forEach((k, i) => { this.dots[i].style.left = this.along(k.s); }); this.year.firstChild.style.width = this.along(me.s);
    this.set('clock', time(me.time), (e, v) => { e.children[0].textContent = v; }); this.set('coins', me.coins); this.set('stars', this.got.size); this.set('speed', Math.round(Math.abs(me.v) * 3.6), (e, v) => { e.children[0].textContent = v; });
    if (this.last.hands && R.t - me.handT > 2) this.set('hands', 0, (d) => d.classList.remove('on'));
    if (me.big && me.air) this.flown = Math.floor(G.flown);
    const rolling = me.roll > 0, it = rolling ? Object.keys(ITEMS)[Math.floor(R.t * 11) % 10] : me.item;
    this.set('icon', it || '', (e, v) => { e.innerHTML = v ? ICONS[v] : ''; }); this.set('btn-item', it && !rolling ? it : '', (e, v) => { e.innerHTML = v ? ICONS[v] : ''; e.append(t(v ? 'Use' : 'Item')); e.classList.toggle('ready', !!v); }); this.set('item', rolling ? 'roll' : it ? 'full' : '', (e, v) => { e.className = v; }); this.set('uses', me.uses > 1 && it ? `×${me.uses}` : ''); this.set('item-name', it && !rolling && !this.lesson.step ? it : '', (e, v) => this.item(e, v)); if (it && this.fresh <= 0 && $('item-name').className) { $('item-name').className = ''; $('item-name').textContent = t(ITEMS[it].name); this.learn(it); }
    const c = R.state === 'grid' ? Math.ceil(-R.clock) : 0; if (c < this.count && c < 4) { this.count = c; const e = $('count'); if (c || R.clock < 1) { e.textContent = c || t('Go!'); again(e); if (c) countSound(); } }
  }
  results(G, best) {
    const R = G.race, me = R.me, i = me.finishPos; $('res-head').textContent = R.cruise ? t('That was 2026') : i === 1 ? t('You won the year') : t('You finished {place}', { place: place(i).join('') }); $('res-sub').textContent = `${time(me.time)}${best ? t(', your best time on this level') : ''}${marks()[0]}${t('{c} coins, {n} of {m} stars.', { c: me.coins, n: this.got.size, m: MONTHS.length })}`;
    $('res-stars').replaceChildren(...MONTHS.map((_, k) => el('span', `${short(k)} ${this.got.has(k) ? '★' : '☆'}`, this.got.has(k) ? 'got' : ''))); this.table(G);
  }
  style(G, photo) {
    const k = G.race.me, p = k.points, i = [0, 220, 450, 750, 1100].findLastIndex((q) => p >= q); $('res-rank').textContent = ['Quiddje', 'Moin-Sager', 'Nordlicht', 'Käpt’n', 'Hamburger Original'][i]; const bits = [t('{n} style points', { n: Math.round(p) }), k.bestChain > 3 && t('{n} moves in a row', { n: k.bestChain }), k.fahrten && `${k.fahrten} × Volle Fahrt`, G.race.met.size && `${G.race.met.size} × Moin`].filter(Boolean); $('res-moves').textContent = `${i ? '' : `${t('Newcomer.')} `}${bits.join(marks()[1])}${marks()[0].trim()}`;
    $('shot').hidden = !photo; if (photo) { $('shot').firstElementChild.getContext('2d').drawImage(photo.canvas, 0, 0); $('shot').lastElementChild.textContent = t(photo.text); }
  }
  finds() {
    const n = this.found.size; $('finds-sum').textContent = t(n === FINDS.length ? 'All of them. You know this city better than most.' : n ? '{n} of {m} found. The rest is still out there.' : '{m} things are hidden along the way. Here is where to start.', { n, m: FINDS.length });
    $('finds-body').replaceChildren(...FINDS.map((f) => { const got = this.found.has(f.id), d = el('div', '', got ? 'got' : ''); d.append(el('b', got ? t(f.name) : '?'), t(got ? f.text : f.hint)); if (got && f.src) d.append(' ', link(f.src)); return d; }));
  }
  table(G) { $('res-list').replaceChildren(...(G.race.cruise ? [] : G.race.order.map((k, n) => { const li = el('li', '', k.human ? 'me' : ''); li.append(el('b', n + 1), el('span', k.human ? t('{name} (you)', { name: DRIVERS[G.order[k.id]].name }) : DRIVERS[G.order[k.id]].name), el('span', k.done ? time(k.time) : t('driving'))); return li; }))); }
}
