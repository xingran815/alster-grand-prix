// Everything written on the screen during a race and on the results.
import { MONTHS, DRIVERS, FINDS } from './content.js';
import { ITEMS } from './race.js';
import { ICONS } from './icons.js';
import { chainOf } from './style.js';

const $ = (id) => document.getElementById(id), css = (n) => '#' + n.toString(16).padStart(6, '0');
export const time = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
const TH = ['', 'st', 'nd', 'rd'], el = (tag, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; e.className = cls; return e; };
const link = (src, text = 'Source') => { const a = el('a', text); a.href = src; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
const again = (e, cls = 'hit') => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
const HELP = [
  ['Keyboard', [['Up or W', 'Gas. Hold it from "1" for a rocket start'], ['Down or S', 'Brake and reverse'], ['Left, Right or A, D', 'Steer'], ['Space or Shift', 'Hold in a curve to drift, let go for a boost. Press in the air for a trick, steer to choose which, press again for another'], ['E or Enter', 'Use the item. Hold Down to throw it backwards. Without an item: say Moin'], ['C', 'Look back'], ['P or Esc, M', 'Pause, sound']]],
  ['Phone', [['Left thumb', 'Slide to steer. The gas is always on'], ['Drift', 'Hold in a curve, let go for a boost. Tap in the air for a trick, steer to choose which, tap again for another'], ['Item', 'Tap to use it. Swipe down to throw it backwards. Without an item: say Moin'], ['Brake', 'Hold to slow down, for example to look around']]],
  ['Driving with style', [['The ring', 'Drifts, tricks, close passes, high fives, roofs and anything you knock over fill it. One after the other counts more'], ['Volle Fahrt', 'When the ring is full, the next drift, trick or pad sets it off'], ['Moin', 'Greet a rival close by and you both get a push'], ['Hidden finds', `There are ${FINDS.length}. Some want speed, some want manners`]]],
  ['On the road', [['Red boxes', 'Hold an item'], ['Coins', 'Up to ten make you faster'], ['Glowing pads', 'Give a boost'], ['Golden stars', 'One on each stretch of the year, on the road or high above a jump. Can you find all eleven?']]],
];

// What a newcomer has to know, while the race loads and at the start.
export const TIPS = (touch) => (touch ? ['The kart drives by itself. Slide your left thumb to steer', 'Drive into a red box to get an item, then tap the Item button', 'Hold Drift in a curve, let go for a boost'] : ['Hold ↑ or W to accelerate, steer with ← →', 'Drive into a red box to get an item, then press E to use it', 'Hold Space in a curve to drift, let go for a boost']);
const START = { touch: [['Gas', 'goes by itself'], ['Left thumb', 'slide to steer'], ['Drift', 'hold in a curve'], ['Item', 'use what a red box gave you']], keys: [['↑', 'accelerate'], ['← →', 'steer'], ['Space', 'hold in a curve to drift'], ['E', 'use what a red box gave you']] };

export class Hud {
  constructor() {
    this.year = $('year'); this.marks = []; this.last = {};
    if (matchMedia('(pointer: coarse)').matches) [HELP[0], HELP[1]] = [HELP[1], HELP[0]]; for (const [h, list] of HELP) { const d = document.createElement('dl'); for (const [a, b] of list) d.append(el('dt', a), el('dd', b)); $('help-body').append(el('h3', h), d); }
    this.found = new Set(); this.known = new Set(); this.done = {}; for (const m of MONTHS) { const s = document.createElement('section'); s.append(el('h3', m.name)); for (const c of m.cards) { s.append(el('p', `${c.date}: ${c.title}. ${c.text}`)); if (c.src) s.append(link(c.src)); } if (m.src) s.append(link(m.src)); $('facts-body').append(s); }
  }
  // Writes to the page only when something changed.
  set(id, v, how = (e, x) => { e.textContent = x; }) { if (this.last[id] === v) return false; this.last[id] = v; how($(id), v); return true; }
  start(G) {
    this.last = {}; this.count = 9; $('hands').className = ''; for (const id of ['hint', 'say', 'keys']) $(id).className = ''; if (!this.veteran && G.race.state === 'grid') { $('keys').className = 'on'; $('keys').replaceChildren(...START[document.body.classList.contains('touch') ? 'touch' : 'keys'].map(([a, b]) => { const d = el('span'); d.append(el('b', a), b); return d; })); } this.tip = null; this.sayT = 0; this.next = null; this.quiet = 0; this.fresh = 0; this.seen = {}; this.reply = null; for (const e of [$('toast'), $('count')]) { e.classList.remove('hit'); e.textContent = ''; }
    this.marks.forEach((d) => d.remove()); this.dots = G.order.map((o, i) => { const d = el('s', '', i ? '' : 'me'); d.style.setProperty('--c', css(DRIVERS[o].body)); return d; }).slice(0, G.race.karts.length); this.marks = [...this.dots]; this.year.append(...this.dots);
    $('place').hidden = G.race.cruise; this.got = new Set(); this.pos = G.race.me.pos; this.len = G.race.finishS;
  }
  // Big words in the middle: one at a time, none in a big jump, small ones (w = 0) not soon after another. What waits is the most important, for a few seconds.
  toast(t, w = 1) { if (w || this.quiet <= -3) { if (!this.next || w >= this.next.w) this.next = { t, w, left: w > 1 ? 9 : 2.5 }; } }
  tell(dt, busy) {
    this.quiet -= dt; const n = this.next; if (!n) return; if (busy || this.quiet > 0) { if (!busy && (n.left -= dt) < 0) this.next = null; return; }
    const e = $('toast'); e.textContent = n.t; again(e); this.quiet = 1.5; this.next = null;
  }
  // The first time a player holds an item, one line says what it does. After that its name is enough.
  item(e, it) {
    e.className = ''; this.fresh = 0; if (!it) { e.textContent = ''; return; } if (this.known.has(it)) { e.textContent = ITEMS[it].name; return; }
    this.known.add(it); this.learnt?.([...this.known]); this.fresh = 4.5; e.replaceChildren(el('b', ITEMS[it].name), el('span', ITEMS[it].hint), el('i', document.body.classList.contains('touch') ? 'Tap the red button to use it' : 'Press E to use it')); e.className = 'new';
  }
  event(e) {
    if (e.id !== 0) return; if (e.type === 'box') this.done.box = (this.done.box || 0) + 1;
    if (e.type === 'memory') { this.got.add(e.month); this.toast(`Golden star ${this.got.size} of ${MONTHS.length}`, 2); const t = el('b'); t.style.left = this.along(e.s); this.year.append(t); this.marks.push(t); }
    else if (e.type === 'highfive') { this.set('hands', e.n, (d, n) => { d.children[1].textContent = n; }); again($('hands')); $('hands').classList.add('on'); }
    else if (e.type === 'land' && e.n > 1) this.toast(`${['', '', 'Double', 'Triple'][Math.min(e.n, 3)]} trick`, e.big ? 1 : 0);
    else if (e.type === 'land' && e.big) this.toast(`${this.flown} metres!`);
    else if (e.type === 'fahrt') { this.done.full = 9; this.toast('Volle Fahrt!', 2); }
    else if (e.type === 'row') this.toast('All three roofs!');
    else if (e.type === 'egg') { const f = FINDS.find((q) => q.id === e.name), fresh = !this.found.has(e.name); this.found.add(e.name); if (f) this.toast(fresh ? `Found: ${f.name}` : f.name, fresh ? 3 : 0); }
    else if (e.type === 'moin') { this.done.moin = 9; this.say(0, 'Moin!'); if (e.to === 'kart') this.reply = [0.45, e.who]; }
    else if (e.type === 'gesabbel') this.say(0, 'Moin!', 'Gesabbel!');
    else if (e.type === 'moinAll') this.toast(e.n ? 'Moin!' : 'Moin moin!', 0);
    else if (e.type === 'trick') this.done.trick = (this.done.trick || 0) + 1;
    else if (e.type === 'driftLevel') this.done.drift = (this.done.drift || 0) + 1;
    else if (e.type === 'use') this.done.item = (this.done.item || 0) + 1;
    else if (e.type === 'boost' && e.why === 'start') this.toast('Rocket start');
    else if (e.type === 'gullNear') this.toast('Seagull!', 0);
    else if (e.type === 'finish') this.toast('Finish!', 4);
  }
  // A word from a driver, over the kart. then: what somebody by the road thinks of it.
  say(who, text, then) { this.who = who; this.sayT = 1.1; $('say').textContent = text; $('say').className = 'on'; if (then) this.reply = [0.5, 0, then]; }
  words(G, dt) {
    if (this.reply && (this.reply[0] -= dt) <= 0) { const [, who, t] = this.reply; this.reply = null; this.say(who, t || (G.race.karts[who].mors ? 'Mors, Mors!' : 'Moin!')); }
    if (this.sayT <= 0) return; this.sayT -= dt; const p = G.screenOf(this.who); if (this.sayT <= 0 || !p) { this.sayT = 0; $('say').className = ''; return; } $('say').style.transform = `translate(${Math.round(p[0])}px, ${Math.round(p[1])}px)`;
  }
  // Short hints exactly when they are of use, gone as soon as the player has done it twice. Not for those who have a best time.
  hints(G, dt) {
    const R = G.race, k = R.me, T = R.track, D = this.done, touch = document.body.classList.contains('touch'), key = (a, b) => (touch ? b : a), at = Math.floor(k.s + 12), bend = Math.abs(T.k[Math.min(at, T.len - 1)]) > 0.009;
    const want = R.state !== 'race' || k.spin > 0 || this.fresh > 0 || this.quiet > 0 || k.big && k.air ? '' : k.v < 1 && R.clock > 0.8 && !touch ? 'go' : k.air && k.trickOk && k.airT > 0.1 && !k.tricks && !k.trick && !(D.trick > 1) && !R.level.help ? 'trick' : k.full && !(D.full > 1) ? 'full' : !D.box && !k.air && R.ents.some((e) => e.type === 'box' && e.s > k.s + 15 && e.s < k.s + 95) ? 'box' : bend && !k.air && k.v > 20 && !(D.drift > 1) && !R.level.help ? 'drift' : !k.item && k.roll <= 0 && !(D.moin > 0) && D.item && R.karts.some((q) => q !== k && Math.abs(q.s - k.s - 3) < 9) ? 'moin' : '';
    if (this.tip && !(this.fresh > 0) && (this.tip.t += dt) < (want === this.tip.k ? 3.6 : 0.9)) return; if (this.tip) { $('hint').className = ''; (this.seen ||= {})[this.tip.k] = R.t; this.tip = null; }
    if (!want || this.veteran || R.t - (this.seen?.[want] ?? -99) < 9 || R.cruise && want === 'full') return; const [a, b] = { go: ['Hold ↑ or W', ' to accelerate, ← → to steer'], box: ['Red box ahead:', ' drive into it to get an item'], trick: [key('Space', 'Drift'), ' in the air: trick'], full: ['Ring full:', ' drift, jump or hit a pad'], drift: ['Hold ' + key('Space', 'Drift'), ' in the curve, then let go'], moin: [key('E', 'Item'), ' to say Moin'] }[want];
    $('hint').replaceChildren(el('b', a), b); $('hint').className = 'on'; this.tip = { k: want, t: 0 };
  }
  along(s) { return `${Math.min(1, s / this.len) * 100}%`; }
  frame(G, countSound, dt) {
    const R = G.race, me = R.me; this.words(G, dt); this.tell(dt, me.big && me.air); this.hints(G, dt); this.fresh -= dt;
    this.set('ring', Math.round(me.swing), (e, v) => { e.style.setProperty('--p', v); }); const mul = chainOf(me.chain), st = me.fahrt > 0 ? 'fahrt' : me.full ? 'full' : ''; if (this.st !== st) { this.st = st; $('ring').className = st; } if (this.mul !== mul) { this.mul = mul; $('ring').lastElementChild.textContent = mul > 1 ? `×${mul}` : ''; if (mul > 1) again($('ring')); }
    if (this.set('place', me.pos, (e, v) => { e.children[0].textContent = v; e.children[1].textContent = TH[v] || 'th'; }) && me.pos < this.pos) again($('place'), 'up'); this.pos = me.pos;
    R.karts.forEach((k, i) => { this.dots[i].style.left = this.along(k.s); }); this.year.firstChild.style.width = this.along(me.s);
    this.set('clock', time(me.time), (e, v) => { e.children[0].textContent = v; }); this.set('coins', me.coins); this.set('stars', this.got.size); this.set('speed', Math.round(Math.abs(me.v) * 3.6), (e, v) => { e.children[0].textContent = v; });
    if (this.last.hands && R.t - me.handT > 2) this.set('hands', 0, (d) => d.classList.remove('on'));
    if (me.big && me.air) this.flown = Math.floor(G.flown);
    const rolling = me.roll > 0, it = rolling ? Object.keys(ITEMS)[Math.floor(R.t * 11) % 10] : me.item;
    this.set('icon', it || '', (e, v) => { e.innerHTML = v ? ICONS[v] : ''; }); this.set('btn-item', it && !rolling ? it : '', (e, v) => { e.innerHTML = v ? `${ICONS[v]}Use` : 'Item'; e.classList.toggle('ready', !!v); }); this.set('item', rolling ? 'roll' : it ? 'full' : '', (e, v) => { e.className = v; }); this.set('uses', me.uses > 1 && it ? `×${me.uses}` : ''); this.set('item-name', it && !rolling ? it : '', (e, v) => this.item(e, v)); if (this.fresh <= 0 && $('item-name').className) { $('item-name').className = ''; $('item-name').textContent = ITEMS[it].name; }
    const c = R.state === 'grid' ? Math.ceil(-R.clock) : 0; if (c < this.count && c < 4) { this.count = c; const e = $('count'); if (c || R.clock < 1) { e.textContent = c || 'Go!'; again(e); if (c) countSound(); } }
  }
  results(G, best) {
    const R = G.race, me = R.me, i = me.finishPos; $('res-head').textContent = R.cruise ? 'That was 2026' : i === 1 ? 'You won the year' : `You finished ${i}${TH[i] || 'th'}`; $('res-sub').textContent = `${time(me.time)}${best ? ', your best time on this level' : ''}. ${me.coins} coins, ${this.got.size} of ${MONTHS.length} stars.`;
    $('res-stars').replaceChildren(...MONTHS.map((m, k) => el('span', `${m.short || m.name.slice(0, 3)} ${this.got.has(k) ? '★' : '☆'}`, this.got.has(k) ? 'got' : ''))); this.table(G);
  }
  style(G, photo) {
    const k = G.race.me, p = k.points, i = [0, 220, 450, 750, 1100].findLastIndex((q) => p >= q); $('res-rank').textContent = ['Quiddje', 'Moin-Sager', 'Nordlicht', 'Käpt’n', 'Hamburger Original'][i]; const bits = [`${Math.round(p)} style points`, k.bestChain > 3 && `${k.bestChain} moves in a row`, k.fahrten && `${k.fahrten} × Volle Fahrt`, G.race.met.size && `${G.race.met.size} × Moin`].filter(Boolean); $('res-moves').textContent = `${i ? '' : 'Newcomer. '}${bits.join(', ')}.`;
    $('shot').hidden = !photo; if (photo) { $('shot').firstElementChild.getContext('2d').drawImage(photo.canvas, 0, 0); $('shot').lastElementChild.textContent = photo.text; }
  }
  finds() {
    const n = this.found.size; $('finds-sum').textContent = n === FINDS.length ? 'All of them. You know this city better than most.' : n ? `${n} of ${FINDS.length} found. The rest is still out there.` : `${FINDS.length} things are hidden along the way. Here is where to start.`;
    $('finds-body').replaceChildren(...FINDS.map((f) => { const got = this.found.has(f.id), d = el('div', '', got ? 'got' : ''); d.append(el('b', got ? f.name : '?'), got ? f.text : f.hint); if (got && f.src) d.append(link(f.src, ' Source')); return d; }));
  }
  table(G) { $('res-list').replaceChildren(...(G.race.cruise ? [] : G.race.order.map((k, n) => { const li = el('li', '', k.human ? 'me' : ''); li.append(el('b', n + 1), el('span', k.human ? `${DRIVERS[G.order[k.id]].name} (you)` : DRIVERS[G.order[k.id]].name), el('span', k.done ? time(k.time) : 'driving')); return li; }))); }
}
