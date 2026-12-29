// Where people and events play along with the karts. Everything counts from the start, the marks or the ends of a month,
// so that a change to the road moves it along. Read by the race (course.js adds it to the things on the road) and by show.js.
//   five   a row of hands held out beside the road          part   people on the road who run aside
//   cup    a helper who hands something over                 ball   a football and the goal it belongs into
//   coin   with toss: thrown from beside the road            cue    something that happens when the player comes past
import { F } from '../../track.js';

export const FLOAT = (i) => ({ s: 58 + i * 86, side: i % 2 ? 1 : -1, off: 7 }); // parade trucks of July, as scenes.js puts them
const WATER = [190, 430], STAGE = [[64, -1], [493, 1], [556, -1]]; // tables of April and stages of September [metre, side], as scenes.js puts them
export function shows(T) {
  const out = [], at = Object.fromEntries(T.sections.map((S) => [S.id, { a: S.s0, b: S.s1, L: S.s1 - S.s0 }])), m = T.marks, hw = (s) => T.hw[Math.floor(s)], add = (type, s, x, o = {}) => out.push({ type, s, x, ...o });
  const five = (a, b, sides = [-1, 1], o) => { for (const side of sides) add('five', a, 0, { l: b - a, side, ...o }); }, part = (a, b, o) => add('part', a, 0, { l: b - a, ...o }), cue = (what, s, strength, o) => add('cue', s, 0, { what, strength, ...o });
  const cup = (s, side, kind) => add('cup', s, side * (hw(s) + 0.6), { side, kind }), toss = (s, side, off, n = 4) => { for (let i = 0; i < n; i++) add('coin', s + 14 + i * 5, side * (2.6 - i * 1.7), { toss: { s: s + 2, x: side * (hw(s) + off), at: s - 26 + i * 3 } }); cue('toss', s - 30, 0.6, { side, off, from: s + 2 }); };
  { // January, February: travellers between the station and the hotels, children with snowballs on the lake, ice that sings
    const { a } = at.jan, q = m.alster; part(a + 128, a + 150, { per: 3, gap: 7, calm: 'stroll', loud: ['wave', 'clap', 'idle'], look: 'travel' }); cue('snow', q + 12, 0.5, { side: -1, off: 1.6 }); cue('snow', q + 150, 0.5, { side: 1, off: 1.6 }); for (const s of [q + 26, q + 128]) cue('icecrack', s, 1); }
  { // April: spectators of the marathon, water for the runners, and for you
    const { a, L } = at.apr; five(a + 0.36 * L, a + 0.36 * L + 60, [-1], { off: 0.78 }); five(a + 0.8 * L, a + 0.8 * L + 40, [-1], { off: 0.78 }); for (const s of WATER) if (s < L - 40) { for (const q of [-8, 0, 8]) cup(a + s + q, 1, 'water'); cue('cheerwave', a + s - 40, 0.6, { bells: 1 }); } cue('cheerwave', a + 60, 0.7, { bells: 1 }); }
  { // May: joy in one ground, comfort in the other
    const { hsv0, hsv1, hsvC, pauli0, pauli1 } = m, H = hsv1 - hsv0, P = pauli1 - pauli0, C = hsvC ?? (hsv0 + hsv1) / 2, o = T.at(hsvC ? hsv0 : C, {}), h = Math.hypot(o.t[0], o.t[2]), f = [o.t[0] / h, o.t[2] / h], c = hsvC ? T.p[hsvC] : [o.p[0] - f[1] * 18, o.p[1], o.p[2] + f[0] * 18]; let best = -9, ball; // centre spot and direction of the pitch, see stadium.js
    for (const q of [-1, 1]) for (let s = hsv0 + 40; s < hsv1 - 30; s++) { // the ball lies where the road points best at a goal, away from the jump in the middle
      const dir = [f[0] * q, f[1] * q], goal = [c[0] + dir[0] * 52.5, c[1], c[2] + dir[1] * 52.5], x = goal[0] - T.p[s][0], z = goal[2] - T.p[s][2], d = Math.hypot(x, z), u = T.p[s + 1][0] - T.p[s][0], w = T.p[s + 1][2] - T.p[s][2], k = (x * u + z * w) / d + 0.7 * (x * dir[0] + z * dir[1]) / d - Math.abs(d - 55) / 150;
      if (k > best && (s < C - 26 || s > C + 50)) { best = k; ball = { s, goal, dir }; }
    }
    add('ball', ball.s, 1.5, { goal: ball.goal, dir: ball.dir });
    for (let i = 0; i < 4; i++) cue('cheerwave', hsv0 + H * (0.2 + i * 0.2), 1); for (let i = 0; i < 3; i++) cue('cheerwave', pauli0 + P * (0.12 + i * 0.28), 0.35, { quiet: 1 }); }
  { // July: dancers in front of the first truck, flowers and coins from the others
    const { a, L } = at.jul; part(a + 58, a + 128, { per: 5, gap: 7, calm: 'march', loud: ['five', 'cheer', 'jump', 'five2', 'dance'], look: 'dance' }); five(a + 54, a + 134, [-1, 1], { off: 0.62, row: 1 }); for (const i of [1, 2, 5, 6, 9]) { const q = FLOAT(i); if (q.s < L - 70) toss(a + q.s, q.side, q.off); } }
  { // August: the parade, on the Jungfernstieg at both ends of the rainbow
    const { a, b } = at.aug; let r0 = a, r1 = b; while (!(T.fl[r0] & F.RAINBOW)) r0++; while (!(T.fl[r1 - 1] & F.RAINBOW)) r1--; const A = r0 - a, dance = { per: 8, gap: 6, calm: 'march', loud: ['five', 'five2', 'five', 'cheer', 'jump', 'dance2', 'wave'], look: 'pride' };
    part(a + 0.2 * A, r0 - 12, dance); part(r1 + 26, b - 16, dance); for (const [s, e] of [[a + 0.16 * A, r0 - 6], [r1 + 16, b - 10]]) five(s, e, [-1, 1], { off: 0.62, row: 1, look: 'pride' });
    cue('flagpass', a + 0.8 * A, 1, { l: 20 }); cue('flagpass', r1 + 62, 1, { l: 16 }); for (const s of [a + 0.24 * A, r0 - 8, r1 + 22, b - 22]) cue('confetti', s, 1); toss(r1 + 34, 1, 5.4); cue('cheerwave', a + 0.1 * A, 0.8); }
  { // September: three stages
    const { a, L } = at.sep; for (const [s, side] of STAGE) if (s < L) { cue('cheerwave', a + s - 30, 0.85, { beam: [a + s, side] }); five(a + s - 14, a + s + 14, [side], { off: 0.78 }); } }
  { // October: helpers with sandbags before the water comes
    for (const s of [m.sink + 78, m.sink + 132]) cue('shoal', s - 20, 1);
    cup(m.flood - 58, 1, 'sandbag'); cup(m.flood - 50, 1, 'sandbag'); }
  { // November: the figures of the model town
    const s = m.shrink + 11; part(s, s + 26, { per: 4, gap: 6.5, calm: 'stroll', loud: ['wave', 'jump', 'five', 'cheer'], look: 'model' }); five(s - 4, s + 30, [-1, 1], { off: 0.62, row: 1, look: 'model' }); }
  { // December: the march lifts its lights; mugs and snowballs at the market
    const { a } = at.dec; for (let s = a + 40; s < m.demoEnd - 40; s += 75) cue('cheerwave', s, 0.4, { quiet: 1 }); cue('cheerwave', m.market + 10, 0.5); cue('snow', m.market + 74, 0.5, { side: 1, off: 1 }); cue('snow', m.finish - 96, 0.5, { side: -1, off: 1 }); cue('cheerwave', m.finish - 40, 0.9); }
  return out;
}
