// Playing wrong on purpose, and noticing when the game ends up in a state it should never be in.

import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Looks at the race after every step. Works in the page and in Node, so it uses nothing from outside.
// Returns a function (race, held actions, events since the last call) that adds to `found`: { rule: { times, first: where and when } }.
export function watcher(found) {
  let R, was = [], t0 = 0, recent = [], still = 0;
  const F = { GAP: 1, STICK: 2 };
  return (race, held, events) => {
    const T = race.track, at = (k) => { const s = Math.min(Math.max(k.s || 0, 0), T.len - 1), m = T.sections[T.sectionAt(s)]; return `${m.id} ${Math.round(s - m.s0)} m`; };
    const bad = (rule, k, more = '') => {
      const f = found[rule] ||= { times: 0, first: null, places: [] };
      f.times++; if (f.places.length < 8 && !f.places.includes(at(k))) f.places.push(at(k));
      f.first ||= `${k.human ? 'player' : 'rival ' + k.id} at ${at(k)}, clock ${race.clock.toFixed(2)}, ${k.human ? `holding ${[...held].join('+') || 'nothing'}` : 'by itself'}${more && ', ' + more}`;
    };
    if (race !== R) { R = race; was = []; recent = []; still = 0; t0 = race.t; }
    const dt = race.t - t0; t0 = race.t;
    const saved = new Set(events.filter((e) => e.type === 'rescue').map((e) => e.id));
    for (const k of race.karts) {
      const p = was[k.id], n = [k.s, k.x, k.y, k.v, k.phi, k.h];
      if (!n.every(Number.isFinite)) { bad('a number is broken', k, n.join(' ')); continue; }
      const o = T.at(k.s);
      if (k.s < 0 || k.s > T.len + 5) bad('off the end of the course', k, `s ${k.s.toFixed(1)}`);
      if (Math.abs(k.x) > o.hw + 0.3) bad('through the wall', k, `${k.x.toFixed(1)} of ±${o.hw.toFixed(1)}`);
      if (!(o.fl & (F.GAP | F.STICK)) && k.y < o.p[1] + o.r[1] * k.x - 2) bad('under the road', k, `${(k.y - o.p[1]).toFixed(1)} m`);
      if (k.air && k.airT > 11) bad('in the air for more than 11 s', k);
      if (k.coins < 0 || k.coins > 10 || !Number.isInteger(k.coins)) bad('impossible number of coins', k, `${k.coins}`);
      if (k.item && !(k.uses > 0)) bad('an item without uses', k, k.item);
      if (p && !saved.has(k.id)) {
        if (Math.abs(k.s - p.s) > Math.max(2, 90 * dt)) bad('jumped along the road', k, `${p.s.toFixed(0)} to ${k.s.toFixed(0)}`);
        // the start, a shove from another kart, and help over a jump for a slow kart are meant to be there
        if (k.v - p.v > 12 && !events.some((e) => e.type === 'go' || (e.type === 'kartBump' && (e.id === k.id || e.other === k.id)) || (e.type === 'leap' && e.id === k.id && p.v > 0))) bad('shot forward', k, `${Math.round(p.v * 3.6)} to ${Math.round(k.v * 3.6)} km/h`);
        if (k.h - p.h > Math.max(1, 60 * dt) && !p.gap) bad('lifted in one step', k, `${p.h.toFixed(1)} to ${k.h.toFixed(1)} m`);
      }
      if (saved.has(k.id) && k.human) bad('rescued', k); // fine if the player was stuck, a fault if not
      was[k.id] = { s: k.s, v: k.v, h: k.h, gap: o.fl & F.GAP };
    }
    if (new Set(race.karts.map((k) => k.pos)).size !== race.karts.length) bad('two karts share a place', race.me, race.karts.map((k) => k.pos).join(' '));
    const me = race.me;
    still = race.state === 'race' && held.has('gas') && !held.has('brake') && Math.abs(me.v) < 1 && !me.spin && !me.ice ? still + dt : 0;
    if (still > 4) bad('gas for 4 s and not moving', me);
    for (const e of events) if (e.id >= 0 && !/^(hop|drift)/.test(e.type)) recent.push({ key: `${e.id} ${e.type}`, t: race.t, k: race.karts[e.id] });
    recent = recent.filter((e) => e.t > race.t - 1);
    if (events.length) { const n = {}; for (const e of recent) if (!e.key.endsWith(' swing') && (n[e.key] = (n[e.key] || 0) + 1) === 9) bad(`more than 8 '${e.key.split(' ')[1]}' in a second`, e.k); }
  };
}

const ALL = ['gas', 'brake', 'left', 'right', 'drift', 'item'];
// The odd things to do. `next(r)` gives what to hold now, or 'pilot' to drive properly; asked again every tick.
const WAYS = {
  properly: { for: [2, 7], next: () => 'pilot' },
  backwards: { for: [3, 12], start: (r) => (r() < 0.5 ? ['brake'] : ['brake', r() < 0.5 ? 'left' : 'right']) },
  'into the wall': { for: [1, 4], start: (r) => ['gas', r() < 0.5 ? 'left' : 'right'] },
  'standing still': { for: [1, 6], start: () => [] },
  'full brake': { for: [0.5, 2.5], start: () => ['brake'] },
  'everything at once': { for: [0.5, 3], start: () => ALL },
  mashing: { for: [1, 4], next: (r) => ALL.filter(() => r() < 0.4) },
  'drift key hammering': { for: [1, 3], next: (r, i) => ['gas', ...(i % 2 ? ['drift'] : []), ...(r() < 0.5 ? ['left'] : [])] },
  'circling in a drift': { for: [2, 5], start: (r) => ['gas', 'drift', r() < 0.5 ? 'left' : 'right'] },
  'throwing items': { for: [1, 3], next: (r, i) => ['gas', ...(i % 2 ? ['item'] : []), ...(r() < 0.3 ? ['brake'] : [])] },
};
export const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Decides what to do next. `special` says that a jump, loop, tube or dive is near: that is where to be odd.
export function oddDriver(r) {
  let way = 'properly', left = 1, hold, i = 0;
  return (dt, special) => {
    left -= dt; i++;
    if (left <= 0 || (special && way === 'properly' && r() < dt * 1.5)) {
      const names = Object.keys(WAYS).slice(1); way = r() < (special ? 0.2 : 0.55) ? 'properly' : names[Math.floor(r() * names.length)];
      const [a, b] = WAYS[way].for; left = a + r() * (b - a); hold = WAYS[way].start?.(r);
    }
    return { way, want: hold || WAYS[way].next(r, i) };
  };
}
export function special(R) {
  const T = R.track, s = R.me.s, M = T.marks;
  for (let d = -10; d < 60; d += 5) if ((T.fl[Math.max(0, Math.floor(s + d))] || 0) & 3) return true;
  return s > M.sink - 40 && s < M.float + 20;
}

// Many races without picture or sound: finds faults in the driving rules within seconds.
export async function simulate({ root, city = 'hamburg', races = 40, seconds = 240, seed = 1 }) {
  const url = (f) => pathToFileURL(join(root, 'src', f)).href, { pilot } = await import('./pilot.mjs');
  const { Race } = await import(url('race.js')), { buildCourse } = await (await import(url('cities.js'))).travel(city);
  const found = {}, stop = Date.now() + 60000; let done = 0;
  for (; done < races && Date.now() < stop; done++) {
    const n = seed + done, r = random(n), R = new Race(buildCourse(), { seed: n, level: ['easy', 'normal', 'hard'][n % 3], cruise: n % 7 === 0 }), drive = oddDriver(r), mine = {}, watch = watcher(mine);
    globalThis.G = { race: R }; // the pilot reads it
    R.warp(60 + r() * (R.finishS - 200)); R.state = 'race'; R.clock = 0;
    let held = new Set(), log = [];
    for (let i = 0; i < seconds * 120 && !R.me.done; i++) {
      if (i % 6 === 0) {
        const d = drive(0.05, special(R)); let w = d.want; if (w === 'pilot') { const p = pilot('good'); w = ALL.filter((a) => p[a]); }
        held = new Set(w); if (log.at(-1) !== d.way) log.push(d.way);
      }
      const has = (a) => (held.has(a) ? 1 : 0);
      const before = Object.keys(mine).length;
      try {
        R.step({ gas: has('gas'), brake: has('brake'), steer: has('right') - has('left'), drift: held.has('drift'), item: held.has('item'), back: held.has('brake') });
        watch(R, held, R.events); R.events.length = 0;
      } catch (e) { mine['the rules crashed'] = { times: 1, first: `clock ${R.clock.toFixed(2)}: ${e.message}`, places: [] }; }
      if (Object.keys(mine).length > before) for (const m of Object.values(mine)) m.how ||= `race ${n}: ${log.slice(-3).join(', then ')}`;
      if (mine['the rules crashed']) break;
    }
    for (const [rule, m] of Object.entries(mine)) { const f = found[rule] ||= { races: 0, times: 0, first: m.first, how: m.how, places: [] }; f.races++; f.times += m.times; f.places = [...new Set([...f.places, ...m.places])].slice(0, 12); }
  }
  return { races: done, found };
}
