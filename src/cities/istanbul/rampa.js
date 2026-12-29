// The great ramp of August and the slope on which the leap ends: trestles of white steel with crossed bars, red and white edges, flags.
import { stick } from './kit.js';

const PI = Math.PI, STEEL = 0xe8ecee, RED = 0xd2202a, WHITE = 0xf6f4ee;
/** Steel under the road from a to b. floor(s, x): height of the ground there; gap: metres between the towers */
export function trestle(c, a, b, floor, gap = 11) {
  const y = (s) => c.T.p[Math.round(c.s0 + s)][1], at = (s) => c.b.at(c.mat(s, 0, 0, 0, true)), W = (s) => c.hw(s) + 0.5;
  for (const e of [-1, 1]) { c.strip('plain', a, b, e, [[0.02, 0.0], [0.05, 0.42], [0.4, 0.42], [0.45, -1.5], [-0.3, -1.5]], WHITE, { step: 2 }); for (let s = a + 1; s < b - 2; s += 4) c.strip('plain', s, s + 2, e, [[0, 0], [0.03, 0.45], [0.43, 0.45], [0.48, -0.2]], RED, { step: 1 }); }
  c.strip('plain', a, b, 1, [[-c.hw(a) * 2 - 0.4, -0.5], [0.4, -0.5]], 0x9aa2a6, { step: 3, flip: true });
  const n = Math.round((b - a) / gap), S = Array.from({ length: n + 1 }, (_, i) => a + 0.8 + (b - a - 1.6) * i / n);
  for (const [i, s] of S.entries()) { const w = W(s), top = y(s) - 0.7, foot = [-1, 1].map((e) => floor(s, e * (w + 1)) - 0.6), low = Math.min(...foot); if (top - low < 1) continue;
    const lean = (h, e) => e * (w - 0.6 + (top - h) * 0.07), q = at(s); q.box('plain', 0, top - 0.9, 0, w * 2, 0.9, 0.7, STEEL); /* low enough for the steepest slope */ for (const [j, e] of [-1, 1].entries()) { stick(q, 'plain', [lean(top, e), top, 0], [lean(foot[j], e), foot[j], 0], 0.34, STEEL, 0.34, 7); q.box('plain', lean(foot[j], e), foot[j] - 1, 0, 2.2, 1.7, 2.2, 0xb8b4aa); }
    const m = Math.max(1, Math.round((top - low) / 9)); for (let k = 0; k < m; k++) { const u = top - (top - low) * k / m, v = top - (top - low) * (k + 1) / m; for (const e of [-1, 1]) stick(q, 'plain', [lean(u, e), u, 0], [lean(v, -e), v, 0], 0.14, STEEL, 0.14, 4); if (k) stick(q, 'plain', [lean(u, -1), u, 0], [lean(u, 1), u, 0], 0.16, RED, 0.16, 5); }
    if (i < n) { const s1 = S[i + 1], d = s1 - s, t1 = y(s1) - 0.7; for (const e of [-1, 1]) { const u = floor(s, e * w) - 0.4, v = floor(s1, e * w) - 0.4; if (top - u > 5) { stick(q, 'plain', [e * w, top, 0], [e * w, Math.max(v, t1 - 14), -d], 0.13, STEEL, 0.13, 4); stick(q, 'plain', [e * w, t1, -d], [e * w, Math.max(u, top - 14), 0], 0.13, STEEL, 0.13, 4); } } } }
}
/** Arrows on boards that stand along the outside of a bend, so that it can be read from afar */
export function arrows(c, a, b, side) {
  for (let s = a; s < b; s += 9) { const q = c.at(s, side * (c.hw(s) + 1.1), 0, (side > 0 ? -1 : 1) * PI * 0.3); q.box('plain', 0, 0, 0, 0.1, 0.7, 0.1, 0x3a4046); q.box('plain', 0, 0.65, 0, 2.4, 0.95, 0.08, WHITE); for (const x of [-0.75, 0, 0.75]) for (const e of [-1, 1]) q.box('plain', x, 1.12 + e * 0.19 - 0.09, 0.05, 0.5, 0.17, 0.02, RED, 0, 1, 0, e * side * 0.75); }
}
