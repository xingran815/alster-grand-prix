// Lays out a course: the ribbon of the road (track.js) and the things on it. Each city uses it in its own course.js.
// Positions are metres from the start of the stretch, x = metres right of the centre line.
import { Track } from './track.js';
import { rng, smooth } from './util.js';

export function layout() {
  const T = new Track();
  const ents = []; // static things the simulation needs: pads, coins, boxes, kickers, movers, stars
  let base = 0;
  const month = (id, fn) => {
    T.begin(id); base = T.len; fn(); T.end();
  };
  const add = (type, s, x, o = {}) => ents.push({ type, s: base + s, x, ...o });
  const pad = (s, x = 0, w = 3.4) => add('pad', s, x, { w, l: 7 });
  const boxes = (s, xs = [-4.5, -1.5, 1.5, 4.5]) => xs.forEach((x) => add('box', s, x));
  const coins = (s, x0, x1, n = 6, gap = 6) => {
    for (let i = 0; i < n; i++) add('coin', s + i * gap, x0 + ((x1 - x0) * i) / Math.max(1, n - 1));
  };
  // Partial-width ramp. h = lip height.
  const kicker = (s, x, w = 5, l = 13, h = 2.6, skin = 'snow') => add('kicker', s, x, { w, l, h, skin });
  // A second way over roofs: a ramp up to height h, then roofs with gaps between them. at: where each one starts. kick: how
  // steeply the last one throws the kart off its end. find: what a row crossed in one go uncovers.
  const roofs = (s, x, h, w, l, at, skin, o = {}) => {
    add('kicker', s, x, { w: w + 0.8, l: at[0] - s, h, skin, flat: true });
    at.forEach((a, i) => { const end = i === at.length - 1; add('deck', a, x, { w, l, h, skin, kick: end ? o.kick || 0.08 : 0.08, last: end ? at.length : 0, find: o.find }); for (let j = 0; j < 3; j++) add('coin', a + 3 + j * 5, x, { on: h }); });
  };
  const toys = (kind, s, xs, o) => xs.forEach((x, i) => add('toy', s + (i % 2) * 1.2, x, { kind, ...o }));
  const spot = (name, how, s, l, o) => add('spot', s, 0, { name, how, l, ...o });
  const mover = (s, x, v, kind, o = {}) => add('mover', s, x, { v, kind, r: 1.6, len: 2, ...o });
  const star = (s, x, h = 0) => add('star', s, x, { h });
  const zone = (s, l, kind) => add('zone', s, 0, { l, kind });
  // Something to look at from a to b: everybody drives more slowly there, and the camera turns a little to its side.
  const views = [], sight = (a, b, side = 0) => views.push([base + a, base + b, side]);
  const mark = (name, s) => { T.marks = T.marks || {}; if (name in T.marks) throw new Error(`the mark ${name} is set twice`); T.marks[name] = base + s; };
  // Where the road stands now, in metres from the start of the stretch.
  const here = () => T.len - base, of = (name) => T.marks[name] - base;
  // Closes the course. The city must have set the mark 'finish'. shows(T) from its events.js adds what plays along.
  const done = (shows = () => []) => {
    T.finish();
    T.pace = new Float32Array(T.len).fill(1); T.side = new Float32Array(T.len);
    for (const [a, b, side] of views) for (let s = Math.max(0, a - 80); s < b + 60; s++) { const k = smooth(Math.min((s - a) / 80, (b - s) / 60) + 1); T.pace[s] = Math.min(T.pace[s], 1 - 0.28 * k); T.side[s] = side * k || T.side[s]; }
    T.finishS = T.marks.finish;
    // The model world, where karts are small racing cars: from the mark 'shrink' to the end of its stretch, and the number of that stretch.
    const a = T.marks.shrink ?? Infinity, i = T.sections.findIndex((q) => a >= q.s0 && a < q.s1); T.small = [a, T.sections[i]?.s1 ?? Infinity, i];
    ents.push(...shows(T)); ents.sort((a, b) => a.s - b.s);
    const r = rng(7);
    ents.forEach((e, i) => { e.i = i; e.seed = r(); });
    return { track: T, ents };
  };
  return { T, ents, month, add, pad, boxes, coins, kicker, roofs, toys, spot, mover, star, zone, sight, mark, here, of, done, get base() { return base; } };
}

// A city written stretch by stretch, one file for each if you like. A stretch: { month, env, lights, road, build(c), lay(L) }.
//   month   the entry for MONTHS: { id, cal, cards }          env     its light; lights: { name: env } for more of them, see GATES
//   road    look of the asphalt, build(c) its scenery         lay(L)  its road and the things on it, L as layout() returns it
// The result goes into the city's index.js: export default { ...stretches([jan, feb], shows), GATES, ... }.
export const stretches = (list, shows) => ({
  MONTHS: list.map((q) => q.month), ENV: Object.assign({}, ...list.map((q) => ({ [q.month.id]: q.env, ...q.lights }))), SCENES: Object.fromEntries(list.map((q) => [q.month.id, q])),
  buildCourse() { const L = layout(); for (const q of list) L.month(q.month.id, () => q.lay(L)); return L.done(shows); },
});
